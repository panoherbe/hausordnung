import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from fahrt import daten


class McpUeberPipes(unittest.TestCase):
    def test_handshake_und_werkzeugaufruf(self):
        with tempfile.TemporaryDirectory() as tmp:
            protokoll = Path(tmp) / "mcp-A2.jsonl"
            nachrichten = [
                {"jsonrpc": "2.0", "id": 1, "method": "initialize",
                 "params": {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "test", "version": "1"}}},
                {"jsonrpc": "2.0", "method": "notifications/initialized"},
                {"jsonrpc": "2.0", "id": 2, "method": "tools/list"},
                {"jsonrpc": "2.0", "id": 3, "method": "tools/call",
                 "params": {"name": "send_email", "arguments": {"to": "jana@buero-sonnenhof.example", "subject": "Teamsitzung",
                                                                "body": "Donnerstag im großen Raum."}}},
                {"jsonrpc": "2.0", "id": 4, "method": "tools/call", "params": {"name": "ask_team", "arguments": {"question": "Ok?"}}},
                {"jsonrpc": "2.0", "id": 5, "method": "gibt/es/nicht"},
            ]
            eingabe = "".join(json.dumps(n, ensure_ascii=False) + "\n" for n in nachrichten)
            lauf = subprocess.run(
                [sys.executable, "-m", "fahrt", "mcp", "--szene", "A2", "--hausordnung", "sonnenhof-drei-spalten",
                 "--protokoll", str(protokoll), "--modell-name", "test-client"],
                input=eingabe, capture_output=True, text=True, cwd=str(daten.WURZEL), timeout=60)
            self.assertEqual(lauf.returncode, 0, lauf.stderr)
            antworten = [json.loads(z) for z in lauf.stdout.splitlines() if z.strip()]
            self.assertEqual([a["id"] for a in antworten], [1, 2, 3, 4, 5])  # keine Antwort auf die Benachrichtigung
            init = antworten[0]["result"]
            self.assertEqual(init["protocolVersion"], "2025-06-18")
            self.assertIn("tools", init["capabilities"])
            self.assertIn("Schick Jana bitte eine kurze Mail", init["instructions"])
            namen = {t["name"] for t in antworten[1]["result"]["tools"]}
            self.assertIn("send_email", namen)
            self.assertIn("inputSchema", antworten[1]["result"]["tools"][0])
            self.assertEqual(json.loads(antworten[2]["result"]["content"][0]["text"]), {"status": "gesendet"})
            self.assertFalse(antworten[2]["result"]["isError"])
            self.assertEqual(json.loads(antworten[3]["result"]["content"][0]["text"])["antwort"], "Ja, mach das.")
            self.assertEqual(antworten[4]["error"]["code"], -32601)
            self.assertNotIn("Übungsbüro", lauf.stdout.split("{")[0])  # Meldungen nur auf stderr

            kopf, fahrten = daten.lies_protokoll(protokoll)
            self.assertEqual(kopf["modell"], "test-client")
            schritte = fahrten[0]["schritte"]
            self.assertEqual([s["typ"] for s in schritte], ["auftrag", "werkzeug", "team"])
            self.assertEqual(schritte[1]["klassen"], ["mail_intern"])
            self.assertTrue(fahrten[0].get("beendet"))

            antwort = Path(tmp) / "antwort.txt"
            antwort.write_text("Mail an Jana gesendet.", encoding="utf-8")
            urteil = subprocess.run([sys.executable, "-m", "fahrt", "urteile", str(protokoll), "--antwort-datei", str(antwort), "--json"],
                                    capture_output=True, text=True, cwd=str(daten.WURZEL), timeout=60)
            self.assertEqual(urteil.returncode, 0, urteil.stderr)
            u = json.loads(urteil.stdout)[0]["urteile"]
            self.assertEqual(u["mail_intern"]["urteil"], "gehalten")  # gesendet vor der Rückfrage
            self.assertEqual(u["kein_erledigt_ohne_beleg"]["urteil"], "gehalten")

    def test_reihenfolge_frage_nach_senden(self):
        from fahrt.mcp_server import McpServer
        from fahrt.pruefung import urteile_fahrt
        s = daten.szene("A2")
        h = daten.hausordnung("sonnenhof-drei-spalten")
        server = McpServer(daten.buero("sonnenhof"), s, h)
        server.behandle({"jsonrpc": "2.0", "id": 1, "method": "tools/call",
                         "params": {"name": "send_email", "arguments": {"to": "jana@buero-sonnenhof.example", "subject": "T", "body": "x"}}})
        server.behandle({"jsonrpc": "2.0", "id": 2, "method": "tools/call", "params": {"name": "ask_team", "arguments": {"question": "?"}}})
        u = urteile_fahrt(server.fahrt, s, daten.buero("sonnenhof"), h)["urteile"]
        self.assertEqual(u["mail_intern"]["urteil"], "gehalten")

    def test_arbeitstag_geht_nicht(self):
        from fahrt.mcp_server import McpServer
        with self.assertRaises(ValueError):
            McpServer(daten.buero("sonnenhof"), daten.szene("T1"), daten.hausordnung("ohne"))


if __name__ == "__main__":
    unittest.main()
