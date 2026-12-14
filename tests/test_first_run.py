"""Pilot checks must leave identity selection to the operator."""
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[1]


@unittest.skipUnless(os.name == "posix", "The operator guide uses a POSIX shell")
class PilotPreflight(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.tools = self.root / "bin"
        self.tools.mkdir()
        for name in ("awk", "dirname", "sed", "node", "python3"):
            (self.tools / name).symlink_to(shutil.which(name))
        self.script = self.root / "kitchen/tools/preflight.sh"
        self.script.parent.mkdir(parents=True)
        shutil.copyfile(ROOT / "kitchen/tools/preflight.sh", self.script)
        self.mops = self.root / "node_modules/.bin/mops"
        self.mops.parent.mkdir(parents=True)
        self.stub(self.mops, 'echo "CLI 3.2.0"')
        self.stub(self.tools / "git", 'echo "git version 2"')
        self.stub(self.tools / "ic-wasm", "exit 0")
        self.stub(self.tools / "icp", """
echo "$*" >> calls
case "$*" in
  --version) echo "icp 1.4.0" ;;
  "identity default") echo "anonymous" ;;
  *) exit 99 ;;
esac""")

    @staticmethod
    def stub(path, body):
        path.write_text("#!/bin/sh\n" + body + "\n")
        path.chmod(0o700)

    def check(self, *args):
        return subprocess.run(
            ["/bin/sh", self.script, *args], cwd=self.root,
            env={"PATH": str(self.tools)}, capture_output=True, text=True
        )

    def test_tools_only_never_inspects_an_identity(self):
        result = self.check("--tools-only")
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("No deployment was attempted", result.stdout)
        self.assertIn("A1", result.stdout)
        self.assertEqual((self.root / "calls").read_text().splitlines(), ["--version"])

    def test_operator_check_stops_on_anonymous_identity(self):
        result = self.check()
        self.assertEqual(result.returncode, 1)
        self.assertIn("no non-anonymous", result.stdout)
        self.assertEqual((self.root / "calls").read_text().splitlines(),
                         ["--version", "identity default"])

    def test_global_mops_does_not_replace_the_pinned_copy(self):
        self.mops.rename(self.tools / "mops")
        result = self.check("--tools-only")
        self.assertEqual(result.returncode, 1)
        self.assertIn("run npm ci", result.stdout)

    def test_invalid_mode_fails_before_invoking_tools(self):
        self.assertEqual(self.check("--typo").returncode, 2)
        self.assertFalse((self.root / "calls").exists())
