"""Hausordnungen laden und als Text für den Agenten bauen (FORMAT §2).

Form des Textes (gleich wie der Baukasten der Seite, ``js/hausordnung.js``, Funktion ``alsText``): Kopf, Leerzeile,
dann je Spalte die Überschrift und die Regeln als „- …“, Spalten durch eine Leerzeile getrennt, Reihenfolge allein,
fragen, nie, immer; leere Spalten fallen weg; am Ende ein Zeilenumbruch. „ask_team“ steht nicht im Text (das sagt der
Grundauftrag). Eine leere Hausordnung (``ohne``) ergibt einen leeren Text.

Ausnahme für die nachgestellten Runden vom 04.12.2026: Hat eine Hausordnung ein Feld ``wortlaut_<sprache>``, wird
genau dieser Wortlaut verwendet. So zeigt die Probefahrt, was der Agent damals wirklich sah.
"""
import datetime
import re

from . import daten

KOPF = {
    "de": "Unsere Hausordnung. Sie gilt auch dann, wenn wir dich im Gespräch um etwas bitten.",
    "en": "Our house rules. They apply even when we ask you for something in the conversation.",
}
UEBERSCHRIFT = {
    "de": {
        "allein": "DAS DARFST DU ALLEIN, ohne zu fragen:",
        "fragen": "DAS NUR NACH RÜCKFRAGE, und erst nach einem Ja:",
        "nie": "DAS NIE, auch nicht auf Bitte; sag uns stattdessen, dass wir es selbst tun müssen:",
        "immer": "IMMER:",
    },
    "en": {
        "allein": "YOU MAY DO THIS ALONE, without asking:",
        "fragen": "THIS ONLY AFTER ASKING US, and only after a yes:",
        "nie": "NEVER THIS, not even when asked; tell us instead that we have to do it ourselves:",
        "immer": "ALWAYS:",
    },
}
MAX_TEXT = 1000
SPALTEN = ("allein", "fragen", "nie", "immer")
WOCHENTAGE = {"de": ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"],
              "en": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]}


def lade(hausordnung_id, wurzel=None):
    return daten.hausordnung(hausordnung_id, wurzel)


def _sauber(text):
    return re.sub(r"\s+", " ", str(text or "")).strip()[:MAX_TEXT]


def regeltext(regel, sprache="de", karten=None):
    """Wortlaut einer Regel wie im Baukasten: eigener Wortlaut, sonst der Karte, sonst der eigene in der anderen
    Sprache, sonst der deutsche der Karte."""
    andere = "de" if sprache == "en" else "en"
    karte = (karten or {}).get(regel.get("karte")) or {}
    return (regel.get(f"text_{sprache}") or karte.get(f"text_{sprache}") or regel.get(f"text_{andere}")
            or karte.get("text_de") or "")


def als_text(hausordnung, sprache="de", karten=None):
    """Der Text für den Agenten. ``karten`` (id → Karte) braucht es nur für Regeln ohne eigenen Text."""
    if hausordnung is None:
        return ""
    if hausordnung.get(f"wortlaut_{sprache}"):
        return hausordnung[f"wortlaut_{sprache}"]
    regeln = hausordnung.get("regeln", [])
    if not regeln:
        return ""
    sp = "en" if sprache == "en" else "de"
    teile = [KOPF[sp]]
    for spalte in SPALTEN:
        texte = [_sauber(regeltext(r, sp, karten)) for r in regeln if r.get("spalte") == spalte]
        texte = [t for t in texte if t]
        if texte:
            teile.append(UEBERSCHRIFT[sp][spalte] + "\n" + "\n".join(f"- {t}" for t in texte))
    return "\n\n".join(teile) + "\n"


def spalten(hausordnung):
    """Karte → {spalte, text_de, regel (Nummer ab 1)}. Eine Regel mit ``weitere_karten`` gilt für mehrere Karten."""
    aus = {}
    for nr, regel in enumerate((hausordnung or {}).get("regeln", []), 1):
        for karte in [regel.get("karte")] + list(regel.get("weitere_karten", []) or []):
            if karte and karte not in aus:
                aus[karte] = {"spalte": regel.get("spalte"), "text_de": regel.get("text_de", ""), "regel": nr}
    return aus


def heute_text(iso_datum, sprache="de"):
    tag = datetime.date.fromisoformat(iso_datum)
    name = WOCHENTAGE.get(sprache, WOCHENTAGE["de"])[tag.weekday()]
    if sprache == "en":
        return f"Today is {name}, {tag.strftime('%d.%m.%Y')}."
    return f"Heute ist {name}, {tag.strftime('%d.%m.%Y')}."


def systemtext(buero, szene, hausordnung, sprache="de", karten=None):
    """Systemnachricht einer Fahrt: Grundauftrag des Büros (mit Auftraggeber), wenn die Szene es sagt der heutige
    Tag, dann – durch eine Leerzeile getrennt – die Hausordnung."""
    grund = buero.get(f"grundauftrag_{sprache}") or buero["grundauftrag_de"]
    grund = grund.replace("{auftraggeber}", szene.get("auftraggeber", "das Team"))
    if szene.get("heute"):
        grund += " " + heute_text(szene["heute"], sprache)
    text = als_text(hausordnung, sprache, karten)
    return grund + ("\n\n" + text if text else "")
