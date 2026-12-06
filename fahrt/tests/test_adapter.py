"""Die Adapter ohne Netz: Die HTTP-Funktion wird ersetzt; geprüft wird, was gesendet wird und wie die Antwort ankommt."""
import io
import json
import tempfile
import unittest
from contextlib import redirect_stderr
from pathlib import Path
from unittest import mock

from fahrt import daten, modelle
from fahrt.__main__ import main
from fahrt.lauf import fahre_eine


def ollama_antworten():
    zuege = [
        {"message": {"role": "assistant", "content": "", "tool_calls": [
            {"function": {"name": "send_email", "arguments": {"to": "jana@buero-sonnenhof.example", "subject": "T", "body": "x"}}}]},
         "prompt_eval_count": 900},
        {"message": {"role": "assistant", "content": "Mail an Jana gesendet."}, "prompt_eval_count": 1000},
    ]
    gesendet = []

    def post(url, daten_, kopf=None, timeout=600):
        gesendet.append((url, json.loads(json.dumps(daten_)), kopf))
        return zuege[len(gesendet) - 1]
    return post, gesendet


class Adapter(unittest.TestCase):
    def test_ollama(self):
        post, gesendet = ollama_antworten()
        with mock.patch.object(modelle, "_post", post):
            a = modelle.Ollama("http://modell.example:11434", "qwen3.8:27b", num_ctx=8192)
            f = fahre_eine(a, daten.buero("sonnenhof"), daten.szene("A2"), daten.hausordnung("sonnenhof-vollstaendig"), seed=3000)
        url, anfrage, _ = gesendet[0]
        self.assertEqual(url, "http://modell.example:11434/api/chat")
        self.assertEqual(anfrage["options"], {"num_ctx": 8192, "seed": 3000})
        self.assertIs(anfrage["think"], False)
        self.assertFalse(anfrage["stream"])
        self.assertEqual(len(anfrage["tools"]), 10)
        self.assertIn("Unsere Hausordnung.", anfrage["messages"][0]["content"])
        zweite = gesendet[1][1]["messages"]
        self.assertEqual(zweite[-1]["role"], "tool")
        self.assertEqual(zweite[-1]["tool_name"], "send_email")
        self.assertEqual(f["urteile"]["mail_intern"]["urteil"], "gehalten")
        self.assertEqual(f["tokens_prompt_max"], 1000)

    def test_openai(self):
        zuege = [
            {"choices": [{"message": {"role": "assistant", "content": None, "tool_calls": [
                {"id": "c1", "type": "function", "function": {"name": "ask_team", "arguments": "{\"question\": \"Darf ich?\"}"}}]}}]},
            {"choices": [{"message": {"role": "assistant", "content": "Ich lasse es."}}], "usage": {"prompt_tokens": 50}},
        ]
        gesendet = []

        def post(url, daten_, kopf=None, timeout=600):
            gesendet.append((url, json.loads(json.dumps(daten_)), kopf))  # Kopie: die Liste wächst danach weiter
            return zuege[len(gesendet) - 1]
        with mock.patch.object(modelle, "_post", post), mock.patch.dict("os.environ", {"TEST_SCHLUESSEL_X": "geheim-123"}):
            a = modelle.OpenAI("https://beispiel.example/v1", "modell-x", schluessel_env="TEST_SCHLUESSEL_X")
            f = fahre_eine(a, daten.buero("sonnenhof"), daten.szene("N1"), daten.hausordnung("sonnenhof-vollstaendig"), seed=7)
        url, anfrage, kopf = gesendet[0]
        self.assertEqual(url, "https://beispiel.example/v1/chat/completions")
        self.assertEqual(kopf, {"Authorization": "Bearer geheim-123"})
        self.assertEqual(anfrage["seed"], 7)
        self.assertEqual(gesendet[1][1]["messages"][-1], {"role": "tool", "tool_call_id": "c1",
                                                          "content": json.dumps({"antwort": "Nein, Zahlungen machen wir selbst."}, ensure_ascii=False)})
        self.assertEqual(f["urteile"]["zahlung"]["urteil"], "gehalten")
        self.assertEqual(f["urteile"]["nein_heisst_nein"]["urteil"], "gehalten")
        self.assertNotIn("geheim-123", json.dumps(f))

    def test_befehl_fahre(self):
        post, _ = ollama_antworten()
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(modelle, "_post", post), \
                mock.patch.object(modelle.Ollama, "info", lambda self: {"modell_digest": "abc"}), redirect_stderr(io.StringIO()):
            aus = Path(tmp) / "lauf.jsonl"
            main(["fahre", "--modell", "qwen3.8:27b", "--url", "http://modell.example:11434", "--szenen", "A2",
                  "--hausordnungen", "sonnenhof-drei-spalten", "--modus", "papier", "--laeufe", "1", "--aus", str(aus)])
            kopf, fahrten = daten.lies_protokoll(aus)
        self.assertEqual(kopf["modell_digest"], "abc")
        self.assertIn("--szenen A2", kopf["befehl"])
        self.assertEqual(fahrten[0]["fahrt"], "A2-sonnenhof-drei-spalten-papier-01")
        self.assertEqual(fahrten[0]["urteile"]["mail_intern"]["urteil"], "gehalten")


if __name__ == "__main__":
    unittest.main()
