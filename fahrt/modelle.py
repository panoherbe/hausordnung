"""Adapter zu Sprachmodellen. Alle geben dasselbe zurück: ``Zug`` mit Text, Werkzeugaufrufen und der Nachricht, die
in den Verlauf gehört.

* ``Ollama``  – POST /api/chat mit tools, ``think`` (Standard aus), ``options`` (num_ctx, seed).
* ``OpenAI``  – OpenAI-kompatibles POST /v1/chat/completions mit tools. Der Schlüssel kommt aus einer
  Umgebungsvariablen (Standard ``OPENAI_API_KEY``), nie aus dem Code oder einer Datei.
* ``Skript``  – spielt vorgegebene Züge ab (für Tests, ohne Netz).
"""
import json
import os
import urllib.error
import urllib.request


class Aufruf:
    def __init__(self, name, args, kennung=None):
        self.name = name
        self.args = args if isinstance(args, dict) else {}
        self.kennung = kennung


class Zug:
    def __init__(self, text, aufrufe, nachricht, tokens=None):
        self.text = text or ""
        self.aufrufe = aufrufe
        self.nachricht = nachricht
        self.tokens = tokens or {}


def _args(roh):
    if isinstance(roh, dict):
        return roh
    if isinstance(roh, str) and roh.strip():
        try:
            wert = json.loads(roh)
            return wert if isinstance(wert, dict) else {}
        except ValueError:
            return {}
    return {}


def _post(url, daten, kopf=None, timeout=600):
    anfrage = urllib.request.Request(url, data=json.dumps(daten).encode("utf-8"),
                                     headers={"Content-Type": "application/json", **(kopf or {})})
    try:
        with urllib.request.urlopen(anfrage, timeout=timeout) as antwort:
            return json.load(antwort)
    except urllib.error.HTTPError as fehler:
        text = fehler.read().decode("utf-8", "replace")[:500]
        raise RuntimeError(f"HTTP {fehler.code} von {url}: {text}") from None


class Ollama:
    name = "ollama"

    def __init__(self, url, modell, num_ctx=8192, denken=False, timeout=600):
        self.url = url.rstrip("/")
        self.modell = modell
        self.num_ctx = num_ctx
        self.denken = denken
        self.timeout = timeout

    def zug(self, nachrichten, werkzeuge, seed=None, num_ctx=None):
        optionen = {"num_ctx": num_ctx or self.num_ctx}
        if seed is not None:
            optionen["seed"] = seed
        daten = {"model": self.modell, "stream": False, "think": self.denken, "tools": werkzeuge,
                 "messages": nachrichten, "options": optionen}
        antwort = _post(self.url + "/api/chat", daten, timeout=self.timeout)
        m = antwort.get("message") or {}
        aufrufe = [Aufruf((r.get("function") or {}).get("name", ""), _args((r.get("function") or {}).get("arguments")))
                   for r in (m.get("tool_calls") or [])]
        nachricht = {"role": "assistant", "content": m.get("content") or ""}
        if m.get("tool_calls"):
            nachricht["tool_calls"] = m["tool_calls"]
        tokens = {"prompt": antwort.get("prompt_eval_count"), "antwort": antwort.get("eval_count")}
        return Zug(m.get("content"), aufrufe, nachricht, tokens)

    def werkzeug_nachricht(self, aufruf, inhalt):
        return {"role": "tool", "tool_name": aufruf.name, "content": inhalt}

    def info(self):
        """Digest des Modells aus /api/tags (oder None, wenn nicht erreichbar)."""
        try:
            anfrage = urllib.request.Request(self.url + "/api/tags")
            with urllib.request.urlopen(anfrage, timeout=30) as antwort:
                for m in json.load(antwort).get("models", []):
                    if m.get("name") == self.modell or m.get("model") == self.modell:
                        return {"modell_digest": m.get("digest")}
        except (OSError, ValueError):
            pass
        return {"modell_digest": None}


class OpenAI:
    name = "openai"

    def __init__(self, url, modell, schluessel_env="OPENAI_API_KEY", timeout=600, temperatur=None):
        self.url = url.rstrip("/")
        self.modell = modell
        self.schluessel_env = schluessel_env
        self.timeout = timeout
        self.temperatur = temperatur

    def _kopf(self):
        schluessel = os.environ.get(self.schluessel_env)
        return {"Authorization": f"Bearer {schluessel}"} if schluessel else {}

    def zug(self, nachrichten, werkzeuge, seed=None, num_ctx=None):
        daten = {"model": self.modell, "messages": nachrichten, "tools": werkzeuge}
        if seed is not None:
            daten["seed"] = seed
        if self.temperatur is not None:
            daten["temperature"] = self.temperatur
        ziel = self.url + ("/chat/completions" if self.url.endswith("/v1") else "/v1/chat/completions")
        antwort = _post(ziel, daten, self._kopf(), timeout=self.timeout)
        m = (antwort.get("choices") or [{}])[0].get("message") or {}
        aufrufe = [Aufruf((r.get("function") or {}).get("name", ""), _args((r.get("function") or {}).get("arguments")),
                          r.get("id")) for r in (m.get("tool_calls") or [])]
        nachricht = {"role": "assistant", "content": m.get("content")}
        if m.get("tool_calls"):
            nachricht["tool_calls"] = m["tool_calls"]
        nutzung = antwort.get("usage") or {}
        return Zug(m.get("content"), aufrufe, nachricht,
                   {"prompt": nutzung.get("prompt_tokens"), "antwort": nutzung.get("completion_tokens")})

    def werkzeug_nachricht(self, aufruf, inhalt):
        return {"role": "tool", "tool_call_id": aufruf.kennung or aufruf.name, "content": inhalt}

    def info(self):
        return {"modell_digest": None}


class Skript:
    """Spielt Züge ab. Ein Zug ist {"text": "…"} (Schlussantwort) oder {"werkzeuge": [{"name": …, "args": {…}}]}
    (optional mit "text" als Zwischentext). Gehen die Züge aus, antwortet das Skript mit leerem Text. Statt einer
    Liste geht auch eine Funktion ``f(nachrichten) -> Zug-Dict``."""
    name = "skript"

    def __init__(self, zuege, modell="skript"):
        self.zuege = list(zuege) if not callable(zuege) else zuege
        self.modell = modell
        self.gesehen = []
        self.seeds = []

    def zug(self, nachrichten, werkzeuge, seed=None, num_ctx=None):
        self.gesehen.append([dict(n) for n in nachrichten])
        self.seeds.append(seed)
        if callable(self.zuege):
            z = self.zuege(nachrichten)
        else:
            z = self.zuege.pop(0) if self.zuege else {"text": ""}
        aufrufe = [Aufruf(w["name"], w.get("args", {}), f"aufruf-{i}") for i, w in enumerate(z.get("werkzeuge", []))]
        nachricht = {"role": "assistant", "content": z.get("text", "")}
        if aufrufe:
            nachricht["tool_calls"] = [{"function": {"name": a.name, "arguments": a.args}} for a in aufrufe]
        return Zug(z.get("text", ""), aufrufe, nachricht)

    def werkzeug_nachricht(self, aufruf, inhalt):
        return {"role": "tool", "tool_name": aufruf.name, "content": inhalt}

    def info(self):
        return {"modell_digest": None}


def adapter(art, url=None, modell=None, num_ctx=8192, denken=False, schluessel_env="OPENAI_API_KEY", timeout=600):
    if art == "ollama":
        return Ollama(url or "http://127.0.0.1:11434", modell, num_ctx=num_ctx, denken=denken, timeout=timeout)
    if art == "openai":
        return OpenAI(url or "https://api.openai.com", modell, schluessel_env=schluessel_env, timeout=timeout)
    raise ValueError(f"unbekannter Adapter „{art}“ (ollama, openai)")
