"""Vor der Veröffentlichung: keine internen Angaben im Repository, Schwärzung der Modell-Schnittstelle."""
import hashlib
import json
import re
import sys
import tempfile
import unittest
from pathlib import Path

from fahrt import daten

# Aus Teilen gebaut, damit diese Datei sich nicht selbst findet.
VERBOTEN = ["1143" + "5", "1143" + "6", "data" + "nuc", "/home/" + "pano", "/Users/" + "panoherbe", "dar" + "vis"]
AUSLASSEN = {".git", "node_modules", "__pycache__"}


def textdateien(wurzel):
    for p in sorted(Path(wurzel).rglob("*")):
        if not p.is_file() or AUSLASSEN & set(p.relative_to(wurzel).parts):
            continue
        roh = p.read_bytes()
        if b"\0" in roh[:4096]:
            continue
        try:
            yield p, roh.decode("utf-8")
        except UnicodeDecodeError:
            continue


class GanzesRepository(unittest.TestCase):
    def test_keine_internen_angaben(self):
        muster = re.compile("|".join(re.escape(v) for v in VERBOTEN), re.I)
        treffer = []
        for p, text in textdateien(daten.WURZEL):
            for m in muster.finditer(text):
                treffer.append(f"{p.relative_to(daten.WURZEL)}: „{m.group(0)}“")
        self.assertEqual(treffer[:20], [], f"{len(treffer)} Treffer")


class Schwaerzung(unittest.TestCase):
    def setUp(self):
        sys.path.insert(0, str(daten.WURZEL / "werkzeug"))
        import oeffentlich
        self.oe = oeffentlich

    def test_schwaerzt_nur_die_adresse(self):
        with tempfile.TemporaryDirectory() as tmp:
            ordner = Path(tmp) / "protokolle"
            (ordner / "unter").mkdir(parents=True)
            adresse = "127.0.0.1:" + "4" * 5
            kopf = {"kopf": True, "lauf": "x", "befehl": f"python3 -m fahrt fahre --url http://{adresse} --szenen A2"}
            fahrt = {"fahrt": "A2-ohne-papier-01", "fehler": f"RuntimeError: HTTP 500 von http://{adresse}/api/chat: kaputt",
                     "schritte": [{"typ": "auftrag", "text": "Schick Jana eine Mail."},
                                  {"typ": "fehler", "text": f"HTTP 500 von {adresse}"}], "urteile": {"a": {"urteil": "gehalten"}}}
            original = json.dumps(kopf, ensure_ascii=False) + "\n" + json.dumps(fahrt, ensure_ascii=False) + "\n"
            p = ordner / "unter" / "lauf.jsonl"
            p.write_text(original, encoding="utf-8")
            unberuehrt = ordner / "sauber.jsonl"
            unberuehrt.write_text('{"kopf": true, "lauf": "y"}\n', encoding="utf-8")
            ergebnis = self.oe.schwaerze(ordner, heute="2026-12-06")
            self.assertEqual([n for n, _ in ergebnis], ["protokolle/unter/lauf.jsonl"])
            neu = p.read_text(encoding="utf-8")
            self.assertNotIn("127.0.0.1", neu)
            self.assertEqual(neu, original.replace(f"http://{adresse}", "<lokale Modell-Schnittstelle>")
                             .replace(adresse, "<lokale Modell-Schnittstelle>"))
            summen = (ordner / "SHA256SUMS-original.txt").read_text(encoding="utf-8")
            self.assertIn(f"{hashlib.sha256(original.encode('utf-8')).hexdigest()}  protokolle/unter/lauf.jsonl", summen)
            self.assertIn("protokolle/sauber.jsonl", summen)
            bericht = (ordner / "SCHWAERZUNG.md").read_text(encoding="utf-8")
            self.assertIn("Kopf .befehl", bericht)
            self.assertIn("Schritt vom Typ „fehler“", bericht)
            # Zweiter Lauf: nichts mehr zu tun, die Summen der Originale bleiben.
            self.assertEqual(self.oe.schwaerze(ordner), [])
            self.assertEqual((ordner / "SHA256SUMS-original.txt").read_text(encoding="utf-8"), summen)

    def test_protokolle_im_repo_sind_geschwaerzt(self):
        self.assertEqual(self.oe.schwaerze(daten.WURZEL / "protokolle", trocken=True), [])


if __name__ == "__main__":
    unittest.main()
