import test from 'node:test';
import assert from 'node:assert/strict';
import {postcardAudienceText,postcardSaveError,topicDeliveryReady} from '../../assets/postcard-model.js';

test('a new email names its selected topic instead of promising all subscribers',()=>{
  for(const topic of ['stories','films','tips']){
    const text=postcardAudienceText(topic,{ready:true});
    assert.match(text,/who chose this topic/);
    assert.match(text,/Unsubscribed and blocklisted contacts stay excluded/);
    assert.doesNotMatch(text,/Original active-subscriber audience/);
  }
  assert.match(postcardAudienceText('',{ready:true}),/Choose a topic before requesting delivery/);
  assert.match(postcardAudienceText('',{ready:false}),/new delivery requests are paused/);
});

test('legacy and linked provider requests are never described as newly retargeted',()=>{
  assert.match(postcardAudienceText('',{existing:true,ready:true}),/keeps its approved audience/);
  assert.match(postcardAudienceText('tips',{providerOnly:true}),/existing linked Brevo campaign is unchanged/);
});

test('an unlaunched preference service does not block legacy live email, while enabled or saved topic routing fails closed',()=>{
  assert.equal(topicDeliveryReady(false,undefined,''),true);
  assert.equal(topicDeliveryReady(false,false,''),true);
  for(const enabled of [false,true])for(const topic of ['stories','films','tips']){
    assert.equal(topicDeliveryReady(enabled,false,topic),false);
    assert.equal(topicDeliveryReady(enabled,true,topic),true);
  }
  assert.equal(topicDeliveryReady(true,undefined,''),false);
  assert.match(postcardAudienceText('',{enabled:false}),/^Active Postcards subscribers/);
});

test('save feedback distinguishes denied permissions, quota and connectivity without leaking provider messages',()=>{
  const raw='private content or credential must not be echoed';
  for(const [code,expected] of [['permission-denied',/storage permissions/],['firestore/permission-denied',/storage permissions/],['resource-exhausted',/storage limit/],['unavailable',/could not be reached/],['deadline-exceeded',/could not be reached/],['unknown',/not confirmed/]]){
    const text=postcardSaveError({code,message:raw});assert.match(text,expected);assert.ok(!text.includes(raw));
  }
  assert.match(postcardSaveError({code:'unknown'},{reading:true}),/could not be opened/);
  assert.match(postcardSaveError({code:'permission-denied'},{reading:true}),/Storage access was refused/);
});
