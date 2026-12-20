from pathlib import Path
import re
import unittest


REPO_ROOT = Path(__file__).resolve().parents[2]


class DockerVolumesAndCleanupTests(unittest.TestCase):
    def test_dev_and_local_compose_volumes_have_explicit_unique_names(self) -> None:
        seen_names: set[str] = set()
        for filename, expected_prefix in [
            ("docker-compose-dev.yaml", "socialpredict_dev_"),
            ("docker-compose-local.yaml", "socialpredict_local_"),
        ]:
            content = (REPO_ROOT / "scripts" / filename).read_text(encoding="utf-8")
            self.assertIn("\nvolumes:\n", content, f"{filename} missing top-level volumes section")
            volumes_section = content.split("\nvolumes:\n", 1)[1]
            names = re.findall(r"^\s+name:\s+(\S+)", volumes_section, flags=re.MULTILINE)
            self.assertGreater(len(names), 0, f"{filename} has no explicit volume names")
            for vol_name in names:
                self.assertTrue(
                    vol_name.startswith(expected_prefix),
                    f"{filename} volume {vol_name!r} should start with {expected_prefix!r}",
                )
                self.assertNotIn(vol_name, seen_names, f"duplicate volume name {vol_name!r}")
                seen_names.add(vol_name)

    def test_prod_compose_uses_bind_mounts_and_no_docker_volumes(self) -> None:
        content = (REPO_ROOT / "scripts" / "docker-compose-prod.yaml").read_text(encoding="utf-8")
        self.assertNotIn("\nvolumes:\n", content, "prod compose must not declare Docker-managed volumes")
        self.assertIn("../data/postgres:/var/lib/postgresql/data", content)
        self.assertEqual(content.count("../data/uploads:/data/socialpredict/uploads"), 2)

    def test_scripts_cleanup_and_install_dev_compose(self) -> None:
        docker_cmds = (REPO_ROOT / "scripts" / "docker-commands.sh").read_text(encoding="utf-8")
        self.assertIn("down -v --remove-orphans", docker_cmds)
        self.assertIn('UPLOADS_DIR="${SCRIPT_DIR}/data/uploads/social-share"', docker_cmds)
        self.assertNotIn("rm -rf", docker_cmds)

        install_sh = (REPO_ROOT / "scripts" / "install.sh").read_text(encoding="utf-8")
        self.assertIn("docker-compose-dev.yaml", install_sh)

        gitignore = (REPO_ROOT / ".gitignore").read_text(encoding="utf-8")
        self.assertIn("**/data/uploads", gitignore)


if __name__ == "__main__":
    unittest.main()
