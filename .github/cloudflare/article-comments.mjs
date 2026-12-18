/* One article, one conversation with owner removal controls. No mail, accounts or remote AI.
 * Caller retains the existing origin, App Check and owner/TOTP boundaries. */
import {validatePublicSnapshot} from '../../assets/public-snapshot.js';
import {staticCommentArticles} from '../../assets/article-comment-parents.js';
const ENTRY=/^entry-[a-f0-9]{32}$/;
export const commentsEnabled=env=>env.ARTICLE_COMMENTS_ENABLED==='true';
export const commentArticleUrl=id=>ENTRY.test(id)?'/entry/'+id:staticCommentArticles.find(row=>row.id===id)?.url;
export function createArticleComments({now,remoteJson,hosts,fail,keys,text,digest,privateAddress,cursorDecode,cursorEncode,adminRow}){
  const cache=new Map();
  async function parent(id,env){
    const fixed=staticCommentArticles.find(row=>row.id===id);
    if(fixed)return fixed;
    if(!ENTRY.test(id||''))fail(409,'article-unavailable');
    let saved=cache.get(env.SPACE);
    if(!saved||saved.until<=now()||saved.expires<=now()){
      const base=hosts[env.SPACE]+'/data/public-content/';
      const {value:manifest}=await remoteJson(base+'manifest.json',16384);
      const {value:cms}=await remoteJson(base+'cms.json',4*1024*1024);
      if(!validatePublicSnapshot('cms',manifest,cms,env.SPACE,now()))fail(503,'article-unavailable');
      const rows=cms.entries.filter(row=>['blog','field-note'].includes(row.kind)&&Date.parse(row.publishedAt)<=now());
      saved={rows,until:now()+15000,expires:Date.parse(cms.generatedAt)+86400000};cache.set(env.SPACE,saved);
    }
    const row=saved.rows.find(row=>row.id===id);if(!row)fail(409,'article-unavailable');
    return {id:row.id,title:row.title,url:commentArticleUrl(row.id)};
  }
  async function accept(input,request,env){
    if(!keys(input,['requestId','kind','parentId','displayName','message','publicationConsent'])||input.kind!=='comment'||!/^[a-f0-9]{32}$/.test(input.requestId||'')||input.publicationConsent!==true||!commentArticleUrl(input.parentId))fail(400,'invalid-input');
    const value={id:'cf-'+input.requestId,kind:'comment',parentId:input.parentId,displayName:text(input.displayName,2,40),message:text(input.message,10,1000),publicationConsent:true};
    if([...value.displayName].length<2||[...value.message].length<10)fail(400,'invalid-input');
    const db=env.DB,hash=await digest(JSON.stringify(value));
    if(await db.prepare('SELECT id FROM removals WHERE id=?').bind(value.id).first())fail(410,'submission-removed');
    function replay(row){if(row.payload_hash!==hash)fail(409,'request-id-conflict');return {status:200,body:{id:row.id,status:'published',revision:1,replayed:true}};}
    const found=await db.prepare('SELECT id,payload_hash FROM article_comments WHERE id=?').bind(value.id).first();if(found)return replay(found);
    const article=await parent(value.parentId,env),stamp=now(),ip=await privateAddress(request,db);
    try{await db.batch([
      db.prepare('DELETE FROM admissions WHERE id IN (SELECT id FROM admissions WHERE created_ms<? ORDER BY created_ms LIMIT 100)').bind(stamp-86400000),
      db.prepare('INSERT INTO admissions(id,ip_hash,created_ms) VALUES (?,?,?)').bind(value.id,ip,stamp),
      db.prepare("INSERT INTO article_comments(id,payload_hash,question,display_name,message,parent_id,publication_consent,status,created_ms,updated_ms,published_ms) VALUES (?,?,?,?,?,?,1,'published',?,?,?)").bind(value.id,hash,article.title,value.displayName,value.message,value.parentId,stamp,stamp,stamp)
    ]);}catch(error){
      const raced=await db.prepare('SELECT id,payload_hash FROM article_comments WHERE id=?').bind(value.id).first();if(raced)return replay(raced);
      const code=String(error?.message||'');if(code.includes('INBOX_DAY_LIMIT')||code.includes('INBOX_IP_LIMIT'))fail(429,'submission-limit');if(code.includes('INBOX_CAPACITY'))fail(503,'inbox-full');throw error;
    }
    return {status:201,body:{id:value.id,status:'published',revision:1,replayed:false}};
  }
  async function read(url,env){
    if([...url.searchParams.keys()].some(key=>!['article','cursor'].includes(key))||url.searchParams.getAll('article').length!==1||url.searchParams.getAll('cursor').length>1)fail(400,'invalid-input');
    const article=await parent(url.searchParams.get('article'),env),cursor=cursorDecode(url.searchParams.get('cursor'));
    const {results}=await env.DB.prepare("SELECT id,display_name,message,answer,created_ms,published_ms FROM article_comments WHERE parent_id=? AND status='published'"+(cursor?' AND (created_ms<? OR (created_ms=? AND id<?))':'')+' ORDER BY created_ms DESC,id DESC LIMIT 4').bind(...(cursor?[article.id,cursor.time,cursor.time,cursor.id]:[article.id])).all();
    const items=results.slice(0,3),last=items.at(-1);
    return {article:article.id,items:items.map(row=>({id:row.id,displayName:row.display_name,message:row.message,answer:row.answer,createdAt:new Date(row.created_ms).toISOString()})),nextCursor:results.length>3?cursorEncode({time:last.created_ms,id:last.id}):null};
  }
  async function moderate(value,id,env){
    const db=env.DB,row=await db.prepare('SELECT * FROM article_comments WHERE id=?').bind(id).first();if(!row)return null;
    if(!keys(value,['revision','status','answer'])||!Number.isSafeInteger(value.revision)||value.revision<1||!['pending','published','archived'].includes(value.status))fail(400,'invalid-input');
    if(row.revision!==value.revision)fail(409,'revision-conflict');
    if(value.status==='published')await parent(row.parent_id,env);
    const answer=Object.hasOwn(value,'answer')?text(value.answer,0,3000):row.answer,stamp=now(),published=value.status==='published'?(row.published_ms||stamp):row.published_ms;
    let result;try{result=await db.prepare('UPDATE article_comments SET status=?,answer=?,revision=revision+1,updated_ms=?,published_ms=? WHERE id=? AND revision=?').bind(value.status,answer,stamp,published,id,value.revision).run();}
    catch(error){if(String(error?.message||'').includes('INBOX_CAPACITY'))fail(503,'inbox-full');throw error;}
    const saved=await db.prepare('SELECT * FROM article_comments WHERE id=?').bind(id).first();
    if(!Number.isSafeInteger(result.meta.changes)||result.meta.changes<1||!saved||saved.revision!==value.revision+1||saved.status!==value.status||saved.answer!==answer||saved.updated_ms!==stamp||saved.published_ms!==published)fail(409,'revision-conflict');
    return {item:adminRow(saved)};
  }
  async function remove(value,id,env){
    if(!await env.DB.prepare('SELECT id FROM article_comments WHERE id=?').bind(id).first())return null;
    if(!keys(value,['revision'])||!Number.isSafeInteger(value.revision)||value.revision<1)fail(400,'invalid-input');
    const result=await env.DB.batch([
      env.DB.prepare("INSERT INTO removals(id,removed_ms) SELECT id,? FROM article_comments WHERE id=? AND revision=? AND status='archived'").bind(now(),id,value.revision),
      env.DB.prepare("DELETE FROM article_comments WHERE id=? AND revision=? AND status='archived' AND EXISTS (SELECT 1 FROM removals WHERE id=?)").bind(id,value.revision,id)
    ]);
    if(result[1].meta.changes!==1)fail(409,'revision-conflict');return {removed:true,id};
  }
  return {accept,read,moderate,remove};
}
