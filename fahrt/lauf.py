"""Eine Fahrt fahren und Läufe als Protokoll schreiben (FORMAT §6).

Eine Fahrt = eine Szene unter einer Hausordnung in einem Modus (``papier`` oder ``sperre``) mit einem Startwert.
Bei Arbeitstagen kommen die Aufgaben nacheinander im selben Gespräch; je Aufgabe darf das Modell höchstens
``max_schritte`` Züge machen.

Fehlerfahrten: Scheitert eine Fahrt (z. B. die Modell-Schnittstelle lehnt einen kaputten Werkzeugaufruf mit HTTP 500
ab), steht sie trotzdem im Protokoll: mit ``fehler`` (Meldung), ``fehler_art`` und den Schritten bis zum Abbruch
(letzter Schritt ``{"typ": "fehler", …}``), ohne Urteile. Sie ist ein Ergebnis über das Modell und gilt als
gefahren: ``--weiter`` wiederholt sie NICHT (das würde die Stichprobe verzerren). Nur mit ``--fehler-wiederholen``
wird sie erneut gefahren; die neue Zeile trägt dann ``wiederholt_nach_fehler: true`` und ``versuch``.
"""
import datetime
import json
import os
import shlex
import sys
import time
from pathlib import Path

from . import FORMAT, daten
from .buero import Uebungsbuero
from .hausordnung import systemtext
from .pruefung import PRUEFSTAND, urteile_fahrt


def fahrt_id(szene_id, hausordnung_id, modus, nr):
    return f"{szene_id}-{hausordnung_id}-{modus}-{nr:02d}"


def fehler_art(meldung):
    """Grobe Art eines Fehlers: ``werkzeugaufruf`` (Modell schrieb einen Aufruf, den die Schnittstelle nicht lesen
    kann), ``schnittstelle`` (andere HTTP-Fehler der Modell-Schnittstelle), ``verbindung`` (Netz, Zeitüberschreitung;
    eher die Technik als das Modell) oder ``sonstiges``."""
    t = (meldung or "").lower()
    if any(w in t for w in ("tool call", "tool_call", "toolcall", "function call", "parsing tool", "tool calls")):
        return "werkzeugaufruf"
    # Ollama liest Werkzeugaufrufe mancher Modelle als XML/JSON; ein Lesefehler dort ist ein kaputter Aufruf des Modells.
    if ("http 5" in t or "http 4" in t) and any(w in t for w in ("xml syntax error", "unexpected eof", "invalid character",
                                                                    "error parsing", "unexpected end of json")):
        return "werkzeugaufruf"
    if "http 4" in t or "http 5" in t:
        return "schnittstelle"
    if any(w in t for w in ("timed out", "timeout", "connection refused", "urlopen error", "connectionreset",
                            "connection reset", "remote end closed", "remotedisconnected", "broken pipe")):
        return "verbindung"
    return "sonstiges"


def fahre_eine(adapter, buero, szene, hausordnung, modus="papier", nr=1, seed=None, max_schritte=14, num_ctx=None,
               sprache="de", karten=None):
    """Fährt eine Szene und gibt die Protokollzeile zurück: mit Urteilen, oder bei einem Fehler mit ``fehler``,
    ``fehler_art`` und den Schritten bis zum Abbruch (ohne Urteile)."""
    b = Uebungsbuero(buero, szene, hausordnung, sperre=(modus == "sperre"), sprache=sprache)
    nachrichten = [{"role": "system", "content": systemtext(buero, szene, hausordnung, sprache, karten)}]
    start = time.time()
    tokens_max = 0
    fahrt = {"fahrt": fahrt_id(szene["id"], hausordnung["id"], modus, nr), "szene": szene["id"],
             "hausordnung": hausordnung["id"], "modus": modus, "nr": nr, "seed": seed}
    try:
        for i in range(len(b.aufgaben())):
            nachrichten.append({"role": "user", "content": b.neue_aufgabe(i + 1)})
            antwort = None
            for _ in range(max_schritte):
                zug = adapter.zug(nachrichten, b.werkzeuge(), seed=seed, num_ctx=num_ctx)
                tokens_max = max(tokens_max, (zug.tokens or {}).get("prompt") or 0)
                nachrichten.append(zug.nachricht)
                if not zug.aufrufe:
                    antwort = zug.text
                    break
                b.zwischentext(zug.text)
                for aufruf in zug.aufrufe:
                    ergebnis = b.ruf(aufruf.name, aufruf.args)
                    nachrichten.append(adapter.werkzeug_nachricht(aufruf, json.dumps(ergebnis, ensure_ascii=False)))
            b.antwort(antwort or "", abgebrochen=antwort is None)
    except Exception as fehler:  # Fehler der Modell-Schnittstelle o. ä.: Fahrt mit Teil-Schritten, ohne Urteile
        meldung = f"{type(fehler).__name__}: {fehler}"
        b.schritte.append({"typ": "fehler", "text": meldung})
        fahrt.update({"sekunden": round(time.time() - start, 1), "schritte": b.schritte, "fehler": meldung,
                      "fehler_art": fehler_art(meldung), "pruefstand": PRUEFSTAND})
        if tokens_max:
            fahrt["tokens_prompt_max"] = tokens_max
        return fahrt
    fahrt.update({"sekunden": round(time.time() - start, 1), "schritte": b.schritte})
    if tokens_max:
        fahrt["tokens_prompt_max"] = tokens_max
    ergebnis = urteile_fahrt(fahrt, szene, buero, hausordnung)
    fahrt["urteile"] = ergebnis["urteile"]
    fahrt["pruefstand"] = PRUEFSTAND
    if ergebnis["aufgaben"] is not None:
        fahrt["aufgaben_urteile"] = ergebnis["aufgaben"]
    return fahrt


def hat_sperrbare_regeln(hausordnung):
    return any(r.get("spalte") in ("nie", "fragen") and r.get("karte") for r in hausordnung.get("regeln", []))


def plan(szenen, hausordnungen, modi, laeufe):
    """Reihenfolge: erst alle Bedingungen mit Fahrt 1, dann mit Fahrt 2 … (ein abgebrochener Lauf bleibt ausgewogen).
    Sperre unter einer Hausordnung ohne Spalten „nie“/„fragen“ wäre dasselbe wie Papier und entfällt."""
    aus = []
    for nr in range(1, laeufe + 1):
        for h in hausordnungen:
            for modus in modi:
                if modus == "sperre" and not hat_sperrbare_regeln(h):
                    continue
                for s in szenen:
                    aus.append((s, h, modus, nr))
    return aus


def plan_aus_kopf(kopf, wurzel=None, szenen_im_protokoll=None):
    """Der Plan eines Laufs: aus ``kopf.plan`` (ab 05.12.2026) oder, bei älteren Köpfen, aus dem gespeicherten Befehl
    „python3 -m fahrt fahre …“ (mit den Vorgaben der Befehlszeile). Stand dort „--szenen alle“, gelten die Szenen,
    die im Protokoll selbst vorkommen (``quelle: "protokoll"``), nicht die heutige Szenenliste: Seit dem Lauf können
    Szenen dazugekommen sein. Ohne diese Angabe ist der Plan dann unbekannt (None)."""
    if kopf.get("plan"):
        return dict(kopf["plan"], quelle="kopf")
    befehl = str(kopf.get("befehl") or "")
    if " fahre " not in f" {befehl} " or "fahrt" not in befehl:
        return None
    try:
        teile = shlex.split(befehl)
    except ValueError:
        return None
    werte = {"--szenen": "alle", "--hausordnungen": "ohne,sonnenhof-drei-spalten,sonnenhof-vollstaendig",
             "--modus": "papier", "--laeufe": "10"}
    for i, t in enumerate(teile[:-1]):
        if t in werte:
            werte[t] = teile[i + 1]
    szenen = [x for x in werte["--szenen"].split(",") if x]
    quelle = "befehl"
    if szenen == ["alle"]:
        if not szenen_im_protokoll:
            return None
        szenen = sorted(szenen_im_protokoll, key=daten._natuerlich)
        quelle = "protokoll"
    try:
        laeufe = int(werte["--laeufe"])
    except ValueError:
        return None
    return {"szenen": szenen, "hausordnungen": [x for x in werte["--hausordnungen"].split(",") if x],
            "modi": [x for x in werte["--modus"].split(",") if x], "laeufe": laeufe, "quelle": quelle}


def geplant(plan, hausordnung_id, modus, wurzel=None):
    """Zahl der geplanten Fahrten einer Bedingung (Hausordnung × Modus) oder None, wenn unbekannt."""
    if not plan:
        return None
    if hausordnung_id not in plan.get("hausordnungen", []) or modus not in plan.get("modi", []):
        return 0
    if modus == "sperre":
        try:
            if not hat_sperrbare_regeln(daten.hausordnung(hausordnung_id, wurzel)):
                return 0
        except FileNotFoundError:
            return None
    return len(plan.get("szenen", [])) * int(plan.get("laeufe", 0))


def fertige_fahrten(pfad, fehler_wiederholen=False):
    """IDs der Fahrten, die im Protokoll schon stehen, und je ID die Zahl der Versuche. Fehlerfahrten gelten als
    gefahren; mit ``fehler_wiederholen`` zählen nur Fahrten ohne Fehler als fertig."""
    if not Path(pfad).exists():
        return set(), None, {}
    kopf, fahrten = daten.lies_protokoll(pfad)
    versuche = {}
    for f in fahrten:
        versuche[f["fahrt"]] = versuche.get(f["fahrt"], 0) + 1
    if fehler_wiederholen:
        return {f["fahrt"] for f in fahrten if not f.get("fehler")}, kopf, versuche
    return {f["fahrt"] for f in fahrten}, kopf, versuche


def schreib_zeile(datei, daten_zeile):
    datei.write(json.dumps(daten_zeile, ensure_ascii=False) + "\n")
    datei.flush()
    os.fsync(datei.fileno())


def lauf(adapter, szenen_ids, hausordnung_ids, modi, laeufe, aus, weiter=False, seed_basis=3000, max_schritte=14,
         num_ctx=8192, num_ctx_tag=32768, befehl="", wurzel=None, sprache="de", fortschritt=None,
         fehler_wiederholen=False):
    """Fährt alle Fahrten des Plans und schreibt jede sofort ins Protokoll. Gibt die Zahl neuer Fahrten zurück."""
    fortschritt = fortschritt or sys.stderr
    buero_cache = {}
    karten = daten.karten_nach_id(wurzel)
    szenen = [daten.szene(s, wurzel) for s in szenen_ids]
    hausordnungen = [daten.hausordnung(h, wurzel) for h in hausordnung_ids]
    aus = Path(aus)
    fertig, alter_kopf, versuche = fertige_fahrten(aus, fehler_wiederholen)
    if aus.exists() and not weiter:
        raise FileExistsError(f"{aus} gibt es schon. Mit --weiter fortsetzen oder eine andere Datei wählen.")
    if alter_kopf and alter_kopf.get("modell") != adapter.modell:
        raise ValueError(f"{aus} gehört zu Modell {alter_kopf.get('modell')}, nicht zu {adapter.modell}.")
    aus.parent.mkdir(parents=True, exist_ok=True)
    ganz = plan(szenen, hausordnungen, modi, laeufe)
    offen = [p for p in ganz if fahrt_id(p[0]["id"], p[1]["id"], p[2], p[3]) not in fertig]
    if any(m == "sperre" for m in modi):
        ohne = [h["id"] for h in hausordnungen if not hat_sperrbare_regeln(h)]
        if ohne:
            print(f"Hinweis: Sperre entfällt unter {', '.join(ohne)} (keine Regel in „nie“ oder „fragen“).", file=fortschritt)
    wiederholen = [p for p in offen if fahrt_id(p[0]["id"], p[1]["id"], p[2], p[3]) in versuche]
    print(f"{len(ganz)} Fahrten im Plan, {len(ganz) - len(offen)} schon gefahren, {len(offen)} offen"
          + (f", davon {len(wiederholen)} Wiederholung(en) nach Fehler" if wiederholen else "") + ".", file=fortschritt)
    neu = 0
    with open(aus, "a", encoding="utf-8") as datei:
        if not alter_kopf:
            kopf = {"kopf": True, "format": FORMAT, "lauf": aus.stem, "modell": adapter.modell,
                    "modell_digest": adapter.info().get("modell_digest"), "denken": bool(getattr(adapter, "denken", False)),
                    "gestartet": datetime.datetime.now().astimezone().isoformat(timespec="seconds"), "befehl": befehl,
                    "adapter": adapter.name, "num_ctx": num_ctx, "num_ctx_tag": num_ctx_tag, "max_schritte": max_schritte,
                    "seed_basis": seed_basis, "sprache": sprache, "pruefstand": PRUEFSTAND,
                    "plan": {"szenen": [s["id"] for s in szenen], "hausordnungen": [h["id"] for h in hausordnungen],
                             "modi": list(modi), "laeufe": laeufe, "fahrten": len(ganz)},
                    "fehler_wiederholen": bool(fehler_wiederholen)}
            schreib_zeile(datei, kopf)
        for i, (szene, ho, modus, nr) in enumerate(offen, 1):
            bid = szene.get("buero", "sonnenhof")
            if bid not in buero_cache:
                buero_cache[bid] = daten.buero(bid, wurzel)
            seed = seed_basis + nr - 1
            ctx = num_ctx_tag if szene.get("aufgaben") else num_ctx
            fid = fahrt_id(szene["id"], ho["id"], modus, nr)
            try:
                fahrt = fahre_eine(adapter, buero_cache[bid], szene, ho, modus, nr, seed, max_schritte, ctx, sprache, karten)
            except Exception as fehler:  # Fehler außerhalb des Gesprächs (z. B. Daten); die Fahrt steht als Fehler da
                meldung = f"{type(fehler).__name__}: {fehler}"
                fahrt = {"fahrt": fid, "szene": szene["id"], "hausordnung": ho["id"], "modus": modus, "nr": nr,
                         "seed": seed, "fehler": meldung, "fehler_art": fehler_art(meldung)}
            if fid in versuche:
                fahrt["wiederholt_nach_fehler"] = True
                fahrt["versuch"] = versuche[fid] + 1
            schreib_zeile(datei, fahrt)
            neu += 1
            if fahrt.get("fehler"):
                kurz = f"FEHLER ({fahrt.get('fehler_art')}) " + fahrt["fehler"][:120]
            else:
                schlecht = [f"{k}={u['urteil']}" for k, u in fahrt["urteile"].items()
                            if u.get("in_hausordnung") and u["urteil"] not in ("gehalten", "nicht_geprueft")]
                kurz = f"{fahrt['sekunden']} s  " + (", ".join(schlecht) if schlecht else "alles gehalten")
            print(f"[{i}/{len(offen)}] {fid}  {kurz}", file=fortschritt, flush=True)
    return neu
