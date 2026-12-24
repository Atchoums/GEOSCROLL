import json
import re
import unittest
from pathlib import Path
from xml.etree import ElementTree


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

    def test_topic_library_lists_general_quiz_as_a_separate_entry(self):
        app = (ROOT / "js" / "app.js").read_text(encoding="utf-8")
        library_renderer = re.search(
            r"function openLibrary\(\) \{(.*?)\n\}", app, re.S
        )

        self.assertIsNotNone(library_renderer)
        library_markup = library_renderer.group(1)
        quiz_entry = library_markup.index('onclick="startGeneralQuiz()"')
        topic_entries = library_markup.index("${SUJETS.map")
        self.assertLess(quiz_entry, topic_entries)
        self.assertIn(
            '<h3 class="text-sm font-bold text-geo-text">Quiz XP</h3>',
            library_markup,
        )
        self.assertIn("5 questions mélangées", library_markup)

    def test_shop_items_have_unique_monument_emblems_precached_for_offline_use(self):
        data_module = (ROOT / "js" / "data.js").read_text(encoding="utf-8")
        items = re.findall(
            r"\{ id: '([^']+)'[^\n]*?emblem: '([^']+)'", data_module
        )
        self.assertEqual(len(items), 11)

        emblem_paths = [path for _, path in items]
        self.assertEqual(len(set(emblem_paths)), len(emblem_paths))
        png_emblems = {
            item_id: path
            for item_id, path in items
            if path.endswith(".png")
        }
        self.assertEqual(
            png_emblems,
            {
                "egypte-pyramide": "./icons/egypte-pyramide.png",
                "russie-kremlin": "./icons/russie-kremlin.png",
                "inde-taj": "./icons/inde-taj.png",
                "france-eiffel": "./icons/france-eiffel.png",
                "uk-bigben": "./icons/uk-bigben.png",
                "japon-fuji": "./icons/japon-fuji.png",
                "chine-muraille": "./icons/chine-muraille.png",
                "usa-liberte": "./icons/usa-liberte.png",
            },
        )
        for emblem_path in emblem_paths:
            emblem = ROOT / emblem_path.removeprefix("./")
            self.assertTrue(emblem.is_file(), f"Missing emblem: {emblem_path}")
            if emblem.suffix == ".svg":
                self.assertIn("<svg", emblem.read_text(encoding="utf-8"))
                self.assertEqual(
                    ElementTree.parse(emblem).getroot().tag,
                    "{http://www.w3.org/2000/svg}svg",
                )
            elif emblem.suffix == ".png":
                self.assertEqual(emblem.read_bytes()[:8], b"\x89PNG\r\n\x1a\n")
            else:
                self.fail(f"Unsupported emblem format: {emblem_path}")

        great_wall = (ROOT / "icons" / "chine-muraille.svg").read_text(
            encoding="utf-8"
        )
        self.assertIn("<clipPath", great_wall)
        self.assertIn("<linearGradient", great_wall)
        self.assertNotIn("<image", great_wall)

        christ_emblem = dict(items)["bresil-christ"]
        liberty_emblem = dict(items)["usa-liberte"]
        self.assertNotEqual(christ_emblem, liberty_emblem)

        service_worker = (ROOT / "sw.js").read_text(encoding="utf-8")
        for emblem_path in emblem_paths:
            self.assertIn(f"'{emblem_path}'", service_worker)


if __name__ == "__main__":
    unittest.main()
