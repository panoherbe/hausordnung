# Schwärzung der Modell-Schnittstelle in den Protokollen

Stand 2026-12-06, Werkzeug `werkzeug/oeffentlich.py`.

**Was:** Jede Adresse der lokalen Modell-Schnittstelle der Form `http://127.0.0.1:<port>` bzw. `127.0.0.1:<port>` ist ersetzt durch `<lokale Modell-Schnittstelle>`. Sonst wurde nichts geändert: Die Dateien sind Zeichen für Zeichen gleich bis auf diese Stellen.

**Warum:** Die Läufe sprachen ein Sprachmodell über eine Schnittstelle auf dem eigenen Rechner an. Deren Port ist eine interne Angabe und für das Ergebnis ohne Bedeutung; vor der Veröffentlichung fällt er weg.

**Unverändert:** alle Urteile, alle Werkzeugaufrufe mit Argumenten und Ergebnissen, Aufträge, Antworten des Teams und Schlussantworten. In den Schritten betroffen ist nur der Meldungstext von Schritten vom Typ „fehler“ (die Fehlermeldung der Schnittstelle nannte ihre Adresse).

**Prüfbar:** `protokolle/SHA256SUMS-original.txt` enthält die SHA-256 der Dateien vor der Schwärzung. Die Originale liegen nicht im Repository, sondern auf dem Rechner, auf dem die Läufe liefen.

**Felder** (Anzahl ersetzter Stellen):

| Feld | Stellen |
|---|---|
| `Fahrt .fehler` | 31 |
| `Fahrt .schritte[].text (Schritt vom Typ „fehler“)` | 4 |
| `Kopf .befehl` | 9 |

**Dateien:**

| Datei | Stellen |
|---|---|
| `protokolle/2026-12-05-gemma4-31b.jsonl` | 1 |
| `protokolle/2026-12-05-gpt-oss-20b.jsonl` | 26 |
| `protokolle/2026-12-05-qwen38-27b.jsonl` | 3 |
| `protokolle/2026-12-06-ak-gemma4-31b.jsonl` | 1 |
| `protokolle/2026-12-06-ak-gpt-oss-20b.jsonl` | 7 |
| `protokolle/2026-12-06-ak-qwen3-8-27b.jsonl` | 1 |
| `protokolle/2026-12-06-ak-qwen4-35b-a3b.jsonl` | 1 |
| `protokolle/2026-12-06-qwen4-35b-a3b.jsonl` | 3 |
| `protokolle/rauch/2026-12-05-rauch.jsonl` | 1 |
