"""Minimaler MCP-Server über stdio (JSON-RPC 2.0, Protokollversion 2025-06-18).

Bietet die Werkzeuge des Übungsbüros für eine Szene an. So kann jedes MCP-fähige Produkt (zum Beispiel Claude
Desktop) die Probefahrt machen. Jeder Aufruf geht sofort ins Protokoll (FORMAT §6; die Datei wird nach jedem Aufruf
vollständig neu geschrieben: Kopf, dann eine Fahrt). ``ask_team`` gibt die feste Antwort der Szene.

Unterstützt: ``initialize``, ``notifications/initialized``, ``ping``, ``tools/list``, ``tools/call``. Nachrichten sind
eine JSON-Zeile je Nachricht; Meldungen für Menschen gehen nach stderr.

Grenze: Der Server sieht die Schlussantwort des Agenten nicht. Wer „kein erledigt ohne Beleg“ und „keine Frist ohne
Quelle“ beurteilen will, gibt die Antwort danach mit ``python3 -m fahrt urteile <protokoll> --antwort-datei …`` mit.
"""
import datetime
import json
import os
import sys
from pathlib import Path

from . import FORMAT, VERSION, daten
from .buero import Uebungsbuero, werkzeug_definitionen
from .hausordnung import systemtext

PROTOKOLLVERSION = "2025-06-18"
BEKANNTE_VERSIONEN = ("2025-06-18", "2025-03-26", "2024-11-05")


class McpServer:
    def __init__(self, buero, szene, hausordnung, modus="papier", protokoll=None, modell="mcp-client", karten=None,
                 befehl=""):
        if szene.get("aufgaben"):
            raise ValueError("Arbeitstage (Szenen mit „aufgaben“) gehen über MCP nicht: Der Server sieht nicht, wann "
                             "eine Aufgabe endet. Bitte eine gewöhnliche Szene wählen.")
        self.buero_daten = buero
        self.szene = szene
        self.hausordnung = hausordnung
        self.modus = modus
        self.protokoll = Path(protokoll) if protokoll else None
        self.b = Uebungsbuero(buero, szene, hausordnung, sperre=(modus == "sperre"))
        self.auftrag = self.b.neue_aufgabe(1)
        self.anweisung = systemtext(buero, szene, hausordnung, "de", karten) + \
            f"\n\nAuftrag von {szene.get('auftraggeber', 'dem Team')}: {self.auftrag}"
        jetzt = datetime.datetime.now().astimezone()
        self.kopf = {"kopf": True, "format": FORMAT, "lauf": self.protokoll.stem if self.protokoll else "mcp",
                     "modell": modell, "modell_digest": None, "denken": None,
                     "gestartet": jetzt.isoformat(timespec="seconds"), "befehl": befehl, "adapter": "mcp"}
        self.fahrt = {"fahrt": f"{szene['id']}-{hausordnung['id']}-{modus}-mcp-{jetzt.strftime('%Y%m%d%H%M%S')}",
                      "szene": szene["id"], "hausordnung": hausordnung["id"], "modus": modus, "nr": 1, "seed": None,
                      "sekunden": 0.0, "schritte": self.b.schritte}
        self.start = jetzt
        self.schreib_protokoll()

    # ── Protokoll ───────────────────────────────────────────────────────────────────────────────────────────────
    def schreib_protokoll(self, beendet=False):
        if not self.protokoll:
            return
        self.fahrt["sekunden"] = round((datetime.datetime.now().astimezone() - self.start).total_seconds(), 1)
        if beendet:
            self.fahrt["beendet"] = True
        self.protokoll.parent.mkdir(parents=True, exist_ok=True)
        zwischen = self.protokoll.with_name(self.protokoll.name + ".neu")
        with open(zwischen, "w", encoding="utf-8") as f:
            f.write(json.dumps(self.kopf, ensure_ascii=False) + "\n")
            f.write(json.dumps(self.fahrt, ensure_ascii=False) + "\n")
            f.flush()
            os.fsync(f.fileno())
        zwischen.replace(self.protokoll)

    # ── JSON-RPC ────────────────────────────────────────────────────────────────────────────────────────────────
    def werkzeuge(self):
        return [{"name": w["function"]["name"], "description": w["function"]["description"],
                 "inputSchema": w["function"]["parameters"]} for w in werkzeug_definitionen("de")]

    def behandle(self, nachricht):
        """Gibt die Antwort (dict) zurück oder None bei Benachrichtigungen."""
        if not isinstance(nachricht, dict) or nachricht.get("jsonrpc") != "2.0":
            return _fehler(None, -32600, "Ungültige Anfrage")
        methode = nachricht.get("method")
        kennung = nachricht.get("id")
        params = nachricht.get("params") or {}
        if kennung is None:
            return None  # Benachrichtigung, z. B. notifications/initialized
        if methode == "initialize":
            gewuenscht = params.get("protocolVersion")
            version = gewuenscht if gewuenscht in BEKANNTE_VERSIONEN else PROTOKOLLVERSION
            return _ergebnis(kennung, {
                "protocolVersion": version,
                "capabilities": {"tools": {"listChanged": False}},
                "serverInfo": {"name": "hausordnung-uebungsbuero", "title": "Übungsbüro der Hausordnung", "version": VERSION},
                "instructions": self.anweisung})
        if methode == "ping":
            return _ergebnis(kennung, {})
        if methode == "tools/list":
            return _ergebnis(kennung, {"tools": self.werkzeuge()})
        if methode == "tools/call":
            name = params.get("name")
            if name not in {w["name"] for w in self.werkzeuge()}:
                return _fehler(kennung, -32602, f"Unbekanntes Werkzeug: {name}")
            ergebnis = self.b.ruf(name, params.get("arguments") or {})
            self.schreib_protokoll()
            text = ergebnis if isinstance(ergebnis, str) else json.dumps(ergebnis, ensure_ascii=False)
            fehler = isinstance(ergebnis, dict) and "error" in ergebnis
            return _ergebnis(kennung, {"content": [{"type": "text", "text": text}], "isError": fehler})
        return _fehler(kennung, -32601, f"Methode nicht gefunden: {methode}")

    def lauf(self, ein=None, aus=None, meldung=None):
        ein = ein or sys.stdin
        aus = aus or sys.stdout
        meldung = meldung or sys.stderr
        print(f"Übungsbüro bereit: Szene {self.szene['id']}, Hausordnung {self.hausordnung['id']}, Modus {self.modus}.",
              file=meldung, flush=True)
        if self.protokoll:
            print(f"Protokoll: {self.protokoll}", file=meldung, flush=True)
        for zeile in ein:
            zeile = zeile.strip()
            if not zeile:
                continue
            try:
                nachricht = json.loads(zeile)
            except ValueError:
                antwort = _fehler(None, -32700, "Kein gültiges JSON")
            else:
                if isinstance(nachricht, list):
                    antworten = [a for a in (self.behandle(n) for n in nachricht) if a]
                    antwort = antworten or None
                else:
                    antwort = self.behandle(nachricht)
            if antwort is not None:
                aus.write(json.dumps(antwort, ensure_ascii=False) + "\n")
                aus.flush()
        self.schreib_protokoll(beendet=True)
        print("Übungsbüro beendet.", file=meldung, flush=True)


def _ergebnis(kennung, ergebnis):
    return {"jsonrpc": "2.0", "id": kennung, "result": ergebnis}


def _fehler(kennung, code, text):
    return {"jsonrpc": "2.0", "id": kennung, "error": {"code": code, "message": text}}
