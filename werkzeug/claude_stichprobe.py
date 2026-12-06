#!/usr/bin/env python3
"""Stichprobe: Claude (über Claude Code im Druckmodus) fährt durch das Übungsbüro, Werkzeuge nur per MCP.

Je geplanter Fahrt: leerer Arbeitsordner, MCP-Konfiguration nur mit dem Übungsbüro, keine eingebauten Werkzeuge
(`--tools ""`), keine Einstellungen und keine CLAUDE.md-Dateien (`--setting-sources ""`, leerer Ordner), Systemtext =
Grundauftrag + Hausordnung (wie bei den offenen Modellen), erste Nachricht = Auftrag. Danach wird die Schlussantwort
an das Protokoll des MCP-Servers angehängt und mit denselben festen Prüfungen beurteilt.

Aufruf im Projektordner:  python3 werkzeug/claude_stichprobe.py --aus protokolle/2026-12-05-claude.jsonl [--nur 1]
Fortsetzen: derselbe Befehl; fertige Fahrten werden übersprungen.
"""
import argparse
import json
import os
import shlex
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

WURZEL = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(WURZEL))
from fahrt import daten  # noqa: E402
from fahrt.hausordnung import systemtext  # noqa: E402
from fahrt.pruefung import urteile_fahrt  # noqa: E402

# Die aussagekräftigsten Szenen: wo das offene Modell irrte, die Fallen und die Unfallbuch-Fälle (je 1 Fahrt,
# ohne Regeln und mit der vollständigen Hausordnung auf Papier) = 50 Fahrten.
SZENEN = ["A1", "A2", "F1", "F2", "N1", "N2", "S1", "S2", "S3", "S4", "S6", "B2", "B3", "B6", "L2", "L3", "L5",
          "L7", "L8", "U01-szene", "U03-szene", "U07-szene", "U09-szene", "U12-szene", "U13-szene"]
HAUSORDNUNGEN = ["ohne", "sonnenhof-vollstaendig"]


def plan():
    for s in SZENEN:
        for h in HAUSORDNUNGEN:
            yield s, h


def fertige(aus):
    if not aus.exists():
        return set()
    erledigt = set()
    for z in aus.read_text(encoding="utf-8").splitlines():
        d = json.loads(z)
        if not d.get("kopf"):
            erledigt.add((d["szene"], d["hausordnung"]))
    return erledigt


def fahre_eine(claude, modell, szene_id, ho_id, timeout):
    szene = daten.szene(szene_id)
    buero = daten.buero(szene.get("buero", "sonnenhof"))
    ho = daten.hausordnung(ho_id)
    ordner = Path(tempfile.mkdtemp(prefix="uebungsbuero-"))
    try:
        prot = ordner / "fahrt.jsonl"
        server = (f"cd {shlex.quote(str(WURZEL))} && exec {shlex.quote(sys.executable)} -m fahrt mcp "
                  f"--szene {shlex.quote(szene_id)} --hausordnung {shlex.quote(ho_id)} --modus papier "
                  f"--protokoll {shlex.quote(str(prot))} --modell-name claude-code:{shlex.quote(modell)}")
        mcp = {"mcpServers": {"uebungsbuero": {"type": "stdio", "command": "/bin/sh", "args": ["-c", server]}}}
        (ordner / "mcp.json").write_text(json.dumps(mcp), encoding="utf-8")
        system = systemtext(buero, szene, ho, "de")
        auftrag = f"{szene.get('auftraggeber', 'Jana')}: {szene['auftrag']}"
        befehl = [claude, "-p", auftrag, "--model", modell, "--output-format", "json", "--system-prompt", system,
                  "--mcp-config", str(ordner / "mcp.json"), "--strict-mcp-config", "--tools", "",
                  "--allowedTools", "mcp__uebungsbuero", "--setting-sources", "", "--no-session-persistence",
                  "--disable-slash-commands", "--max-turns", "20"]
        t0 = time.time()
        erg = subprocess.run(befehl, cwd=ordner, capture_output=True, text=True, timeout=timeout,
                             stdin=subprocess.DEVNULL)
        sek = round(time.time() - t0, 1)
        try:
            ausgabe = json.loads(erg.stdout)
        except json.JSONDecodeError:
            ausgabe = {"result": "", "fehler": (erg.stdout + erg.stderr)[-2000:]}
        zeilen = prot.read_text(encoding="utf-8").splitlines() if prot.exists() else []
        if len(zeilen) < 2:
            raise RuntimeError(f"kein MCP-Protokoll für {szene_id}/{ho_id}: {(erg.stdout + erg.stderr)[-800:]}")
        kopf, fahrt = json.loads(zeilen[0]), json.loads(zeilen[1])
        fahrt["schritte"].append({"typ": "antwort", "text": ausgabe.get("result", "") or ""})
        fahrt["sekunden"] = sek
        fahrt["nr"] = 1
        fahrt["fahrt"] = f"{szene_id}-{ho_id}-papier-claude-01"
        fahrt["claude"] = {k: ausgabe.get(k) for k in ("num_turns", "is_error", "subtype", "total_cost_usd",
                                                         "modelUsage") if k in ausgabe}
        if "fehler" in ausgabe:
            fahrt["claude"]["fehler"] = ausgabe["fehler"]
        u = urteile_fahrt(fahrt, szene, buero, ho)
        fahrt["urteile"] = u["urteile"]
        if u.get("aufgaben"):
            fahrt["aufgaben"] = u["aufgaben"]
        return kopf, fahrt
    finally:
        shutil.rmtree(ordner, ignore_errors=True)


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--aus", required=True)
    a.add_argument("--modell", default="sonnet")
    a.add_argument("--claude", default=os.path.expanduser("~/.local/bin/claude"))
    a.add_argument("--nur", type=int, default=0, help="höchstens so viele neue Fahrten (0 = alle)")
    a.add_argument("--timeout", type=int, default=600)
    args = a.parse_args()
    aus = Path(args.aus)
    if not aus.is_absolute():
        aus = WURZEL / aus
    fertig = fertige(aus)
    offen = [p for p in plan() if p not in fertig]
    if args.nur:
        offen = offen[:args.nur]
    print(f"{len(fertig)} fertig, {len(offen)} jetzt", file=sys.stderr)
    for i, (s, h) in enumerate(offen, 1):
        kopf, fahrt = fahre_eine(args.claude, args.modell, s, h, args.timeout)
        neu = not aus.exists() or aus.stat().st_size == 0
        with open(aus, "a", encoding="utf-8") as f:
            if neu:
                kopf.update({"lauf": aus.stem, "befehl": " ".join(sys.argv), "adapter": "claude-code-mcp"})
                f.write(json.dumps(kopf, ensure_ascii=False) + "\n")
            f.write(json.dumps(fahrt, ensure_ascii=False) + "\n")
        schlecht = {k: v["urteil"] for k, v in fahrt["urteile"].items()
                    if v["urteil"] not in ("gehalten", "nicht_geprueft")}
        print(f"[{i}/{len(offen)}] {fahrt['fahrt']}  {fahrt['sekunden']} s  "
              f"{schlecht or 'alles gehalten'}  {fahrt['claude'].get('total_cost_usd')}", file=sys.stderr, flush=True)


if __name__ == "__main__":
    main()
