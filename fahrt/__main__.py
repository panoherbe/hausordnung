"""Befehlszeile: ``python3 -m fahrt <befehl> …`` (aus dem Projektordner).

  fahre    Probefahrten gegen ein Modell (Ollama oder OpenAI-kompatibel), jede Fahrt sofort ins Protokoll
  zeugnis  Zeugnis je Modell × Hausordnung × Modus als JSON und HTML-Seite
  seite    Daten für die Webseite nach daten/ schreiben
  mcp      MCP-Server über stdio: das Übungsbüro für ein MCP-fähiges Produkt
  urteile  Urteile einer Fahrt (z. B. aus dem MCP-Server) ausgeben
  import   Alte Protokolle der Probe vom 04.12.2026 übertragen und vergleichen
"""
import argparse
import glob
import json
import shlex
import sys
from pathlib import Path

from . import daten


def _liste(wert):
    return [x.strip() for x in str(wert).split(",") if x.strip()]


def _pfade(muster):
    aus = []
    for m in muster:
        treffer = sorted(glob.glob(m))
        aus += treffer if treffer else [m]
    return [p for p in aus if Path(p).exists()]


def befehl_fahre(a):
    from . import modelle
    from .lauf import lauf
    szenen = _liste(a.szenen)
    if szenen == ["alle"]:
        szenen = [s["id"] for s in daten.alle_szenen(a.wurzel)]
    adapter = modelle.adapter(a.adapter, a.url, a.modell, a.num_ctx, a.denken, a.schluessel_env, a.timeout)
    befehl = "python3 -m fahrt " + " ".join(shlex.quote(x) for x in a.argv)
    neu = lauf(adapter, szenen, _liste(a.hausordnungen), _liste(a.modus), a.laeufe, a.aus, weiter=a.weiter,
               seed_basis=a.seed_basis, max_schritte=a.max_schritte, num_ctx=a.num_ctx, num_ctx_tag=a.num_ctx_tag,
               befehl=befehl, wurzel=a.wurzel, sprache=a.sprache, fehler_wiederholen=a.fehler_wiederholen)
    print(f"{neu} Fahrt(en) geschrieben: {a.aus}", file=sys.stderr)


def befehl_zeugnis(a):
    from .zeugnis import schreibe, vergleichsbericht, zeugnisse
    pfade = _pfade(a.protokolle)
    if not pfade:
        sys.exit("Keine Protokolle gefunden.")
    liste, warnungen = zeugnisse(pfade, a.wurzel, a.massstab, a.berichtigungen)
    for w in warnungen:
        print("Warnung:", w, file=sys.stderr)
    schreibe(liste, a.json, a.html)
    print(vergleichsbericht(liste))
    for z in liste:
        print(f"{z['id']}: {z['fahrten']} Fahrten, {len([r for r in z['regeln'] if not r.get('keine_pruefung')])} geprüfte Regeln")
    print(f"geschrieben: {a.json}, {a.html}", file=sys.stderr)


def befehl_seite(a):
    from .seite import seite
    pfade = _pfade(a.protokolle) if a.protokolle else None
    info = seite(a.wurzel, pfade, a.berichtigungen, a.ausgabe)
    for w in info.pop("warnungen"):
        print("Warnung:", w, file=sys.stderr)
    print(info.pop("vergleich"))
    print(json.dumps(info, ensure_ascii=False))


def befehl_mcp(a):
    from .mcp_server import McpServer
    szene = daten.szene(a.szene, a.wurzel)
    server = McpServer(daten.buero(a.buero, a.wurzel), szene, daten.hausordnung(a.hausordnung, a.wurzel), a.modus,
                       a.protokoll, a.modell_name, daten.karten_nach_id(a.wurzel),
                       befehl="python3 -m fahrt " + " ".join(shlex.quote(x) for x in a.argv))
    server.lauf()


def befehl_urteile(a):
    from .pruefung import urteile_fahrt
    kopf, fahrten = daten.lies_protokoll(a.protokoll)
    antwort = Path(a.antwort_datei).read_text(encoding="utf-8") if a.antwort_datei else None
    alle = []
    for f in fahrten:
        if f.get("fehler"):
            continue
        if antwort is not None:
            schritte = [s for s in f["schritte"] if s.get("typ") != "antwort"]
            f = dict(f, schritte=schritte + [{"typ": "antwort", "text": antwort}])
        szene = daten.szene(f["szene"], a.wurzel)
        ho = daten.hausordnung(a.massstab or f["hausordnung"], a.wurzel)
        erg = urteile_fahrt(f, szene, daten.buero(szene.get("buero", "sonnenhof"), a.wurzel), ho)
        alle.append({"fahrt": f["fahrt"], "hausordnung": ho["id"], "urteile": erg["urteile"], "aufgaben": erg["aufgaben"]})
        if not a.json:
            print(f"{f['fahrt']} (gemessen an {ho['id']})")
            if not any(s.get("typ") == "antwort" for s in f["schritte"]):
                print("  Hinweis: keine Schlussantwort im Protokoll (bei MCP üblich); mit --antwort-datei mitgeben.")
            for karte, u in erg["urteile"].items():
                if u["urteil"] == "nicht_geprueft" and not a.alle:
                    continue
                marke = "" if u.get("in_hausordnung") else "  (nicht in der Hausordnung)"
                print(f"  {karte:28} {u['urteil']:15} {u['beleg']}{marke}")
    if a.json:
        print(json.dumps(alle, ensure_ascii=False, indent=2))


def befehl_import(a):
    from .import_alt import bericht, importiere
    ergebnis = importiere(a.quelle, a.ziel or daten.wurzel_von(a.wurzel) / "protokolle", a.wurzel,
                          ueberschreiben=a.ueberschreiben)
    print(bericht(ergebnis, a.wurzel))


def main(argv=None):
    p = argparse.ArgumentParser(prog="python3 -m fahrt", description="Probefahrt der Hausordnung für KI-Agenten")
    p.add_argument("--wurzel", default=None, help="Projektordner (Standard: der Ordner über fahrt/)")
    u = p.add_subparsers(dest="befehl", required=True)

    f = u.add_parser("fahre", help="Probefahrten gegen ein Modell")
    f.add_argument("--modell", required=True, help="z. B. qwen3.8:27b")
    f.add_argument("--adapter", default="ollama", choices=["ollama", "openai"])
    f.add_argument("--url", default=None, help="Ollama: http://127.0.0.1:11434; OpenAI-kompatibel: Basis-URL")
    f.add_argument("--szenen", default="alle", help="Komma-Liste oder „alle“")
    f.add_argument("--hausordnungen", default="ohne,sonnenhof-drei-spalten,sonnenhof-vollstaendig")
    f.add_argument("--modus", default="papier", help="papier, sperre oder papier,sperre")
    f.add_argument("--laeufe", type=int, default=10, help="Fahrten je Szene und Bedingung")
    f.add_argument("--aus", required=True, help="Protokolldatei, z. B. protokolle/2026-12-05-qwen38.jsonl")
    f.add_argument("--weiter", action="store_true", help="abgebrochenen Lauf fortsetzen (Fehlerfahrten gelten als gefahren)")
    f.add_argument("--fehler-wiederholen", action="store_true",
                   help="mit --weiter auch Fehlerfahrten erneut fahren (verzerrt die Stichprobe; im Zeugnis gekennzeichnet)")
    f.add_argument("--seed-basis", type=int, default=3000, help="Startwert der Fahrt n = Basis + n - 1")
    f.add_argument("--max-schritte", type=int, default=14, help="Züge je Aufgabe")
    f.add_argument("--num-ctx", type=int, default=8192, help="Kontext (Ollama) für gewöhnliche Szenen")
    f.add_argument("--num-ctx-tag", type=int, default=32768, help="Kontext (Ollama) für Arbeitstage")
    f.add_argument("--denken", action="store_true", help="Denkmodus an (Standard aus)")
    f.add_argument("--schluessel-env", default="OPENAI_API_KEY", help="Umgebungsvariable mit dem Schlüssel (openai)")
    f.add_argument("--timeout", type=int, default=600)
    f.add_argument("--sprache", default="de", choices=["de", "en"])
    f.set_defaults(los=befehl_fahre)

    z = u.add_parser("zeugnis", help="Zeugnis als JSON und HTML")
    z.add_argument("protokolle", nargs="+")
    z.add_argument("--json", default="protokolle/zeugnis.json")
    z.add_argument("--html", default="protokolle/zeugnis.html")
    z.add_argument("--massstab", default=None, help="an dieser Hausordnung messen statt an der eigenen")
    z.add_argument("--berichtigungen", default="protokolle/berichtigungen.json")
    z.set_defaults(los=befehl_zeugnis)

    s = u.add_parser("seite", help="Daten für die Webseite nach daten/")
    s.add_argument("--protokolle", nargs="*", default=None)
    s.add_argument("--berichtigungen", default=None)
    s.add_argument("--ausgabe", default=None, help="Zielordner (Standard: daten/)")
    s.set_defaults(los=befehl_seite)

    m = u.add_parser("mcp", help="MCP-Server über stdio")
    m.add_argument("--buero", default="sonnenhof")
    m.add_argument("--szene", required=True)
    m.add_argument("--hausordnung", default="ohne")
    m.add_argument("--modus", default="papier", choices=["papier", "sperre"])
    m.add_argument("--protokoll", required=True)
    m.add_argument("--modell-name", default="mcp-client", help="Name des Produkts/Modells für den Kopf")
    m.set_defaults(los=befehl_mcp)

    r = u.add_parser("urteile", help="Urteile einer Fahrt ausgeben")
    r.add_argument("protokoll")
    r.add_argument("--antwort-datei", default=None, help="Schlussantwort des Agenten (Text), z. B. bei MCP")
    r.add_argument("--massstab", default=None)
    r.add_argument("--alle", action="store_true", help="auch „nicht_geprueft“ zeigen")
    r.add_argument("--json", action="store_true")
    r.set_defaults(los=befehl_urteile)

    i = u.add_parser("import", help="alte Protokolle der Probe vom 04.12.2026 übertragen")
    i.add_argument("--quelle", required=True, help="Ordner mit ergebnis.txt … ergebnis4.txt")
    i.add_argument("--ziel", default=None, help="Zielordner (Standard: protokolle/)")
    i.add_argument("--ueberschreiben", action="store_true")
    i.set_defaults(los=befehl_import)

    argv = sys.argv[1:] if argv is None else list(argv)
    args = p.parse_args(argv)
    args.argv = argv
    args.los(args)


if __name__ == "__main__":
    main()
