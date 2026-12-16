import {test} from 'node:test';
import assert from 'node:assert/strict';
import {replyPayload,replyStatus} from '../../assets/contact-reply-model.js';
test('reply text is bounded, recipients fixed to the enquiry and headers reject injection',()=>{
  const valid=replyPayload('a'.repeat(32),'reader@example.invalid',' A subject ',' A private answer ');
  assert.equal(valid.status,'queued');assert.equal(valid.subject,'A subject');assert.equal(valid.body,'A private answer');
  for(const args of [['bad','reader@example.invalid','hello','answer'],['a'.repeat(32),'invalid','hello','answer'],['a'.repeat(32),'reader@example.invalid','hello\r\nBcc: forged','answer'],['a'.repeat(32),'reader@example.invalid','hello','x'.repeat(5001)]])assert.throws(()=>replyPayload(...args));
  assert.match(replyStatus('accepted'),/Inbox delivery is not confirmed/);assert.match(replyStatus('held'),/do not resend/);
});
