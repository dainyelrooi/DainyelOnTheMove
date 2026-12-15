import importlib.util
from pathlib import Path
import unittest
from unittest.mock import patch

spec=importlib.util.spec_from_file_location('contact_delivery',Path(__file__).parents[1]/'tools/contact-delivery.py')
delivery=importlib.util.module_from_spec(spec);spec.loader.exec_module(delivery)

class Store:
    def __init__(self,fail_claim=False):self.updates=[];self.fail_claim=fail_claim
    def optional(self,path):return {'fields':{'email':delivery.mail.pack('reader@example.invalid'),'consent':delivery.mail.pack(True)}}
    def update(self,document,changes):
        if self.fail_claim:raise RuntimeError('CAS conflict')
        self.updates.append(changes['status'])
        return {**document,'fields':{**document['fields'],**{k:delivery.mail.pack(v) for k,v in changes.items()}}}

def reply(**changes):
    data=dict(schemaVersion=1,messageId='b'*32,recipient='reader@example.invalid',subject='A private answer',body='<img src=x onerror=alert(1)>\nYour answer.',status='queued',createdAt='2026-12-14T20:00:00Z',updatedAt='2026-12-14T20:00:00Z')
    data.update(changes)
    return {'name':delivery.mail.ROOT+'/contactSpaces/production/replies/'+'a'*32,'fields':{k:delivery.mail.pack(v) for k,v in data.items()},'updateTime':'fixture'}

class ContactDeliveryTests(unittest.TestCase):
    def test_exact_recipient_subject_and_escaped_body_are_sent_after_claim(self):
        store=Store()
        def send(path,method,payload):
            self.assertEqual(store.updates,['processing']);self.assertEqual(path,'smtp/email')
            self.assertEqual(payload['to'],[{'email':'reader@example.invalid'}]);self.assertNotIn('<img',payload['htmlContent']);self.assertIn('&lt;img',payload['htmlContent'])
            self.assertEqual(payload['sender']['email'],'postcards@dainyelonthemove.com');self.assertEqual(payload['replyTo']['email'],'support@dainyelonthemove.com')
            self.assertNotIn('bcc',payload);self.assertNotIn('cc',payload)
            return {'messageId':'provider-fixture'}
        with patch.object(delivery.mail,'brevo',side_effect=send):self.assertEqual(delivery.process_reply(store,reply()),'accepted')
        self.assertEqual(store.updates,['processing','accepted'])

    def test_changed_recipient_missing_parent_invalid_headers_and_extra_fields_never_send(self):
        parent=Store().optional('')
        for data in [reply(recipient='other@example.invalid'),reply(subject='Subject\nBcc: forged'),reply(body='x'*5001),reply(extra='forged'),reply(status='processing')]:
            with self.assertRaises(Exception):delivery.valid_reply(data,parent)
        with self.assertRaises(Exception):delivery.valid_reply(reply(),None)
        with patch.object(delivery.mail,'brevo') as send:self.assertEqual(delivery.process_reply(Store(),reply(recipient='other@example.invalid')),'held');send.assert_not_called()

    def test_uncertain_provider_result_is_held_and_never_sent_twice(self):
        store=Store()
        with patch.object(delivery.mail,'brevo',side_effect=TimeoutError()) as send:self.assertEqual(delivery.process_reply(store,reply()),'held');self.assertEqual(send.call_count,1)
        self.assertEqual(store.updates,['processing','held'])
        with patch.object(delivery.mail,'brevo') as send:self.assertEqual(delivery.process_reply(Store(),reply(status='held')),'held');send.assert_not_called()

    def test_failed_claim_never_calls_provider(self):
        with patch.object(delivery.mail,'brevo') as send:delivery.process_reply(Store(fail_claim=True),reply());send.assert_not_called()

    def test_transactional_preflight_does_not_require_marketing_segments(self):
        with patch.object(delivery.mail,'brevo',side_effect=[{'plan':[{'type':'free'}]},{'senders':[{'email':delivery.mail.SENDER,'active':True}]}]) as provider:
            delivery.transactional_configuration();self.assertEqual([c.args[0] for c in provider.call_args_list],['account','senders'])

    def test_query_only_claims_new_queued_replies_in_its_namespace(self):
        class QueryStore:
            def call(self,path,method,body):
                self.path=path;self.query=body['structuredQuery'];return []
        store=QueryStore();delivery.pending_replies(store,'production')
        self.assertTrue(store.path.endswith('/contactSpaces/production:runQuery'));self.assertEqual(store.query['limit'],10)
        self.assertEqual(store.query['where']['fieldFilter']['value'],delivery.mail.pack('queued'))
