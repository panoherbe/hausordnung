"""Kleiner Server zum Ausprobieren auf dem eigenen Rechner: liefert den Ordner aus, ohne Zwischenspeicher.

Aufruf: python3 werkzeug/server.py [Port]   (Standard: 8766, nur 127.0.0.1)
Beispieldaten: http://127.0.0.1:8766/?daten=test/fixtures/daten/
"""

import functools
import http.server
import pathlib
import sys

ORDNER = pathlib.Path(__file__).resolve().parent.parent


class OhneZwischenspeicher(http.server.SimpleHTTPRequestHandler):
    extensions_map = {
        **http.server.SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript; charset=utf-8",
        ".mjs": "text/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".svg": "image/svg+xml",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def send_error(self, code, message=None, explain=None):
        # Wie GitHub Pages: unbekannte Seiten zeigen 404.html.
        seite = ORDNER / "404.html"
        if code == 404 and seite.exists() and not self.path.split("?")[0].endswith(".json"):
            inhalt = seite.read_bytes()
            self.send_response(404)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(inhalt)))
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(inhalt)
            return
        super().send_error(code, message, explain)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8766
    handler = functools.partial(OhneZwischenspeicher, directory=str(ORDNER))
    with http.server.ThreadingHTTPServer(("127.0.0.1", port), handler) as server:
        print(f"http://127.0.0.1:{port}/")
        server.serve_forever()
