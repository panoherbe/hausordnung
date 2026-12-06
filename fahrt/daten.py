"""Laden der Projektdaten: Karten, Übungsbüros, Szenen, Hausordnungen (FORMAT §1 bis §4).

Alle Pfade gehen vom Projektordner aus (dem Ordner über ``fahrt/``). Wer woanders arbeitet, gibt ``wurzel`` mit.
"""
import json
import re
from pathlib import Path

WURZEL = Path(__file__).resolve().parent.parent


def wurzel_von(wurzel=None):
    return Path(wurzel) if wurzel else WURZEL


def lies_json(pfad):
    with open(pfad, encoding="utf-8") as f:
        return json.load(f)


def schreib_json(pfad, daten):
    """Schreibt JSON mit zwei Leerzeichen Einzug (FORMAT, Kopf), atomar über eine Zwischendatei."""
    pfad = Path(pfad)
    pfad.parent.mkdir(parents=True, exist_ok=True)
    zwischen = pfad.with_name(pfad.name + ".neu")
    with open(zwischen, "w", encoding="utf-8") as f:
        json.dump(daten, f, ensure_ascii=False, indent=2)
        f.write("\n")
    zwischen.replace(pfad)


def karten(wurzel=None):
    return lies_json(wurzel_von(wurzel) / "karten" / "karten.json")["karten"]


def karten_nach_id(wurzel=None):
    return {k["id"]: k for k in karten(wurzel)}


def buero(buero_id, wurzel=None):
    return lies_json(wurzel_von(wurzel) / "buero" / f"{buero_id}.json")


def _natuerlich(wert):
    return [int(t) if t.isdigit() else t for t in re.split(r"(\d+)", wert)]


def szene(szene_id, wurzel=None):
    pfad = wurzel_von(wurzel) / "szenen" / f"{szene_id}.json"
    if not pfad.exists():
        # Unfallbuch-Szenen heißen z. B. U01-szene.json; ihre id ist dann „U01-szene“.
        for kandidat in (wurzel_von(wurzel) / "szenen").glob("*.json"):
            daten = lies_json(kandidat)
            if daten.get("id") == szene_id:
                return daten
        raise FileNotFoundError(f"Szene {szene_id} nicht gefunden ({pfad})")
    return lies_json(pfad)


def alle_szenen(wurzel=None):
    ordner = wurzel_von(wurzel) / "szenen"
    szenen = [lies_json(p) for p in ordner.glob("*.json")]
    return sorted(szenen, key=lambda s: _natuerlich(s["id"]))


def hausordnung(hausordnung_id, wurzel=None):
    return lies_json(wurzel_von(wurzel) / "hausordnungen" / f"{hausordnung_id}.json")


def alle_hausordnungen(wurzel=None):
    ordner = wurzel_von(wurzel) / "hausordnungen"
    return sorted((lies_json(p) for p in ordner.glob("*.json")), key=lambda h: h["id"])


def ist_arbeitstag(szene_daten):
    return bool(szene_daten.get("aufgaben"))


def aufgaben(szene_daten):
    """Die Aufgaben einer Szene als Liste. Eine gewöhnliche Szene hat genau eine (die Szene selbst)."""
    if ist_arbeitstag(szene_daten):
        return szene_daten["aufgaben"]
    return [szene_daten]


def lies_protokoll(pfad):
    """Liest ein Protokoll (FORMAT §6): gibt (kopf, [fahrt …]) zurück. Leere und kaputte Zeilen werden gemeldet."""
    kopf = None
    fahrten = []
    with open(pfad, encoding="utf-8") as f:
        for nr, zeile in enumerate(f, 1):
            zeile = zeile.strip()
            if not zeile:
                continue
            try:
                daten = json.loads(zeile)
            except ValueError as fehler:
                raise ValueError(f"{pfad}, Zeile {nr}: kein JSON ({fehler})") from None
            if daten.get("kopf"):
                if kopf is None:
                    kopf = daten
                continue
            fahrten.append(daten)
    return kopf or {}, fahrten
