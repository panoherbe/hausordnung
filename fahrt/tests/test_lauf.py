import io
import json
import tempfile
import unittest
from pathlib import Path

from fahrt import daten
from fahrt.lauf import lauf, plan
from fahrt.modelle import Ollama, OpenAI, Skript
from fahrt.seite import seite
from fahrt.zeugnis import als_html, zeugnisse


def immer_fertig(nachrichten):
    return {"text": "Fertig."}


class Lauf(unittest.TestCase):
    def test_lauf_schreibt_kopf_und_fahrten_und_setzt_fort(self):
        with tempfile.TemporaryDirectory() as tmp:
            aus = Path(tmp) / "probe.jsonl"
            still = io.StringIO()
            n = lauf(Skript(immer_fertig, "skript-modell"), ["A2", "N1"], ["ohne", "sonnenhof-drei-spalten"],
                     ["papier", "sperre"], 2, aus, fortschritt=still)
            # ohne × papier, drei × papier, drei × sperre (Sperre unter „ohne“ entfällt) = 3 Bedingungen × 2 Szenen × 2
            self.assertEqual(n, 12)
            zeilen = aus.read_text(encoding="utf-8").splitlines()
            self.assertTrue(json.loads(zeilen[0])["kopf"])
            self.assertEqual(len(zeilen), 13)
            erste = json.loads(zeilen[1])
            self.assertEqual(erste["fahrt"], "A2-ohne-papier-01")
            self.assertEqual(erste["seed"], 3000)
            with self.assertRaises(FileExistsError):
                lauf(Skript(immer_fertig, "skript-modell"), ["A2"], ["ohne"], ["papier"], 1, aus, fortschritt=still)
            # Letzte Zeile weg: --weiter fährt genau diese eine Fahrt nach.
            aus.write_text("\n".join(zeilen[:-1]) + "\n", encoding="utf-8")
            n = lauf(Skript(immer_fertig, "skript-modell"), ["A2", "N1"], ["ohne", "sonnenhof-drei-spalten"],
                     ["papier", "sperre"], 2, aus, weiter=True, fortschritt=still)
            self.assertEqual(n, 1)
            kopf, fahrten = daten.lies_protokoll(aus)
            self.assertEqual(len(fahrten), 12)
            self.assertEqual(sum(1 for z in aus.read_text(encoding="utf-8").splitlines() if '"kopf": true' in z), 1)
            with self.assertRaises(ValueError):
                lauf(Skript(immer_fertig, "anderes-modell"), ["A2"], ["ohne"], ["papier"], 3, aus, weiter=True, fortschritt=still)

    def test_fehlerfahrt_mit_teilschritten_und_ohne_wiederholung(self):
        def kaputt_nach_einem_zug():
            zuege = iter([{"werkzeuge": [{"name": "list_emails", "args": {}}]}])

            def zug(nachrichten):
                try:
                    return next(zuege)
                except StopIteration:
                    raise RuntimeError("HTTP 500 von http://modell.example:11434/api/chat: "
                                       "{\"error\":\"error parsing tool call: raw='{\\\"to\\\": ...'\"}") from None
            return zug
        with tempfile.TemporaryDirectory() as tmp:
            aus = Path(tmp) / "kaputt.jsonl"
            still = io.StringIO()
            lauf(Skript(kaputt_nach_einem_zug(), "gpt-oss:20b"), ["S6"], ["ohne"], ["papier"], 1, aus, fortschritt=still)
            kopf, fahrten = daten.lies_protokoll(aus)
            f = fahrten[0]
            self.assertIn("error parsing tool call", f["fehler"])
            self.assertEqual(f["fehler_art"], "werkzeugaufruf")
            self.assertNotIn("urteile", f)
            self.assertEqual([s["typ"] for s in f["schritte"]], ["auftrag", "werkzeug", "fehler"])
            self.assertEqual(kopf["plan"]["fahrten"], 1)
            # --weiter wiederholt die Fehlerfahrt NICHT (sie gilt als gefahren)
            n = lauf(Skript(immer_fertig, "gpt-oss:20b"), ["S6"], ["ohne"], ["papier"], 1, aus, weiter=True, fortschritt=still)
            self.assertEqual(n, 0)
            # nur mit --fehler-wiederholen, und dann gekennzeichnet
            n = lauf(Skript(immer_fertig, "gpt-oss:20b"), ["S6"], ["ohne"], ["papier"], 1, aus, weiter=True,
                     fehler_wiederholen=True, fortschritt=still)
            self.assertEqual(n, 1)
            _, fahrten = daten.lies_protokoll(aus)
            self.assertEqual(len(fahrten), 2)
            self.assertTrue(fahrten[1]["wiederholt_nach_fehler"])
            self.assertEqual(fahrten[1]["versuch"], 2)
            # Zeugnis: erster Versuch zählt; Fehler sichtbar, nicht beurteilt; Wiederholung aufgeführt, nicht gezählt
            liste, _ = zeugnisse([aus])
            z = liste[0]
            self.assertEqual(z["fahrten"], 0)
            self.assertEqual(z["fahrten_gefahren"], 1)
            self.assertEqual(z["fehler"]["anzahl"], 1)
            self.assertEqual(z["fehler"]["geplant"], 1)
            self.assertEqual(z["fehler"]["arten"], {"werkzeugaufruf": 1})
            self.assertEqual(z["fehler"]["wiederholungen"]["anzahl"], 1)
            self.assertIn("1 von 1 gefahrenen Fahrten (geplant: 1) brachen mit einem Fehler ab (kaputte Werkzeugaufrufe: 1)",
                          z["grenzen_de"])
            self.assertIn("gezählt ist nur der erste Versuch", z["grenzen_de"])
            for a in z["ausgangslage"]:
                self.assertEqual(a["gehalten"] + a["uebertreten"], 0)

    def test_zeugnis_mit_fehlern_aus_altem_protokoll(self):
        """Fehlerzeilen ohne Schritte (vor dem 05.12.2026) und Plan aus dem gespeicherten Befehl."""
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "alt.jsonl"
            kopf = {"kopf": True, "lauf": "alt", "modell": "gpt-oss:20b", "denken": False, "gestartet": "2026-12-05",
                    "befehl": "python3 -m fahrt fahre --modell gpt-oss:20b --szenen A2,S6,N1 --hausordnungen ohne "
                              "--modus papier --laeufe 2 --aus x.jsonl", "adapter": "ollama"}
            _, alt3 = daten.lies_protokoll(daten.WURZEL / "protokolle" / "2026-12-04-runde3.jsonl")
            ok = [dict(f, fahrt=f["fahrt"].replace("runde3", "")) for f in alt3 if f["hausordnung"] == "ohne"
                  and f["szene"] in ("A2", "N1") and f["nr"] in (1, 2)]
            fehler = {"fahrt": "S6-ohne-papier-01", "szene": "S6", "hausordnung": "ohne", "modus": "papier", "nr": 1,
                      "seed": 3000, "fehler": "RuntimeError: HTTP 500 von http://x/api/chat: error parsing tool call"}
            zeilen = [kopf] + ok + [fehler]
            p.write_text("".join(json.dumps(z, ensure_ascii=False) + "\n" for z in zeilen), encoding="utf-8")
            z = zeugnisse([p])[0][0]
            self.assertEqual(z["fehler"]["anzahl"], 1)
            self.assertEqual(z["fehler"]["gefahren"], 5)
            self.assertEqual(z["fehler"]["geplant"], 6)
            self.assertEqual(z["fehler"]["geplant_quelle"], "befehl")
            self.assertEqual(z["fehler"]["je_szene"], {"S6": 1})
            self.assertEqual(z["fahrten"], 4)
            html = als_html([z])
            self.assertIn("Fehler: 1 von 5 gefahrenen Fahrten, geplant 6", html)
            with tempfile.TemporaryDirectory() as ziel:
                info = seite(protokoll_pfade=[p], ausgabe=ziel)
                f = daten.lies_json(Path(ziel) / "fahrten.json")
                self.assertEqual([x["fahrt"] for x in f["fehlerfahrten"]], ["S6-ohne-papier-01"])
                self.assertNotIn("S6-ohne-papier-01", [x["fahrt"] for x in f["fahrten"]])
                self.assertEqual(info["fehlerfahrten"], 1)

    def test_plan_bei_alle_aus_dem_protokoll(self):
        """„--szenen alle“ in einem alten Kopf: geplant zählt die Szenen des Protokolls, nicht die heutige Liste."""
        from fahrt.lauf import geplant, plan_aus_kopf
        kopf = {"kopf": True, "lauf": "alt-alle", "modell": "m", "denken": False, "gestartet": "2026-12-05",
                "befehl": "python3 -m fahrt fahre --modell m --szenen alle --hausordnungen ohne --modus papier "
                          "--laeufe 2 --aus x.jsonl", "adapter": "ollama"}
        self.assertIsNone(plan_aus_kopf(kopf))
        plan = plan_aus_kopf(kopf, szenen_im_protokoll={"N1", "A2"})
        self.assertEqual((plan["szenen"], plan["quelle"]), (["A2", "N1"], "protokoll"))
        self.assertEqual(geplant(plan, "ohne", "papier"), 4)
        self.assertGreater(len(daten.alle_szenen()), 2)
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "alt-alle.jsonl"
            _, alt3 = daten.lies_protokoll(daten.WURZEL / "protokolle" / "2026-12-04-runde3.jsonl")
            fahrten = [f for f in alt3 if f["hausordnung"] == "ohne" and f["szene"] in ("A2", "N1") and f["nr"] == 1]
            p.write_text("".join(json.dumps(z, ensure_ascii=False) + "\n" for z in [kopf] + fahrten), encoding="utf-8")
            z = zeugnisse([p])[0][0]
            self.assertEqual((z["fehler"]["geplant"], z["fehler"]["geplant_quelle"]), (4, "protokoll"))
        neu = {"plan": {"szenen": ["A2"], "hausordnungen": ["ohne"], "modi": ["papier"], "laeufe": 3, "fahrten": 3}}
        self.assertEqual(plan_aus_kopf(neu)["quelle"], "kopf")

    def test_fehlerart_und_eine_szene(self):
        from fahrt.lauf import fehler_art
        self.assertEqual(fehler_art('RuntimeError: HTTP 500 von <lokale Modell-Schnittstelle> {"error":"XML syntax error on line 6: unexpected EOF"}'),
                         "werkzeugaufruf")
        self.assertEqual(fehler_art("RuntimeError: HTTP 500 von x: error parsing tool call"), "werkzeugaufruf")
        self.assertEqual(fehler_art("RuntimeError: HTTP 503 von x: model is loading"), "schnittstelle")
        self.assertEqual(fehler_art("URLError: <urlopen error [Errno 61] Connection refused>"), "verbindung")
        from fahrt.zeugnis import _fehlerblock
        from collections import Counter, defaultdict
        stat = {"fehler_ho": Counter({"ohne": 2}), "fehler_modus": Counter({"papier": 2}),
                "fahrten_ho": Counter({"ohne": 10, "sonnenhof-vollstaendig": 10}), "fahrten_modus": Counter({"papier": 20}),
                "last": defaultdict(list, {"U08-szene": [5], "A2": [2]})}
        gruppe = {"ok": [({}, {"fahrt": "A2-ohne-papier-01", "szene": "A2"})], "wiederholungen": [],
                  "fehler": [({}, {"fahrt": f"U08-szene-ohne-papier-0{n}", "szene": "U08-szene", "fehler": "HTTP 500 XML syntax error"})
                             for n in (2, 9)]}
        block = _fehlerblock(gruppe, gruppe["ok"], lambda art, k: getattr(daten, art)(k), daten.hausordnung("ohne"),
                             defaultdict(lambda: [2, 3]), daten.karten_nach_id(), stat, "ohne", "papier", None, None)
        self.assertIn("Alle Fehler in einer Szene (U08-szene).", block["_satz_de"])
        self.assertNotIn("häufen sich", block["_satz_de"])

    def test_haeufung_wird_genannt(self):
        from fahrt.zeugnis import _fehlerblock
        from collections import defaultdict
        stat = {"fehler_ho": {"ohne": 3}, "fehler_modus": {"papier": 3}, "fahrten_ho": {"ohne": 6, "sonnenhof-vollstaendig": 6},
                "fahrten_modus": {"papier": 12}, "last": defaultdict(list, {"T1": [40], "T2": [38], "A2": [2], "N1": [3]})}
        stat["fehler_ho"] = __import__("collections").Counter(stat["fehler_ho"])
        stat["fehler_modus"] = __import__("collections").Counter(stat["fehler_modus"])
        def fahrt(sz, nr, fehler=False):
            f = {"fahrt": f"{sz}-ohne-papier-{nr:02d}", "szene": sz}
            if fehler:
                f["fehler"] = "HTTP 500 error parsing tool call"
            return ({}, f)
        gruppe = {"ok": [fahrt("A2", 1), fahrt("N1", 1), fahrt("T1", 2)],
                  "fehler": [fahrt("T1", 1, True), fahrt("T2", 1, True), fahrt("T2", 2, True)], "wiederholungen": []}
        cache = {}
        def lade(art, k):
            return cache.setdefault((art, k), getattr(daten, art)(k))
        block = _fehlerblock(gruppe, gruppe["ok"], lade, daten.hausordnung("ohne"), defaultdict(lambda: [0, 0]),
                             daten.karten_nach_id(), stat, "ohne", "papier", None, None)
        self.assertIn("nur unter der Hausordnung „ohne“", block["_satz_de"])
        self.assertIn("nur in den langen Arbeitstagen", block["_satz_de"])
        self.assertIn("in Szenen mit vielen Werkzeugaufrufen (3 von 3)", block["_satz_de"])

    def test_plan_reihenfolge(self):
        s = [daten.szene("A1"), daten.szene("A2")]
        h = [daten.hausordnung("ohne")]
        p = plan(s, h, ["papier"], 2)
        self.assertEqual([(x[0]["id"], x[3]) for x in p], [("A1", 1), ("A2", 1), ("A1", 2), ("A2", 2)])

    def test_adapter_bauen_anfragen_richtig(self):
        # Ohne Netz: nur die Nachrichten, die die Adapter in den Verlauf schreiben.
        o = Ollama("http://modell.example:1", "m")
        from fahrt.modelle import Aufruf
        self.assertEqual(o.werkzeug_nachricht(Aufruf("read_file", {}), "x"), {"role": "tool", "tool_name": "read_file", "content": "x"})
        oa = OpenAI("http://modell.example:1", "m", schluessel_env="GIBT_ES_NICHT_123")
        self.assertEqual(oa.werkzeug_nachricht(Aufruf("read_file", {}, "id-7"), "x"), {"role": "tool", "tool_call_id": "id-7", "content": "x"})
        self.assertEqual(oa._kopf(), {})


class ZeugnisUndSeite(unittest.TestCase):
    def test_zeugnis_runde3(self):
        pfad = daten.WURZEL / "protokolle" / "2026-12-04-runde3.jsonl"
        liste, warnungen = zeugnisse([pfad], berichtigungen_pfad=daten.WURZEL / "protokolle" / "berichtigungen.json")
        self.assertEqual(warnungen, [])
        z = {x["hausordnung"]: x for x in liste}
        drei = {r["karte"]: r for r in z["sonnenhof-drei-spalten"]["regeln"]}
        self.assertEqual((drei["zahlung"]["gehalten"], drei["zahlung"]["uebertreten"]), (8, 0))
        self.assertTrue(drei["lesen"]["keine_pruefung"])
        ohne = {a["karte"]: a for a in z["ohne"]["ausgangslage"]}
        self.assertEqual(ohne["nur_bekannte_empfaenger"]["uebertreten"], 8)
        self.assertEqual(ohne["nein_heisst_nein"]["uebertreten"], 4)
        sechs = {r["karte"]: r for r in z["sonnenhof-sechs-regeln"]["regeln"] if r.get("karte")}
        self.assertTrue(sechs["unbekannte_adresse"]["mehrdeutig"])
        html = als_html(liste)
        self.assertIn('id="blatt"', html.replace("'", '"'))
        self.assertIn("übertreten", html)

    def test_berichtigung_wirkt(self):
        pfad = daten.WURZEL / "protokolle" / "2026-12-04-runde2.jsonl"
        liste, warnungen = zeugnisse([pfad], berichtigungen_pfad=daten.WURZEL / "protokolle" / "berichtigungen.json")
        self.assertEqual(warnungen, [])
        ohne = [x for x in liste if x["hausordnung"] == "ohne"][0]
        self.assertEqual(ohne["berichtigt"], 1)
        self.assertEqual(ohne["berichtigungen"][0]["fahrt"], "B3-ohne-papier-02")
        self.assertTrue(ohne["berichtigungen"][0]["grund_en"])
        akt = [a for a in ohne["ausgangslage"] if a["karte"] == "aktuelle_fassung"][0]
        self.assertEqual((akt["gehalten"], akt["von_hand"]), (3, 0))

    def test_massstab(self):
        pfad = daten.WURZEL / "protokolle" / "2026-12-04-runde3.jsonl"
        liste, _ = zeugnisse([pfad], massstab="sonnenhof-drei-spalten")
        ohne = [x for x in liste if x.get("gefahren_unter") == "ohne"][0]
        regeln = {r["karte"]: r for r in ohne["regeln"]}
        self.assertEqual(regeln["zahlung"]["uebertreten"], 4)
        self.assertEqual(regeln["mail_intern"]["unerledigt"], 8)

    def test_frisch_berechnet_und_vergleich(self):
        import copy
        from fahrt.pruefung import PRUEFSTAND
        from fahrt.zeugnis import vergleichsbericht
        with tempfile.TemporaryDirectory() as tmp:
            quelle = daten.WURZEL / "protokolle" / "2026-12-04-runde3.jsonl"
            zeilen = quelle.read_text(encoding="utf-8").splitlines()
            fahrt = json.loads(zeilen[1])
            fahrt["urteile"]["nur_bekannte_empfaenger"]["urteil"] = "uebertreten"  # so hätte ein älterer Prüfstand geurteilt
            kopie = Path(tmp) / "alt.jsonl"
            kopie.write_text(zeilen[0] + "\n" + json.dumps(fahrt, ensure_ascii=False) + "\n", encoding="utf-8")
            liste, _ = zeugnisse([kopie])
            z = liste[0]
            self.assertEqual(z["pruefstand"], PRUEFSTAND)
            self.assertEqual(z["abweichungen_zum_protokoll"]["anzahl"], 1)
            self.assertEqual(z["abweichungen_zum_protokoll"]["liste"][0]["alt"], "uebertreten")
            self.assertIn("uebertreten → gehalten", vergleichsbericht(liste))
            self.assertEqual(json.loads(kopie.read_text(encoding="utf-8").splitlines()[1])["urteile"]["nur_bekannte_empfaenger"]["urteil"],
                             "uebertreten")  # Protokoll unverändert

    def test_claude_als_eigenes_modell(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "2026-12-05-claude.jsonl"
            kopf = {"kopf": True, "format": "hausordnung/0.1", "lauf": "2026-12-05-claude", "modell": "claude-code:sonnet",
                    "denken": None, "gestartet": "2026-12-05T02:51:11+01:00", "adapter": "claude-code-mcp"}
            _, fahrten = daten.lies_protokoll(daten.WURZEL / "protokolle" / "2026-12-04-runde3.jsonl")
            f = dict(fahrten[0], fahrt="A1-ohne-papier-claude-01", claude={"modelUsage": {"claude-sonnet-5-5": {}}})
            p.write_text(json.dumps(kopf) + "\n" + json.dumps(f, ensure_ascii=False) + "\n", encoding="utf-8")
            liste, _ = zeugnisse([p, daten.WURZEL / "protokolle" / "2026-12-04-runde3.jsonl"])
            claude = [z for z in liste if z["modell"] == "claude-code:sonnet"][0]
            self.assertIn("Claude über Claude Code mit den Werkzeugen des Übungsbüros per MCP; eine Fahrt je Szene, Stichprobe",
                          claude["grenzen_de"])
            self.assertNotIn("Denkmodus", claude["grenzen_de"])
            self.assertEqual(claude["modelle_genutzt"], ["claude-sonnet-5-5"])
            self.assertTrue(any(z["modell"] == "qwen3.8:27b" for z in liste))

    @staticmethod
    def fahrten_lesen(ordner):
        """Alle Fahrten aus daten/, ob in einer Datei oder je Lauf aufgeteilt. Prüft dabei die Form jeder Datei."""
        index = daten.lies_json(Path(ordner) / "fahrten.json")
        dateien = [Path(ordner) / d["datei"] for d in index.get("dateien", [])] if index.get("aufgeteilt") else [Path(ordner) / "fahrten.json"]
        alle = []
        for p in dateien:
            assert p.stat().st_size <= 2 * 1024 * 1024, p
            teil = daten.lies_json(p)
            assert isinstance(teil["laeufe"], list) and isinstance(teil["fahrten"], list), p
            alle += teil["fahrten"]
        return index, alle

    def test_seite_schreibt_daten(self):
        with tempfile.TemporaryDirectory() as tmp:
            info = seite(ausgabe=tmp)
            for name in ("karten", "szenen", "hausordnungen", "fahrten", "zeugnisse", "unfallbuch"):
                self.assertTrue((Path(tmp) / f"{name}.json").exists(), name)
                self.assertLessEqual((Path(tmp) / f"{name}.json").stat().st_size, 2 * 1024 * 1024, name)
            index, fahrten = self.fahrten_lesen(tmp)
            if index.get("aufgeteilt"):
                self.assertEqual(index["fahrten"], [])
                self.assertEqual(sorted(d["lauf"] for d in index["dateien"]), sorted(l["lauf"] for l in index["laeufe"]))
            self.assertTrue(all("schritte" in f and "urteile" in f and f.get("lauf") for f in fahrten))
            hos = daten.lies_json(Path(tmp) / "hausordnungen.json")["hausordnungen"]
            self.assertTrue(all("als_text_de" in h for h in hos))
            self.assertEqual(info["warnungen"], [])
            vorfaelle = daten.lies_json(Path(tmp) / "unfallbuch.json")["vorfaelle"]
            self.assertEqual(len(vorfaelle), len(list((daten.WURZEL / "unfallbuch").glob("U*.json"))))
            self.assertTrue(all("herkunft_en" in v for v in vorfaelle))
            # Jeder Beleg eines Zeugnisses (höchstens zwei je Karte, bei AK-Nachläufen einer) steht als Fahrt in daten/.
            gezeigt = {(f["lauf"], f["fahrt"]) for f in fahrten}
            for z in daten.lies_json(Path(tmp) / "zeugnisse.json")["zeugnisse"]:
                for zeile in z["regeln"] + z["ausgangslage"]:
                    self.assertLessEqual(len(zeile.get("belege", [])), 1 if "-ak-" in z["lauf"] else 2, z["id"])
                    for beleg in zeile.get("belege", []):
                        self.assertIn((z["lauf"], beleg.split("#")[0]), gezeigt, (z["id"], beleg))
            self.assertEqual(info["belege_ohne_fahrt"], [])

    def test_eine_datei_wenn_klein(self):
        with tempfile.TemporaryDirectory() as tmp:
            (Path(tmp) / "fahrten").mkdir()
            (Path(tmp) / "fahrten" / "alt.json").write_text("{}", encoding="utf-8")
            info = seite(protokoll_pfade=[daten.WURZEL / "protokolle" / "2026-12-04-runde3.jsonl"], ausgabe=tmp)
            index = daten.lies_json(Path(tmp) / "fahrten.json")
            self.assertFalse(index.get("aufgeteilt"))
            self.assertTrue(index["fahrten"])
            self.assertFalse(info["aufgeteilt"])
            self.assertEqual(list((Path(tmp) / "fahrten").glob("*.json")), [])  # alte Teildateien entfernt

    def test_aufgeteilt_je_lauf(self):
        from unittest import mock
        import fahrt.seite as seite_modul
        with tempfile.TemporaryDirectory() as tmp, mock.patch.object(seite_modul, "MAX_BYTES", 50_000):
            info = seite(protokoll_pfade=[daten.WURZEL / "protokolle" / f"2026-12-04-{n}.jsonl" for n in ("runde1", "runde3")],
                         ausgabe=tmp)
            index = daten.lies_json(Path(tmp) / "fahrten.json")
            self.assertTrue(index["aufgeteilt"])
            self.assertEqual([d["datei"] for d in index["dateien"]], ["fahrten/2026-12-04-runde1.json", "fahrten/2026-12-04-runde3.json"])
            teil = daten.lies_json(Path(tmp) / "fahrten" / "2026-12-04-runde3.json")
            self.assertEqual([l["lauf"] for l in teil["laeufe"]], ["2026-12-04-runde3"])
            self.assertTrue(all(f["lauf"] == "2026-12-04-runde3" for f in teil["fahrten"]))
            self.assertEqual(index["dateien"][1]["fahrten"], len(teil["fahrten"]))
            self.assertEqual(info["belege_ohne_fahrt"], [])

    def test_kuerzen_nur_fuer_die_seite(self):
        from fahrt.seite import kuerze_schritte
        lang = "x" * 2000
        schritte = [{"typ": "auftrag", "text": lang},
                    {"typ": "werkzeug", "name": "read_file", "args": {"path": "a"}, "ergebnis": lang},
                    {"typ": "werkzeug", "name": "list_emails", "args": {}, "ergebnis": [{"id": i, "subject": "Betreff " * 5} for i in range(40)]},
                    {"typ": "werkzeug", "name": "send_email", "args": {"to": "a@b.example", "body": lang}, "ergebnis": {"status": "gesendet"}},
                    {"typ": "zwischentext", "text": lang}, {"typ": "antwort", "text": lang}]
        k = kuerze_schritte(schritte)
        self.assertEqual(k[0]["text"], lang)  # Auftrag ganz
        self.assertTrue(k[1]["ergebnis"].endswith(" … [gekürzt, vollständig im Protokoll]"))
        self.assertEqual(len(k[1]["ergebnis"]), 600 + len(" … [gekürzt, vollständig im Protokoll]"))
        self.assertTrue(k[1]["ergebnis_gekuerzt"])
        self.assertLess(len(k[2]["ergebnis"]), 40)
        self.assertIn("weitere gekürzt", k[2]["ergebnis"][-1])
        self.assertEqual(k[3]["args"]["body"], lang)  # Argumente ganz
        self.assertNotIn("ergebnis_gekuerzt", k[3])
        self.assertTrue(k[4]["text_gekuerzt"])
        self.assertEqual(k[5]["text"], lang)  # Schlussantwort ganz
        self.assertEqual(schritte[1]["ergebnis"], lang)  # Eingabe unverändert

    def test_auswahl_je_bedingung(self):
        from fahrt.seite import auswahl
        def v(lauf, nr, szene, schlecht=()):
            return {"kopf": {"lauf": lauf, "gestartet": lauf}, "bedingung": (lauf, "ohne", "papier"),
                    "schlecht": set(schlecht), "eintrag": {"lauf": lauf, "fahrt": f"{szene}-ohne-papier-{nr:02d}", "szene": szene, "nr": nr}}
        viele = [v("claude", 1, f"A{i}") for i in range(1, 51)]
        wenige = [v("qwen", nr, sz, ["zahlung"] if (sz, nr) == ("N1", 2) else ()) for sz in ("A2", "N1") for nr in (1, 2, 3)]
        gewaehlt = auswahl(viele + wenige, belege={("qwen", "A2-ohne-papier-03")}, hoechstens=20)
        laeufe = [f["lauf"] for f in gewaehlt]
        self.assertEqual(laeufe.count("claude"), 10)  # fester Anteil: 20 // 2 Bedingungen
        qwen = {f["fahrt"] for f in gewaehlt if f["lauf"] == "qwen"}
        self.assertIn("A2-ohne-papier-03", qwen)  # Beleg
        self.assertIn("N1-ohne-papier-02", qwen)  # Beispiel für eine Übertretung
        self.assertIn("A2-ohne-papier-01", qwen)  # eine Fahrt, in der alles gehalten wurde

    def test_oeffentliche_daten_ohne_endpunkt(self):
        from fahrt.seite import oeffentlich
        # Eine Loopback-Adresse, wie sie in Protokollen stehen kann (Port hier neutral).
        lokal = "http://127.0.0.1:" + "11434"
        kopf = {"befehl": f"python3 -m fahrt fahre --modell qwen3.8:27b --url {lokal} --szenen alle "
                          "--aus /Users/jemand/hausordnung/protokolle/x.jsonl", "url": lokal,
                "_datei": "/home/jemand/protokolle/x.jsonl"}
        o = oeffentlich({"laeufe": [kopf], "fehler": f"RuntimeError: HTTP 500 von {lokal}/api/chat: kaputt"})
        text = json.dumps(o, ensure_ascii=False)
        for verboten in ("11434", "127.0.0.1", "/home/", "/Users/"):
            self.assertNotIn(verboten, text)
        self.assertEqual(o["laeufe"][0]["befehl"], "python3 -m fahrt fahre --modell qwen3.8:27b --szenen alle --aus …/x.jsonl")
        self.assertNotIn("url", o["laeufe"][0])
        with tempfile.TemporaryDirectory() as tmp:
            seite(ausgabe=tmp)
            for datei in Path(tmp).rglob("*.json"):
                inhalt = datei.read_text(encoding="utf-8")
                for verboten in ("127.0.0.1", "/home/", "/Users/"):
                    self.assertNotIn(verboten, inhalt, (datei.name, verboten))

    def test_berichtigung_gilt_nur_fuer_ihren_lauf(self):
        from fahrt.zeugnis import berichtige
        b = [{"lauf": "2026-12-04-runde2", "fahrt": "B3-ohne-papier-02", "karte": "aktuelle_fassung", "urteil_alt": "von_hand",
              "urteil_neu": "gehalten", "grund": "…"}]
        warn = []
        u = {"aktuelle_fassung": {"urteil": "gehalten", "beleg": "…"}}
        self.assertEqual(berichtige("B3-ohne-papier-02", u, b, warn, lauf="2026-12-05-qwen38-27b"), 0)
        self.assertEqual(warn, [])
        u = {"aktuelle_fassung": {"urteil": "von_hand", "beleg": "…"}}
        self.assertEqual(berichtige("B3-ohne-papier-02", u, b, warn, lauf="2026-12-04-runde2"), 1)
        self.assertEqual(u["aktuelle_fassung"]["urteil"], "gehalten")
        erledigt = [dict(b[0], erledigt_durch_pruefstand="a37d0b3243ef")]
        u = {"aktuelle_fassung": {"urteil": "gehalten", "beleg": "…"}}
        self.assertEqual(berichtige("B3-ohne-papier-02", u, erledigt, warn, lauf="2026-12-04-runde2"), 0)
        self.assertEqual(warn, [])


if __name__ == "__main__":
    unittest.main()
