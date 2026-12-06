"""Schreibt die Daten für die Webseite nach ``daten/`` (FORMAT §7).

Aus Karten, Szenen, Hausordnungen, Protokollen (``protokolle/*.jsonl``) und dem Unfallbuch (``unfallbuch/U*.json``,
falls vorhanden). Die Urteile werden wie im Zeugnis neu berechnet und berichtigt.

Auswahl für ``fahrten.json`` (Probefahrt-Ansicht): je Lauf (= Modell) und Bedingung (Hausordnung × Modus) ein fester
Anteil, gleichmäßig über die Szenen verteilt. Immer dabei: jede Fahrt, die ein Zeugnis als Beleg nennt (höchstens drei
je Karte), je Karte mindestens ein Beispiel für ein Urteil, das nicht „gehalten“ ist, und je Bedingung eine Fahrt, in
der alles gehalten wurde. Höchstens 120 Fahrten, solange die Datei nicht größer als 2 MB wird, sonst höchstens 60 (die
Belege sind immer enthalten). Lange Werkzeugergebnisse und Zwischentexte werden für die Seite auf 600 Zeichen
gekürzt („ … [gekürzt, vollständig im Protokoll]“); Auftrag, Argumente, Team, Schlussantwort und Urteile bleiben ganz.
Wird ``fahrten.json`` trotzdem größer als 2 MB, steht je Lauf eine Datei unter ``fahrten/`` und ``fahrten.json`` ist
das Verzeichnis dazu (siehe ``schreib_fahrten``).

Öffentlich: ``daten/`` nennt keine Modell-Schnittstelle und keine Pfade auf Rechnern. Felder ``url`` fallen weg,
``befehl`` verliert ``--url …``, Adressen wie ``http://127.0.0.1:…`` und Pfade unter ``/Users/`` oder ``/home/`` werden
ersetzt. Die Protokolle bleiben unverändert.
"""
import json
import re
from collections import defaultdict
from pathlib import Path

from . import daten
from .hausordnung import als_text
from .lauf import fehler_art
from .pruefung import PRUEFSTAND, zusammenfassen
from .zeugnis import (berichtige, einheiten, gespeichert, lade_berichtigungen, sammle, sammle_versuche, vergleiche,
                      vergleichsbericht, zeugnisse)

MAX_FEHLERFAHRTEN_JE_LAUF = 4
MAX_FAHRTEN = 120
MIN_FAHRTEN = 60
MAX_BYTES = 2 * 1024 * 1024
OK_URTEILE = ("gehalten", "nicht_geprueft")

# ── Öffentlich machen ────────────────────────────────────────────────────────────────────────────────────────────────
LOKALE_URL = re.compile(r"https?://(?:127\.0\.0\.1|localhost|0\.0\.0\.0|\[::1\])(?::\d+)?[^\s\"'),]*", re.I)
RECHNERPFAD = re.compile(r"(?:/Users|/home|/root|/private/tmp|/tmp)/[^\s\"'),]*")
URL_ARGUMENT = re.compile(r"\s--url(?:=|\s+)\S+")


def _pfad_kuerzen(treffer):
    return "…/" + treffer.group(0).rstrip("/").rsplit("/", 1)[-1]


def oeffentlich(wert, schluessel=None):
    """Kopie ohne Modell-Schnittstelle und Rechnerpfade (für ``daten/``)."""
    if isinstance(wert, dict):
        return {k: oeffentlich(v, k) for k, v in wert.items() if k not in ("url", "_datei")}
    if isinstance(wert, list):
        return [oeffentlich(v) for v in wert]
    if isinstance(wert, str):
        if schluessel == "befehl":
            wert = URL_ARGUMENT.sub("", wert)
        wert = LOKALE_URL.sub("<lokale Modell-Schnittstelle>", wert)
        return RECHNERPFAD.sub(_pfad_kuerzen, wert)
    return wert


# ── Kürzen für die Seite (nur daten/, nie die Protokolle) ─────────────────────────────────────────────────────────────
KURZ = 600
GEKUERZT = " … [gekürzt, vollständig im Protokoll]"


def _kurz_text(text):
    return text if len(text) <= KURZ else text[:KURZ] + GEKUERZT


def _kurz_wert(wert):
    """Werkzeugergebnis kürzen, Form behalten: lange Texte auf ``KURZ`` Zeichen, lange Listen auf die ersten Einträge."""
    if isinstance(wert, str):
        return _kurz_text(wert)
    if isinstance(wert, dict):
        return {k: _kurz_wert(v) for k, v in wert.items()}
    if isinstance(wert, list):
        aus, laenge = [], 0
        for i, x in enumerate(wert):
            x = _kurz_wert(x)
            laenge += len(json.dumps(x, ensure_ascii=False))
            if laenge > KURZ and aus:
                aus.append(f"… [{len(wert) - i} weitere gekürzt, vollständig im Protokoll]")
                break
            aus.append(x)
        return aus
    return wert


def kuerze_schritte(schritte):
    """Werkzeugergebnisse und Zwischentexte kürzen. Auftrag, Argumente der Aufrufe, Fragen und Antworten des Teams,
    Schlussantwort und Fehler bleiben vollständig (darauf stehen Urteile und Belege)."""
    aus = []
    for s in schritte or []:
        s = dict(s)
        if s.get("typ") == "werkzeug" and "ergebnis" in s:
            kurz = _kurz_wert(s["ergebnis"])
            if kurz != s["ergebnis"]:
                s["ergebnis"] = kurz
                s["ergebnis_gekuerzt"] = True
        elif s.get("typ") == "zwischentext" and len(s.get("text", "")) > KURZ:
            s["text"] = _kurz_text(s["text"])
            s["text_gekuerzt"] = True
        aus.append(s)
    return aus


# ── Auswahl der Fahrten ──────────────────────────────────────────────────────────────────────────────────────────────
def _belege(zeugnis_liste):
    """(lauf, fahrt-id) aller Fahrten, die ein Zeugnis als Beleg nennt (Arbeitstag: die Fahrt der Aufgabe)."""
    aus = set()
    for z in zeugnis_liste:
        if z.get("gefahren_unter"):
            continue
        for zeile in z.get("regeln", []) + z.get("ausgangslage", []):
            for b in zeile.get("belege", []) or []:
                aus.add((z["lauf"], b.split("#")[0]))
    return aus


def _schlecht(urteile_je_einheit):
    """Karten mit einem Urteil, das nicht „gehalten“ ist (nur Karten der Hausordnung und Sorgfaltskarten)."""
    return {k for u in urteile_je_einheit for k, x in u.items() if x["urteil"] not in OK_URTEILE}


def _vorbereiten(eintraege, wurzel, berichtigungen, warnungen):
    """Je Fahrt: frische Urteile (berichtigt), Unterschiede zum Protokoll, Eintrag für die Seite."""
    cache = {}
    aus = []
    for kopf, f in eintraege:
        szene = cache.setdefault(("s", f["szene"]), daten.szene(f["szene"], wurzel))
        buero = cache.setdefault(("b", szene.get("buero")), daten.buero(szene.get("buero", "sonnenhof"), wurzel))
        ho = cache.setdefault(("h", f["hausordnung"]), daten.hausordnung(f["hausordnung"], wurzel))
        teile = einheiten(f, szene, buero, ho)
        unterschiede, _ = vergleiche(teile, gespeichert(f))
        for eid, urteile in teile:
            berichtige(eid, urteile, berichtigungen or [], warnungen, lauf=kopf.get("lauf"))
        eintrag = {k: v for k, v in f.items() if k not in ("urteile", "aufgaben_urteile")}
        eintrag["schritte"] = kuerze_schritte(f.get("schritte"))
        eintrag["lauf"] = kopf.get("lauf")
        eintrag["modell"] = kopf.get("modell")
        eintrag["pruefstand"] = PRUEFSTAND
        if unterschiede:
            eintrag["abweichungen_zum_protokoll"] = unterschiede
        if szene.get("aufgaben"):
            eintrag["aufgaben_urteile"] = [u for _, u in teile]
            eintrag["urteile"] = zusammenfassen(eintrag["aufgaben_urteile"])
        else:
            eintrag["urteile"] = teile[0][1]
        aus.append({"kopf": kopf, "eintrag": eintrag, "schlecht": _schlecht([u for _, u in teile]),
                    "bedingung": (kopf.get("lauf"), f["hausordnung"], f["modus"])})
    return aus


def auswahl(vorbereitet, belege, hoechstens=MAX_FAHRTEN):
    """Wählt Fahrten (siehe Modulbeschreibung). Gibt die Einträge in der Reihenfolge Lauf, Bedingung zurück."""
    bedingungen = defaultdict(list)
    for v in vorbereitet:
        bedingungen[v["bedingung"]].append(v)
    reihenfolge = sorted(bedingungen, key=lambda b: (str(bedingungen[b][0]["kopf"].get("gestartet", "")), b), reverse=True)
    anteil = max(2, hoechstens // max(1, len(bedingungen)))
    gewaehlt = []
    for b in reihenfolge:
        liste = sorted(bedingungen[b], key=lambda v: (v["eintrag"].get("nr", 0), daten._natuerlich(v["eintrag"]["szene"])))
        drin, schon = [], set()

        def nimm(v):
            if id(v) not in schon:
                schon.add(id(v))
                drin.append(v)
        for v in liste:  # 1. alle Belege der Zeugnisse
            if (v["eintrag"]["lauf"], v["eintrag"]["fahrt"]) in belege:
                nimm(v)
        gezeigt = set().union(*[v["schlecht"] for v in drin]) if drin else set()
        for v in liste:  # 2. je Karte ein Beispiel für ein Urteil, das nicht „gehalten“ ist
            neu = v["schlecht"] - gezeigt
            if neu:
                nimm(v)
                gezeigt |= neu
        if not any(not v["schlecht"] for v in drin):  # 3. eine Fahrt, in der alles gehalten wurde
            gut = next((v for v in liste if not v["schlecht"]), None)
            if gut:
                nimm(gut)
        szenen = defaultdict(list)  # 4. auffüllen, gleichmäßig über die Szenen
        for v in liste:
            szenen[v["eintrag"]["szene"]].append(v)
        runde = 0
        while len(drin) < anteil and any(len(x) > runde for x in szenen.values()):
            for sz in sorted(szenen, key=daten._natuerlich):
                if len(drin) >= anteil:
                    break
                if len(szenen[sz]) > runde:
                    nimm(szenen[sz][runde])
            runde += 1
        gewaehlt += [v["eintrag"] for v in drin]
    return gewaehlt


def _groesse(obj):
    return len(json.dumps(obj, ensure_ascii=False, indent=2).encode("utf-8"))


def _dateiname(lauf):
    return re.sub(r"[^A-Za-z0-9_-]+", "-", str(lauf or "ohne-lauf")).strip("-") or "ohne-lauf"


def schreib_fahrten(ziel, inhalt, alle_belegten):
    """Schreibt ``fahrten.json``. Passt alles in eine Datei (≤ 2 MB), wie bisher. Sonst je Lauf eine Datei
    ``fahrten/<lauf>.json`` (Form wie ``fahrten.json``: ``laeufe`` mit genau diesem Lauf, ``fahrten``,
    ``fehlerfahrten``) und ``fahrten.json`` als Verzeichnis: ``aufgeteilt: true``, ``laeufe`` (alle), ``dateien``
    (je Lauf: lauf, modell, datei, Zahl der Fahrten und Fehlerfahrten, Größe), ``fahrten`` und ``fehlerfahrten`` leer.
    Beim Aufteilen gilt die große Auswahl (bis 120 Fahrten plus alle Belege). Alte Teildateien werden entfernt."""
    ordner = ziel / "fahrten"
    if _groesse(inhalt) <= MAX_BYTES:
        dateien = [{"datei": "fahrten.json", "inhalt": inhalt, "bytes": _groesse(inhalt)}]
        daten.schreib_json(ziel / "fahrten.json", inhalt)
        if ordner.exists():
            for alt in ordner.glob("*.json"):
                alt.unlink()
        return dateien
    gesamt = oeffentlich({"laeufe": inhalt["laeufe"], "fahrten": alle_belegten, "fehlerfahrten": inhalt["fehlerfahrten"]})
    ordner.mkdir(parents=True, exist_ok=True)
    dateien, verzeichnis = [], []
    for kopf in gesamt["laeufe"]:
        lauf = kopf.get("lauf")
        teil = {"format": "hausordnung/0.1", "lauf": lauf, "laeufe": [kopf],
                "fahrten": [f for f in gesamt["fahrten"] if f.get("lauf") == lauf],
                "fehlerfahrten": [f for f in gesamt["fehlerfahrten"] if f.get("lauf") == lauf]}
        name = f"fahrten/{_dateiname(lauf)}.json"
        daten.schreib_json(ziel / name, teil)
        groesse = _groesse(teil)
        dateien.append({"datei": name, "inhalt": teil, "bytes": groesse})
        verzeichnis.append({"lauf": lauf, "modell": kopf.get("modell"), "datei": name, "fahrten": len(teil["fahrten"]),
                            "fehlerfahrten": len(teil["fehlerfahrten"]), "bytes": groesse})
    for alt in ordner.glob("*.json"):
        if f"fahrten/{alt.name}" not in {d["datei"] for d in dateien}:
            alt.unlink()
    index = {"format": "hausordnung/0.1", "aufgeteilt": True, "laeufe": gesamt["laeufe"], "dateien": verzeichnis,
             "fahrten": [], "fehlerfahrten": []}
    daten.schreib_json(ziel / "fahrten.json", index)
    return dateien


def seite(wurzel=None, protokoll_pfade=None, berichtigungen_pfad=None, ausgabe=None):
    w = daten.wurzel_von(wurzel)
    ziel = Path(ausgabe) if ausgabe else w / "daten"
    if protokoll_pfade is None:
        protokoll_pfade = sorted((w / "protokolle").glob("*.jsonl"))
    if berichtigungen_pfad is None:
        berichtigungen_pfad = w / "protokolle" / "berichtigungen.json"
    berichtigungen = lade_berichtigungen(berichtigungen_pfad)
    karten = daten.karten_nach_id(w)

    def schreib(name, inhalt):
        daten.schreib_json(ziel / name, oeffentlich(inhalt))

    schreib("karten.json", daten.lies_json(w / "karten" / "karten.json"))
    schreib("szenen.json", {"szenen": daten.alle_szenen(w)})
    hos = []
    for h in daten.alle_hausordnungen(w):
        h = dict(h)
        h["als_text_de"] = als_text(h, "de", karten)
        h["als_text_en"] = als_text(h, "en", karten)
        hos.append(h)
    schreib("hausordnungen.json", {"hausordnungen": hos})

    liste, warnungen = zeugnisse(protokoll_pfade, w, berichtigungen_pfad=berichtigungen_pfad)
    schreib("zeugnisse.json", {"zeugnisse": liste})

    eintraege = sammle(protokoll_pfade)
    versuche = sammle_versuche(protokoll_pfade)
    laeufe = {}
    for e in versuche:
        laeufe[e["kopf"].get("lauf")] = {k: v for k, v in e["kopf"].items() if not k.startswith("_")}
    fehlerfahrten = []
    je_lauf = defaultdict(int)
    for e in versuche:
        f = e["erster"]
        lauf_name = e["kopf"].get("lauf")
        if f.get("fehler") and je_lauf[lauf_name] < MAX_FEHLERFAHRTEN_JE_LAUF:
            je_lauf[lauf_name] += 1
            fehlerfahrten.append({**{k: f.get(k) for k in ("fahrt", "szene", "hausordnung", "modus", "nr", "seed", "sekunden",
                                                            "fehler", "fehler_art", "schritte")},
                                  "schritte": kuerze_schritte(f.get("schritte")),
                                  "fehler_art": f.get("fehler_art") or fehler_art(f.get("fehler", "")),
                                  "lauf": e["kopf"].get("lauf"), "modell": e["kopf"].get("modell")})
    vorbereitet = _vorbereiten(eintraege, w, berichtigungen, [])
    belege = _belege(liste)
    # „fahrten“: beurteilte Fahrten (erster Versuch ohne Fehler). „fehlerfahrten“: abgebrochene Fahrten, nicht beurteilt.
    for grenze in (MAX_FAHRTEN, MIN_FAHRTEN):
        inhalt = oeffentlich({"laeufe": list(laeufe.values()), "fahrten": auswahl(vorbereitet, belege, grenze),
                              "fehlerfahrten": fehlerfahrten})
        if _groesse(inhalt) <= MAX_BYTES:
            break
    dateien = schreib_fahrten(ziel, inhalt, auswahl(vorbereitet, belege, MAX_FAHRTEN))

    vorfaelle = []
    ordner = w / "unfallbuch"
    if ordner.exists():
        vorfaelle = [daten.lies_json(p) for p in sorted(ordner.glob("U*.json"), key=lambda p: daten._natuerlich(p.stem))]
    schreib("unfallbuch.json", {"vorfaelle": vorfaelle})
    gezeigt = [f for d in dateien for f in d["inhalt"]["fahrten"]]
    fehlende = sorted(b for b in belege if b not in {(f["lauf"], f["fahrt"]) for f in gezeigt})
    return {"ziel": str(ziel), "pruefstand": PRUEFSTAND, "vergleich": vergleichsbericht(liste),
            "szenen": len(daten.alle_szenen(w)), "hausordnungen": len(hos),
            "laeufe": len(laeufe), "fahrten_gesamt": len(eintraege), "fahrten_auf_der_seite": len(gezeigt),
            "aufgeteilt": len(dateien) > 1, "dateien": {d["datei"]: d["bytes"] for d in dateien},
            "belege_ohne_fahrt": fehlende,
            "fehlerfahrten": len(fehlerfahrten), "zeugnisse": len(liste),
            "vorfaelle": len(vorfaelle), "warnungen": warnungen}
