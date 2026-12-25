import assert from 'node:assert/strict';
import {christmasActive,christmasEnds,christmasBlogKey} from '../../assets/christmas-season.js';

assert.equal(christmasActive(Date.parse('2026-12-23T22:59:59.999Z')),false);
assert.equal(christmasActive(Date.parse('2026-12-23T23:00:00.000Z')),true);
assert.equal(christmasActive(Date.parse('2026-12-26T22:59:59.999Z')),true);
assert.equal(christmasActive(Date.parse('2026-12-26T23:00:00.000Z')),false);
assert.equal(christmasActive(Date.parse('2027-12-25T12:00:00.000Z')),false);
assert.equal(christmasActive(NaN),false);
assert.equal(christmasEnds,Date.parse('2026-12-26T18:00:00-05:00'));
assert.equal(christmasEnds,Date.parse('2026-12-27T08:00:00+09:00'));

const canonical='/entry/entry-390d12af111446528517a44aed887166';
const cms=(kind,ready=true)=>({querySelector:selector=>selector==='[data-published-entry]'?{dataset:{entryKind:kind},querySelector:()=>ready?{}:null}:null});
assert.equal(christmasBlogKey(cms('blog'),canonical),canonical);
for(const kind of ['field-note','fact','tip',undefined])assert.equal(christmasBlogKey(cms(kind),canonical),'');
assert.equal(christmasBlogKey(cms('blog',false),canonical),'');
assert.equal(christmasBlogKey(cms('blog'),'/admin.html'),'');
const legacy={body:{hasAttribute:()=>true},querySelector:selector=>selector==='[data-reading-body]'?{}:null};
assert.equal(christmasBlogKey(legacy,'/bali'),'/bali');
assert.equal(christmasBlogKey({...legacy,body:{hasAttribute:()=>false}},'/travel-guides'),'');
console.log('Christmas date boundaries, time zones, future-year expiry and blog-only recognition passed.');
