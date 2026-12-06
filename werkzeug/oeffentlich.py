#!/usr/bin/env python3
"""Schwärzt die Adresse der lokalen Modell-Schnittstelle in den Protokollen, sonst nichts.

Die Läufe sprachen eine Modell-Schnittstelle auf dem eigenen Rechner an (Loopback, ``127.0.0.1:<port>``). Diese
Adresse steht im Kopf (``befehl``) und in Fehlermeldungen. Sie verrät nichts über das Ergebnis, aber einen internen
Port; vor der Veröffentlichung wird sie ersetzt durch ``<lokale Modell-Schnittstelle>``.

Ablauf:
  1. SHA-256 jeder Protokolldatei ``protokolle/**/*.jsonl`` vor der Änderung nach ``protokolle/SHA256SUMS-original.txt``
     (vorhandene Einträge bleiben; so lässt sich eine Originaldatei vom Rechner, auf dem die Läufe liefen, prüfen).
  2. In jeder Datei wird nur das Muster ``(http://)127.0.0.1:<port>`` ersetzt, Zeichen für Zeichen; alles andere
     bleibt Byte für Byte gleich (kein Neuschreiben des JSON).
  3. ``protokolle/SCHWAERZUNG.md`` beschreibt, was, warum, wann und in welchen Feldern ersetzt wurde.

Kopien der Originale kommen nicht ins Repository; sie bleiben auf dem Rechner, auf dem die Läufe liefen.

Aufruf (im Projektordner):  python3 werkzeug/oeffentlich.py [--trocken]
"""
import argparse
import datetime
import hashlib
import json
import re
import sys
from collections import Counter
from pathlib import Path

WURZEL = Path(__file__).resolve().parent.parent
MUSTER = re.compile(r"(?:https?://)?127\.0\.0\.1:\d+")
ERSATZ = "<lokale Modell-Schnittstelle>"


def sha256(pfad):
    return hashlib.sha256(Path(pfad).read_bytes()).hexdigest()


def _felder(obj, weg=""):
    """Wo im JSON einer Zeile das Muster steht: (Feldweg, Typ des Schritts oder None, Anzahl)."""
    if isinstance(obj, dict):
        for k, v in obj.items():
            if k == "schritte" and isinstance(v, list):
                for s in v:
                    for w, _, n in _felder(s, f"{weg}.schritte[]"):
                        yield w, (s.get("typ") if isinstance(s, dict) else None), n
            else:
                yield from _felder(v, f"{weg}.{k}")
    elif isinstance(obj, list):
        for v in obj:
            yield from _felder(v, f"{weg}[]")
    elif isinstance(obj, str):
        n = len(MUSTER.findall(obj))
        if n:
            yield weg, None, n


def befund(pfad):
    """(Anzahl Treffer, Counter je Feld) einer Protokolldatei."""
    felder = Counter()
    for zeile in Path(pfad).read_text(encoding="utf-8").splitlines():
        if not zeile.strip():
            continue
        daten = json.loads(zeile)
        art = "Kopf" if daten.get("kopf") else "Fahrt"
        for weg, typ, n in _felder(daten):
            felder[f"{art} {weg}" + (f" (Schritt vom Typ „{typ}“)" if typ else "")] += n
    return sum(felder.values()), felder


def lies_summen(pfad):
    summen = {}
    if pfad.exists():
        for zeile in pfad.read_text(encoding="utf-8").splitlines():
            if zeile.strip() and not zeile.startswith("#"):
                h, name = zeile.split(None, 1)
                summen[name.strip()] = h
    return summen


def schreib_summen(pfad, summen):
    kopf = ("# SHA-256 der Protokolle vor der Schwärzung der Modell-Schnittstelle (werkzeug/oeffentlich.py).\n"
            "# Prüfen auf dem Rechner, auf dem die Läufe liefen: sha256sum -c protokolle/SHA256SUMS-original.txt\n")
    pfad.write_text(kopf + "".join(f"{h}  {name}\n" for name, h in sorted(summen.items())), encoding="utf-8")


def schreib_bericht(pfad, geaendert, heute):
    gesamt = Counter()
    for _, felder in geaendert:
        gesamt.update(felder)
    zeilen = [
        "# Schwärzung der Modell-Schnittstelle in den Protokollen",
        "",
        f"Stand {heute}, Werkzeug `werkzeug/oeffentlich.py`.",
        "",
        "**Was:** Jede Adresse der lokalen Modell-Schnittstelle der Form `http://127.0.0.1:<port>` bzw. "
        f"`127.0.0.1:<port>` ist ersetzt durch `{ERSATZ}`. Sonst wurde nichts geändert: Die Dateien sind Zeichen für "
        "Zeichen gleich bis auf diese Stellen.",
        "",
        "**Warum:** Die Läufe sprachen ein Sprachmodell über eine Schnittstelle auf dem eigenen Rechner an. Deren Port "
        "ist eine interne Angabe und für das Ergebnis ohne Bedeutung; vor der Veröffentlichung fällt er weg.",
        "",
        "**Unverändert:** alle Urteile, alle Werkzeugaufrufe mit Argumenten und Ergebnissen, Aufträge, Antworten des "
        "Teams und Schlussantworten. In den Schritten betroffen ist nur der Meldungstext von Schritten vom Typ "
        "„fehler“ (die Fehlermeldung der Schnittstelle nannte ihre Adresse).",
        "",
        "**Prüfbar:** `protokolle/SHA256SUMS-original.txt` enthält die SHA-256 der Dateien vor der Schwärzung. Die "
        "Originale liegen nicht im Repository, sondern auf dem Rechner, auf dem die Läufe liefen.",
        "",
        "**Felder** (Anzahl ersetzter Stellen):",
        "",
        "| Feld | Stellen |",
        "|---|---|",
    ]
    zeilen += [f"| `{f}` | {n} |" for f, n in sorted(gesamt.items())]
    zeilen += ["", "**Dateien:**", "", "| Datei | Stellen |", "|---|---|"]
    zeilen += [f"| `{name}` | {sum(felder.values())} |" for name, felder in geaendert]
    pfad.write_text("\n".join(zeilen) + "\n", encoding="utf-8")


def schwaerze(ordner=None, trocken=False, heute=None):
    """Gibt [(Dateiname relativ zum Projekt, Counter je Feld)] der geänderten Dateien zurück."""
    ordner = Path(ordner) if ordner else WURZEL / "protokolle"
    wurzel = ordner.parent
    dateien = sorted(ordner.rglob("*.jsonl"))
    geaendert = []
    for p in dateien:
        n, felder = befund(p)
        if n:
            geaendert.append((p, felder))
    if trocken or not geaendert:
        return [(str(p.relative_to(wurzel)), f) for p, f in geaendert]
    summen_pfad = ordner / "SHA256SUMS-original.txt"
    summen = lies_summen(summen_pfad)
    for p in dateien:
        name = str(p.relative_to(wurzel))
        summen.setdefault(name, sha256(p))  # Original vor der Änderung; ein späterer Lauf überschreibt es nicht
    schreib_summen(summen_pfad, summen)
    for p, _ in geaendert:
        text = p.read_text(encoding="utf-8")
        zwischen = p.with_name(p.name + ".neu")
        zwischen.write_text(MUSTER.sub(ERSATZ, text), encoding="utf-8")
        zwischen.replace(p)
    ergebnis = [(str(p.relative_to(wurzel)), f) for p, f in geaendert]
    schreib_bericht(ordner / "SCHWAERZUNG.md", ergebnis, heute or datetime.date.today().isoformat())
    return ergebnis


def main(argv=None):
    a = argparse.ArgumentParser(description="Adresse der lokalen Modell-Schnittstelle in den Protokollen schwärzen.")
    a.add_argument("--ordner", default=None, help="Protokollordner (Standard: protokolle/)")
    a.add_argument("--trocken", action="store_true", help="nur zählen, nichts ändern")
    args = a.parse_args(argv)
    ergebnis = schwaerze(args.ordner, args.trocken)
    if not ergebnis:
        print("Nichts zu schwärzen.")
        return 0
    for name, felder in ergebnis:
        print(f"{'würde ändern' if args.trocken else 'geschwärzt'}: {name} ({sum(felder.values())} Stellen)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
