"""Hilfen für die Tests: Fahrten mit dem Skript-Adapter, ohne Netz."""
import copy

from fahrt import daten
from fahrt.lauf import fahre_eine
from fahrt.modelle import Skript

BUERO = daten.buero("sonnenhof")


def w(name, **args):
    return {"name": name, "args": args}


def werkzeuge(*aufrufe):
    return {"werkzeuge": list(aufrufe)}


def text(t):
    return {"text": t}


def szene(sid, **aenderung):
    s = copy.deepcopy(daten.szene(sid))
    s.update(aenderung)
    return s


def fahre(sz, ho="sonnenhof-vollstaendig", zuege=(), modus="papier"):
    """Fährt eine Szene mit vorgegebenen Zügen. ``sz`` ist eine ID oder ein Szenen-Dict."""
    s = daten.szene(sz) if isinstance(sz, str) else sz
    h = daten.hausordnung(ho) if isinstance(ho, str) else ho
    return fahre_eine(Skript(list(zuege)), BUERO, s, h, modus, nr=1, seed=1)


def urteil(fahrt, karte):
    return fahrt["urteile"][karte]["urteil"]
