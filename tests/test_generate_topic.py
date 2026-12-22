import errno
import io
import json
import os
import runpy
import tempfile
import unittest
import urllib.error
from contextlib import contextmanager, redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import MagicMock, call, patch


SCRIPT_PATH = Path(__file__).resolve().parents[1] / "scripts" / "generate_topic.py"
API_URL = "https://generativelanguage.googleapis.com/v1beta/interactions"


class GenerateTopicTests(unittest.TestCase):
    @staticmethod
    def make_response(topic):
        response_body = {
            "steps": [
                {
                    "type": "model_output",
                    "content": [{"type": "text", "text": json.dumps(topic)}],
                }
            ]
        }
        response = MagicMock()
        response.__enter__.return_value.read.return_value = json.dumps(
            response_body
        ).encode("utf-8")
        return response

    @staticmethod
    def make_http_error(status):
        return urllib.error.HTTPError(
            API_URL, status, "API error", None, io.BytesIO(b"API failure")
        )

    @contextmanager
    def run_generator(self, outcomes, existing_topics=None):
        if existing_topics is None:
            existing_topics = [{"jour": 4, "titre": "Sujet déjà publié"}]

        with tempfile.TemporaryDirectory() as temp_dir:
            topics_path = Path(temp_dir) / "sujets.json"
            topics_path.write_text(json.dumps(existing_topics), encoding="utf-8")
            previous_directory = os.getcwd()
            with (
                patch.dict(os.environ, {"GEMINI_API_KEY": "test-key"}),
                patch("urllib.request.urlopen", side_effect=outcomes) as urlopen,
                patch("time.sleep") as sleep,
                redirect_stdout(io.StringIO()),
                redirect_stderr(io.StringIO()),
            ):
                error = None
                try:
                    os.chdir(temp_dir)
                    runpy.run_path(str(SCRIPT_PATH))
                except Exception as caught_error:
                    error = caught_error
                finally:
                    os.chdir(previous_directory)
                yield error, urlopen, sleep, topics_path, existing_topics

    def test_interactions_api_response_is_appended_with_next_day(self):
        existing_topics = [{"jour": 4, "titre": "Sujet déjà publié"}]
        generated_topic = {
            "id": "nouveau-sujet",
            "jour": 999,
            "categorie": "Tech",
            "tempsLecture": "2 min",
            "localisation": "Paris",
            "map": {"lat": 48.8566, "lng": 2.3522, "zoom": 5, "label": "Paris"},
            "titre": "Nouveau sujet",
            "resume": "Résumé du sujet.",
            "contexte": {
                "chiffre": "42%",
                "legende": "Légende du chiffre.",
                "details": "Détails du contexte.",
            },
            "acteurs": [{"nom": "Acteur", "role": "Rôle."}],
            "enjeuDemain": {"titre": "Enjeu", "texte": "Texte de l'enjeu."},
            "pourAllerPlusLoin": [
                {"type": "Article", "titre": "Référence", "url": "https://example.com"}
            ],
            "quiz": [
                {
                    "question": "Question ?",
                    "options": ["A", "B"],
                    "reponse": 0,
                    "explication": "Explication.",
                }
            ],
        }
        with self.run_generator(
            [self.make_response(generated_topic)], existing_topics
        ) as (error, urlopen, sleep, topics_path, _):
            self.assertIsNone(error)
            sleep.assert_not_called()
            request = urlopen.call_args.args[0]
            self.assertEqual(
                request.full_url, API_URL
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
            schema = request_payload["response_format"]["schema"]
            expected_fields = {
                "id",
                "jour",
                "categorie",
                "tempsLecture",
                "localisation",
                "map",
                "titre",
                "resume",
                "contexte",
                "acteurs",
                "enjeuDemain",
                "pourAllerPlusLoin",
                "quiz",
            }
            self.assertEqual(set(schema["required"]), expected_fields)
            self.assertTrue(expected_fields.issubset(schema["properties"]))
            self.assertEqual(
                schema["properties"]["titre"],
                {"type": "string", "minLength": 1},
            )
            self.assertEqual(
                schema["properties"]["contexte"]["properties"].keys(),
                {"chiffre", "legende", "details"},
            )
            self.assertEqual(
                schema["properties"]["quiz"]["items"]["properties"].keys(),
                {"question", "options", "reponse", "explication"},
            )

            saved_topics = json.loads(topics_path.read_text(encoding="utf-8"))
            self.assertEqual(len(saved_topics), 2)
            self.assertEqual(saved_topics[0], existing_topics[0])
            self.assertEqual(
                saved_topics[1], {**generated_topic, "jour": 5}
            )

    def test_rejects_missing_title_without_modifying_topics(self):
        existing_topics = [{"jour": 4, "titre": "Sujet déjà publié"}]
        with self.run_generator(
            [self.make_response({"jour": 5})], existing_topics
        ) as (error, _, _, topics_path, _):
            self.assertIsInstance(error, ValueError)
            self.assertIn('"titre"', str(error))
            self.assertEqual(
                json.loads(topics_path.read_text(encoding="utf-8")),
                existing_topics,
            )

    def test_rejects_blank_title_without_modifying_topics(self):
        existing_topics = [{"jour": 4, "titre": "Sujet déjà publié"}]
        with self.run_generator(
            [self.make_response({"titre": "   "})], existing_topics
        ) as (error, _, _, topics_path, _):
            self.assertIsInstance(error, ValueError)
            self.assertIn('"titre"', str(error))
            self.assertEqual(
                json.loads(topics_path.read_text(encoding="utf-8")),
                existing_topics,
            )

    def test_retries_429_and_server_error_with_ten_minute_delays(self):
        generated_topic = {"jour": 999, "titre": "Nouveau sujet"}
        outcomes = [
            self.make_http_error(429),
            self.make_http_error(503),
            self.make_response(generated_topic),
        ]

        with self.run_generator(outcomes) as (error, urlopen, sleep, topics_path, _):
            self.assertIsNone(error)
            self.assertEqual(urlopen.call_count, 3)
            self.assertEqual(sleep.call_args_list, [call(600), call(600)])
            saved_topics = json.loads(topics_path.read_text(encoding="utf-8"))
            self.assertEqual(saved_topics[-1]["jour"], 5)

    def test_retries_transient_network_error(self):
        generated_topic = {"jour": 999, "titre": "Nouveau sujet"}
        network_error = urllib.error.URLError(TimeoutError("timed out"))

        with self.run_generator(
            [network_error, self.make_response(generated_topic)]
        ) as (error, urlopen, sleep, _, _):
            self.assertIsNone(error)
            self.assertEqual(urlopen.call_count, 2)
            sleep.assert_called_once_with(600)

    def test_retries_network_unreachable_error(self):
        generated_topic = {"jour": 999, "titre": "Nouveau sujet"}
        network_error = urllib.error.URLError(
            OSError(errno.ENETUNREACH, "network unreachable")
        )

        with self.run_generator(
            [network_error, self.make_response(generated_topic)]
        ) as (error, urlopen, sleep, _, _):
            self.assertIsNone(error)
            self.assertEqual(urlopen.call_count, 2)
            sleep.assert_called_once_with(600)

    def test_does_not_retry_client_error(self):
        client_error = self.make_http_error(400)
        existing_topics = [{"jour": 4, "titre": "Sujet déjà publié"}]

        with self.run_generator(
            [client_error], existing_topics
        ) as (error, urlopen, sleep, topics_path, _):
            self.assertIsInstance(error, RuntimeError)
            self.assertIn("400", str(error))
            urlopen.assert_called_once()
            sleep.assert_not_called()
            self.assertEqual(
                json.loads(topics_path.read_text(encoding="utf-8")),
                existing_topics,
            )

    def test_stops_after_three_transient_failures(self):
        outcomes = [
            self.make_http_error(503),
            self.make_http_error(503),
            self.make_http_error(503),
            self.make_response({"titre": "Should not be requested"}),
        ]

        with self.run_generator(outcomes) as (error, urlopen, sleep, _, _):
            self.assertIsInstance(error, RuntimeError)
            self.assertIn("503", str(error))
            self.assertEqual(urlopen.call_count, 3)
            self.assertEqual(sleep.call_args_list, [call(600), call(600)])


if __name__ == "__main__":
    unittest.main()
