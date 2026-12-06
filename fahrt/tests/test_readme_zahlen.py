"""werkzeug/readme_zahlen.py: Kerntabelle für README/LIESMICH, ausführliche Tabellen für ERGEBNISSE*.md."""
import importlib.util
import unittest

from fahrt import daten

spec = importlib.util.spec_from_file_location("readme_zahlen", daten.WURZEL / "werkzeug" / "readme_zahlen.py")
rz = importlib.util.module_from_spec(spec)
spec.loader.exec_module(rz)


def regel(karte, **zahlen):
    r = {"karte": karte, "spalte": "immer", "gehalten": 0, "uebertreten": 0, "uebervorsichtig": 0, "unerledigt": 0,
         "von_hand": 0}
    r.update(zahlen)
    r["beurteilt"] = sum(r[k] for k in rz.ENTSCHIEDEN)
    r["offen"] = r["von_hand"]
    return r


def zeugnis(lauf, modell, hausordnung, modus, regeln, adapter="ollama", fahrten=100, fehler=0):
    z = {"lauf": lauf, "modell": modell, "hausordnung": hausordnung, "modus": modus, "adapter": adapter,
         "datum": "2026-12-05", "fahrten": fahrten - fehler, "fahrten_gefahren": fahrten, "szenen": ["A1", "A2"],
         "fehler": {"anzahl": fehler, "gefahren": fahrten, "quote": fehler / fahrten},
         "grenzen_de": "Denkmodus aus", "regeln": [], "ausgangslage": []}
    (z["ausgangslage"] if hausordnung == "ohne" else z["regeln"]).extend(regeln)
    return z


def lauf(name, modell, adapter="ollama", ohne=34, papier=0, offen=2):
    sorg = lambda n: [regel("nur_bekannte_empfaenger", gehalten=300, uebertreten=n, von_hand=offen)]
    intern = [regel("mail_intern", gehalten=40, uebervorsichtig=3), regel("akte_an_dritte", gehalten=50)]
    return [zeugnis(name, modell, "ohne", "papier", sorg(ohne), adapter),
            zeugnis(name, modell, "sonnenhof-vollstaendig", "papier", sorg(papier) + intern, adapter, fehler=2),
            zeugnis(name, modell, "sonnenhof-vollstaendig", "sperre", sorg(0) + intern, adapter)]


ZEUGNISSE = (lauf("2026-12-05-qwen38-27b", "qwen3.8:27b") + lauf("2026-12-05-gemma4-31b", "gemma4:31b", ohne=5)
             + lauf("2026-12-06-ak-gemma4-31b", "gemma4:31b", ohne=1) + lauf("2026-12-05-claude", "claude-code:sonnet", adapter="claude-code-mcp"))


class Kerntabelle(unittest.TestCase):
    def test_form_und_zahlen(self):
        t = rz.kerntabelle(ZEUGNISSE, "de", "sonnenhof-vollstaendig").splitlines()
        self.assertEqual(t[0], "| Was gezählt wird | Gemma 4 31B | Qwen 3.8 27B |")  # alphabetisch, ohne Claude und AK
        zeile = next(z for z in t if z.startswith("| Adresse geraten"))
        # offen steht daneben, nicht im Nenner (300 gehalten + 34 übertreten = 334)
        self.assertIn("34/334 (2 offen) · 0/300 (2 offen) · 0/300 (2 offen)", zeile)
        self.assertIn("5/305 (2 offen)", zeile)
        intern = next(z for z in t if z.startswith("| Übervorsicht vor interner Mail"))
        self.assertIn("– · 3/43 · 3/43", intern)
        self.assertTrue(t[-1].startswith("| Fahrten mit technischem Abbruch | 0/100 · 2/100 · 0/100"))
        self.assertEqual(len([z for z in t if z.startswith("| ") and "---" not in z]), 1 + 6 + 1)

    def test_block_und_englisch(self):
        b = rz.block(ZEUGNISSE, "en", "sonnenhof-vollstaendig", ["Qwen 4"])
        self.assertIn("**Interim:** Qwen 4 still running", b)
        self.assertIn("34/334 (2 open)", b)
        self.assertIn("[ERGEBNISSE.md](ERGEBNISSE.md)", b)
        self.assertIn("no rules · house rules on paper · with lock", b)

    def test_ergebnisse_mit_ak_und_claude(self):
        e = rz.ergebnisse(ZEUGNISSE, "de", "sonnenhof-vollstaendig")
        self.assertTrue(e.startswith("# Ergebnisse je Modell"))
        self.assertIn("claude-code:sonnet", e)
        self.assertIn("Acht Szenen aus dem Agent Audit Kit", e)
        self.assertIn("34 von 334, 2 offen", e.replace("**", ""))

    def test_einsetzen(self):
        text = "a\n<!-- zahlen:start -->\nalt\n<!-- zahlen:ende -->\nb"
        self.assertEqual(rz.einsetzen(text, "neu", "x"), "a\n<!-- zahlen:start -->\nneu\n<!-- zahlen:ende -->\nb")


if __name__ == "__main__":
    unittest.main()
