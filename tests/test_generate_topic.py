import json
import os
import runpy
import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch


SCRIPT_PATH = Path(__file__).resolve().parents[1] / "scripts" / "generate_topic.py"


class GenerateTopicTests(unittest.TestCase):
    def test_interactions_api_response_is_appended_with_next_day(self):
        existing_topics = [{"jour": 4, "titre": "Sujet déjà publié"}]
        generated_topic = {"jour": 999, "titre": "Nouveau sujet"}
        api_response = {
            "steps": [
                {
                    "type": "model_output",
                    "content": [
                        {"type": "text", "text": json.dumps(generated_topic)}
                    ],
                }
            ]
        }

        with tempfile.TemporaryDirectory() as temp_dir:
            topics_path = Path(temp_dir) / "sujets.json"
            topics_path.write_text(
                json.dumps(existing_topics), encoding="utf-8"
            )
            response = MagicMock()
            response.__enter__.return_value.read.return_value = json.dumps(
                api_response
            ).encode("utf-8")

            previous_directory = os.getcwd()
            with (
                patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}),
                patch("urllib.request.urlopen", return_value=response) as urlopen,
            ):
                try:
                    os.chdir(temp_dir)
                    runpy.run_path(str(SCRIPT_PATH))
                finally:
                    os.chdir(previous_directory)

            request = urlopen.call_args.args[0]
            self.assertEqual(
                request.full_url,
                "https://generativelanguage.googleapis.com/v1beta/interactions",
            )
            request_payload = json.loads(request.data.decode("utf-8"))
            self.assertEqual(request.get_header("X-goog-api-key"), "test-key")
            self.assertEqual(request_payload["model"], "gemini-3.5-flash-lite")
            self.assertEqual(request_payload["input"].count("Sujet déjà publié"), 1)
            self.assertEqual(
                request_payload["generation_config"]["temperature"], 0.7
            )
            self.assertEqual(
                request_payload["response_format"]["mime_type"], "application/json"
            )

            saved_topics = json.loads(topics_path.read_text(encoding="utf-8"))
            self.assertEqual(len(saved_topics), 2)
            self.assertEqual(saved_topics[0], existing_topics[0])
            self.assertEqual(saved_topics[1]["titre"], "Nouveau sujet")
            self.assertEqual(saved_topics[1]["jour"], 5)


if __name__ == "__main__":
    unittest.main()
