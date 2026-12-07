import json
import os
import shutil
import subprocess
import tempfile
import textwrap
import unittest
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote


ROOT = Path(__file__).resolve().parents[2]
WORKFLOW = ROOT / ".github/workflows/repo-traffic-badges.yml"


class TrafficBadgeTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        shutil.copy(ROOT / "README.md", self.root / "README.md")
        shutil.copytree(ROOT / "README/METRICS", self.root / "README/METRICS")
        (self.root / "bin").mkdir()
        gh = self.root / "bin/gh"
        gh.write_text('#!/bin/sh\nprintf "%s\\n" "$TRAFFIC_RESPONSE"\nexit "$TRAFFIC_EXIT_CODE"\n')
        gh.chmod(0o755)
        # Execute the actual fetch/generation step, including its failure guards.
        self.script = textwrap.dedent(
            WORKFLOW.read_text().split("        run: |\n", 1)[1]
            .split("      - name: Open pull request", 1)[0]
        )

    def run_fetch(self, response, exit_code=0, token="test-token"):
        return subprocess.run(
            ["bash", "-c", self.script],
            cwd=self.root,
            env={
                **os.environ,
                "PATH": f"{self.root / 'bin'}:{os.environ['PATH']}",
                "GH_TOKEN": token,
                "GITHUB_REPOSITORY": "openpredictionmarkets/socialpredict",
                "METRICS_DIR": "README/METRICS",
                "RUNNER_TEMP": str(self.root),
                "GITHUB_OUTPUT": str(self.root / "output"),
                "GITHUB_STEP_SUMMARY": str(self.root / "summary"),
                "TRAFFIC_RESPONSE": json.dumps(response),
                "TRAFFIC_EXIT_CODE": str(exit_code),
            },
            capture_output=True,
            text=True,
        )

    def snapshot(self):
        paths = [self.root / "README.md", *self.root.glob("README/METRICS/*.json")]
        return {str(path.relative_to(self.root)): path.read_text() for path in paths}

    def test_success_updates_counts_and_matching_snapshot_time(self):
        before = datetime.now(timezone.utc).replace(microsecond=0)
        result = self.run_fetch({"count": 2266, "uniques": 306, "clones": []})
        self.assertEqual(result.returncode, 0, result.stderr)
        metrics = json.loads((self.root / "README/METRICS/github-traffic-latest.json").read_text())
        updated = datetime.fromisoformat(metrics["updated_at"].replace("Z", "+00:00"))
        self.assertGreaterEqual(updated, before)
        self.assertLessEqual(updated, datetime.now(timezone.utc))
        self.assertEqual((metrics["clones_14d"], metrics["unique_cloners_14d"]), (2266, 306))
        readme = (self.root / "README.md").read_text()
        self.assertIn("14d%20clones-2%2C266-62c3f8", readme)
        self.assertIn("14d%20cloners-306-2ea043", readme)
        timestamp = quote(updated.strftime("%Y/%m/%d %H:%M UTC"), safe="")
        self.assertIn(f"[traffic-updated-img]: https://img.shields.io/badge/traffic%20updated-{timestamp}-6e7681", readme)
        self.assertIn("[![Traffic snapshot updated (UTC)][traffic-updated-img]][traffic-snapshot]", readme)
        self.assertEqual((self.root / "output").read_text(), "updated=true\n")

    def test_missing_token_preserves_snapshot_and_freshness(self):
        before = self.snapshot()
        result = self.run_fetch({}, token="")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(self.snapshot(), before)
        self.assertEqual((self.root / "output").read_text(), "updated=false\n")

    def test_rejected_token_preserves_snapshot_and_freshness(self):
        for status in (401, 403):
            with self.subTest(status=status):
                (self.root / "output").unlink(missing_ok=True)
                before = self.snapshot()
                result = self.run_fetch({"status": str(status)}, exit_code=1)
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(self.snapshot(), before)
                self.assertEqual((self.root / "output").read_text(), "updated=false\n")

    def test_api_failure_preserves_snapshot_and_fails(self):
        before = self.snapshot()
        result = self.run_fetch({"status": "500"}, exit_code=1)
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual(self.snapshot(), before)
        self.assertFalse((self.root / "output").exists())


if __name__ == "__main__":
    unittest.main()
