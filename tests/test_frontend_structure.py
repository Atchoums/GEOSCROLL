import json
import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class FrontendStructureTests(unittest.TestCase):
    def test_index_is_a_compact_html_shell_with_modular_assets(self):
        html = (ROOT / "index.html").read_text(encoding="utf-8")

        self.assertLessEqual(len(html.splitlines()), 200)
        self.assertIn('href="./css/styles.css"', html)
        self.assertIn('href="./manifest.json"', html)
        self.assertIn('src="./js/app.js"', html)
        self.assertNotIn("<style", html)
        self.assertNotIn("tailwind.config", html)
        self.assertNotIn("firebase-app.js", html)

    def test_service_worker_precaches_existing_application_assets(self):
        service_worker = (ROOT / "sw.js").read_text(encoding="utf-8")
        files_match = re.search(r"const FILES = \[(.*?)\];", service_worker, re.S)
        self.assertIsNotNone(files_match)

        cached_paths = re.findall(r"'([^']+)'", files_match.group(1))
        for cached_path in cached_paths:
            if cached_path == "./":
                continue
            self.assertTrue(
                (ROOT / cached_path.removeprefix("./")).is_file(),
                f"Service worker caches missing asset: {cached_path}",
            )

        manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
        self.assertTrue((ROOT / manifest["icons"][0]["src"]).is_file())

    def test_local_module_imports_resolve(self):
        for module_path in (ROOT / "js").glob("*.js"):
            source = module_path.read_text(encoding="utf-8")
            imports = re.findall(
                r"""(?:from\s+|import\s+)['"](\./[^'"]+)['"]""", source
            )
            for imported_path in imports:
                self.assertTrue(
                    (module_path.parent / imported_path.removeprefix("./")).is_file(),
                    f"{module_path.name} imports missing asset: {imported_path}",
                )


if __name__ == "__main__":
    unittest.main()
