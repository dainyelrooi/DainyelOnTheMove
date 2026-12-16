import importlib.util
from pathlib import Path
import unittest
import hashlib
from unittest.mock import Mock

spec=importlib.util.spec_from_file_location('contact_reply_rules',Path(__file__).parents[1]/'tools/contact-reply-rules.py')
rules=importlib.util.module_from_spec(spec);spec.loader.exec_module(rules)

class ContactReplyRulesTests(unittest.TestCase):
    def baseline(self):
        return "rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    function isOwner() { return false; }\n    function contactSpace(space) { return space == 'staging'; }\n    // Keep both independently approved guide boundaries unchanged.\n    match /{document=**} { allow read, write: if false; }\n  }\n}\n"

    def test_addition_preserves_every_other_byte_and_repeated_checks_are_idempotent(self):
        source=self.baseline();candidate=rules.candidate(source)
        self.assertEqual(candidate.replace(rules.overlay(),'',1),source)
        self.assertEqual(rules.candidate(candidate),candidate)

    def test_changed_duplicate_or_unrecognised_policy_stops_before_preparation(self):
        source=self.baseline();candidate=rules.candidate(source)
        for value in [candidate.replace('data.body.size() <= 5000','data.body.size() <= 9999'),candidate+rules.overlay(),source.replace('function contactSpace(', 'function otherSpace('),source.replace('    match /{document=**} {','    match /everything/{id} {')]:
            with self.assertRaises(RuntimeError):rules.candidate(value)

    def test_extension_uses_only_the_reviewed_reply_boundary(self):
        block=rules.overlay()
        self.assertIn('removedReplies',block);self.assertIn('validContactReply',block)
        self.assertNotIn('allow update: if isOwner()',block)
        self.assertNotIn('guideReleases',block)

    def test_activation_requires_exact_reviewed_hashes_before_any_mutation(self):
        source=self.baseline();candidate=rules.candidate(source);store=Mock();call=Mock()
        with self.assertRaises(RuntimeError):rules.activate(store,call,{},[],source,candidate,'changed',hashlib.sha256(candidate.encode()).hexdigest())
        store.optional.assert_not_called();store.call.assert_not_called();call.assert_not_called()

    def test_activation_backs_up_before_releasing_and_reads_back_exact_source(self):
        source=self.baseline();candidate=rules.candidate(source);steps=[]
        store=Mock();store.optional.return_value=None;store.call.side_effect=lambda *a:steps.append('backup')
        release={'rulesetName':'projects/fixture/rulesets/before'}
        def call(path,method='GET',body=None):
            if method=='POST':steps.append('ruleset');return {'name':'projects/fixture/rulesets/after'}
            if method=='PATCH':steps.append('release');return {}
            if path==rules.base.RELEASE:return {'rulesetName':release['rulesetName'] if 'release' not in steps else 'projects/fixture/rulesets/after'}
            return {'source':{'files':[{'content':candidate}]}}
        rules.activate(store,call,release,[{'name':'firestore.rules'}],source,candidate,hashlib.sha256(source.encode()).hexdigest(),hashlib.sha256(candidate.encode()).hexdigest())
        self.assertEqual(steps,['backup','ruleset','release'])
