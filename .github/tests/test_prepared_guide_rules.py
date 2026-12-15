"""The staging addition must not replace or rewrite the existing active policy."""
import importlib.util
from pathlib import Path
import unittest

SPEC=importlib.util.spec_from_file_location('prepared_guide_rules',Path(__file__).parents[1]/'tools/prepared-guide-staging-rules.py')
rules=importlib.util.module_from_spec(SPEC);SPEC.loader.exec_module(rules)
PRODUCTION_SPEC=importlib.util.spec_from_file_location('production_guide_rules',Path(__file__).parents[1]/'tools/prepared-guide-production-rules.py')
production=importlib.util.module_from_spec(PRODUCTION_SPEC);PRODUCTION_SPEC.loader.exec_module(production)

class PreparedGuideRules(unittest.TestCase):
    def setUp(self):
        self.source="rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n    // Existing production policy is retained exactly.\n    match /{document=**} { allow read, write: if false; }\n  }\n}\n"
    def test_addition_preserves_every_existing_byte_and_is_staging_only(self):
        candidate=rules.candidate(self.source)
        self.assertEqual(candidate.replace(rules.overlay(),'',1),self.source)
        self.assertIn("space == 'staging' && isOwner()",rules.overlay())
        self.assertNotIn("space == 'production'",rules.overlay())
    def test_reapplying_the_identical_extension_is_idempotent(self):
        candidate=rules.candidate(self.source)
        self.assertEqual(rules.candidate(candidate),candidate)
    def test_changed_extension_requires_a_new_review(self):
        candidate=rules.candidate(self.source).replace('function validGuideRelease(', 'function changedGuideRelease(')
        with self.assertRaises(RuntimeError):rules.candidate(candidate)
    def test_unknown_layout_or_conflicting_function_is_refused(self):
        for source in [self.source.replace('    match /{document=**} {','  match /{document=**} {'),self.source+'function validGuideRelease() {}']:
            with self.assertRaises(RuntimeError):rules.candidate(source)
    def test_production_addition_preserves_the_reviewed_staging_and_unrelated_policy(self):
        current=rules.candidate(self.source);candidate=production.candidate(current)
        self.assertEqual(candidate.replace(production.overlay(),'',1),current)
        self.assertEqual(production.candidate(candidate),candidate)
        self.assertIn("space == 'production' && isOwner()",production.overlay())
        self.assertNotIn('allow list: if isOwner',production.overlay())
    def test_production_refuses_a_missing_or_changed_shared_validator(self):
        with self.assertRaises(RuntimeError):production.candidate(self.source)
        current=rules.candidate(self.source).replace('function validGuideRelease(', 'function changedGuideRelease(')
        with self.assertRaises(RuntimeError):production.candidate(current)

if __name__=='__main__':unittest.main()
