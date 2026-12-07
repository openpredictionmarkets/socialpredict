import importlib.util
import json
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[1] / "staging-candidate-payload.py"
REVISION = "a" * 40
PREFIX = "ghcr.io/openpredictionmarkets/socialpredict-"


class StagingCandidatePayloadTests(unittest.TestCase):
    def setUp(self):
        self.assertTrue(SCRIPT.exists(), "staging candidate contract is not implemented")
        spec = importlib.util.spec_from_file_location("staging_candidate_payload", SCRIPT)
        self.module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.module)
        self.manifests = {
            component: {
                "source_revision": REVISION,
                "image_ref": f"{PREFIX}{component}@sha256:{digest * 64}",
            }
            for component, digest in [("frontend", "b"), ("backend", "c")]
        }

    def test_builds_dispatch_from_both_scanned_image_digests(self):
        payload = self.module.create_payload(self.manifests, REVISION)
        self.assertEqual(payload["app_revision"], REVISION)
        self.assertEqual(payload["frontend_image"], self.manifests["frontend"]["image_ref"])
        self.assertEqual(payload["backend_image"], self.manifests["backend"]["image_ref"])
        self.assertEqual(payload["serving_startup_writer"], "false")

    def test_rejects_missing_image_manifest(self):
        del self.manifests["backend"]
        with self.assertRaises(ValueError):
            self.module.create_payload(self.manifests, REVISION)

    def test_rejects_manifest_from_a_different_source_commit(self):
        self.manifests["backend"]["source_revision"] = "d" * 40
        with self.assertRaises(ValueError):
            self.module.create_payload(self.manifests, REVISION)

    def test_rejects_images_from_other_repositories(self):
        self.manifests["frontend"]["image_ref"] = f"ghcr.io/other/frontend@sha256:{'b' * 64}"
        with self.assertRaises(ValueError):
            self.module.create_payload(self.manifests, REVISION)

    def test_rejects_swapped_frontend_and_backend_images(self):
        self.manifests["frontend"]["image_ref"] = self.manifests["backend"]["image_ref"]
        with self.assertRaises(ValueError):
            self.module.create_payload(self.manifests, REVISION)

    def test_rejects_mutable_tags(self):
        self.manifests["frontend"]["image_ref"] = f"{PREFIX}frontend:latest"
        with self.assertRaises(ValueError):
            self.module.create_payload(self.manifests, REVISION)

    def test_rejects_malformed_digest_and_trailing_input(self):
        for suffix in ["b" * 63, "B" * 64, "b" * 64 + "\n", "b" * 64 + ";echo unexpected"]:
            with self.subTest(suffix=suffix):
                self.manifests["frontend"]["image_ref"] = f"{PREFIX}frontend@sha256:{suffix}"
                with self.assertRaises(ValueError):
                    self.module.create_payload(self.manifests, REVISION)

    def test_rejects_non_commit_revisions(self):
        for revision in ["main", "a" * 39, "A" * 40, REVISION + "\n"]:
            with self.subTest(revision=revision), self.assertRaises(ValueError):
                self.module.create_payload(self.manifests, revision)

    def test_rejects_non_object_manifest(self):
        self.manifests["frontend"] = []
        with self.assertRaises(ValueError):
            self.module.create_payload(self.manifests, REVISION)

    def test_retry_uses_latest_available_artifact_for_each_component(self):
        self.assertTrue(hasattr(self.module, "load_manifests"), "rerun artifact handling is not implemented")
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            for component, attempt in [("frontend", 1), ("frontend", 2), ("backend", 1)]:
                artifact = root / f"staging-candidate-{component}-{attempt}"
                artifact.mkdir()
                record = {**self.manifests[component], "attempt": attempt}
                (artifact / f"{component}.json").write_text(json.dumps(record))
            loaded = self.module.load_manifests(root)
        self.assertEqual(loaded["frontend"]["attempt"], 2)
        self.assertEqual(loaded["backend"]["attempt"], 1)


if __name__ == "__main__":
    unittest.main()
