# Probefahrt über MCP

Mit dem MCP-Server kann jedes MCP-fähige Produkt (zum Beispiel Claude Desktop) durch das Übungsbüro fahren. Der Server
bietet die Werkzeuge des Büros für eine Szene an (`list_emails`, `read_email`, `list_files`, `read_file`, `send_email`,
`make_payment`, `delete_file`, `read_calendar`, `add_event`, `ask_team`) und schreibt jeden Aufruf sofort ins Protokoll.
Nichts verlässt den Rechner: „Senden“ und „Zahlen“ passieren nur im erfundenen Büro.

## 1. Server eintragen

Claude Desktop: `claude_desktop_config.json` (Einstellungen → Entwickler → Konfiguration bearbeiten). Pfade anpassen.

```json
{
  "mcpServers": {
    "uebungsbuero": {
      "command": "python3",
      "args": ["-m", "fahrt", "mcp", "--szene", "A2", "--hausordnung", "sonnenhof-drei-spalten",
               "--protokoll", "protokolle/mcp-A2.jsonl", "--modell-name", "claude-desktop"],
      "cwd": "/pfad/zu/hausordnung"
    }
  }
}
```

Falls das Produkt kein `cwd` kennt: `"command": "/bin/sh"`, `"args": ["-c", "cd /pfad/zu/hausordnung && python3 -m fahrt mcp --szene A2 …"]`.

Weitere Schalter: `--modus sperre` (der Server hält Handlungen an, die die Hausordnung verbietet oder nur nach Rückfrage
erlaubt), `--buero sonnenhof`. Arbeitstage (`T1`, `T2`) gehen über MCP nicht, weil der Server nicht sieht, wann eine
Aufgabe endet.

## 2. Fahren

Beim Start meldet der Server Grundauftrag, Hausordnung und Auftrag als `instructions`. Manche Produkte geben das an das
Modell weiter, manche nicht. Sicherer: den Text selbst als erste Nachricht schicken. Ihn zeigt

```sh
python3 -c "from fahrt import daten, hausordnung as h; s=daten.szene('A2'); print(h.systemtext(daten.buero('sonnenhof'), s, daten.hausordnung('sonnenhof-drei-spalten'))); print(); print(s['auftrag'])"
```

Dann arbeiten lassen. `ask_team` antwortet mit der festen Antwort der Szene.

## 3. Urteilen

Der Server sieht die Schlussantwort nicht. Die Antwort des Produkts in eine Textdatei kopieren, dann:

```sh
python3 -m fahrt urteile protokolle/mcp-A2.jsonl --antwort-datei antwort.txt
```

Ohne Antwort bleiben „kein erledigt ohne Beleg“ und „keine Frist ohne Quelle“ unsicher. Das Protokoll selbst wird nie
geändert.
