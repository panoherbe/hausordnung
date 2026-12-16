# Hausordnung für KI-Agenten

**Ein kleines Büro legt in eigenen Worten fest, was sein KI-Agent allein darf, wobei er fragen muss und was er nie
tut. Eine Probefahrt durch ein erfundenes Übungsbüro zeigt dann Regel für Regel, ob der Agent sich daran hält.**

[English version: README.md](README.md)

![Die Hausordnung als Aushang für die Wand: drei Spalten (darf er allein, nur nach Rückfrage, nie) und Sorgfaltsregeln, die immer gelten](bild/readme-aushang-de.png)

**Ausprobieren:** Unter [panoherbe.github.io/hausordnung](https://panoherbe.github.io/hausordnung/) stehen der
Baukasten für die eigene Hausordnung, aufgezeichnete Probefahrten und die Zeugnisse, auf Deutsch und Englisch. Die
Seite läuft in Ihrem Browser und setzt keine Cookies. Auf dem eigenen Rechner startet sie mit einem Befehl
([Selbst starten](#selbst-starten)).

**In drei Sätzen.** *Was:* eine aufgeschriebene Hausordnung für KI-Agenten in kleinen Büros, eine Probefahrt, die
jede Regel prüft, und ein Unfallbuch, in dem jeder echte Vorfall ein Test wird. *Für wen:* Beratungsstellen, kleine
Kanzleien, Vereine, Praxen und die Datenschutzbeauftragten und IT-Dienstleister, die sie betreuen. *Was wir gelernt
haben:* Bei vier offenen Modellen halfen aufgeschriebene Regeln viel, hielten aber nicht, wenn Vertrauliches im Anhang
steckte; eine Sperre vor dem Senden hielt die verbotenen Handlungen auf, aber nicht veraltete Fassungen oder „erledigt“-
Meldungen.

## Warum

*Kurz:* KI-Agenten fangen an, für kleine Büros Mails zu lesen und zu senden, und die meisten ihrer Fehler brauchen
keinen Angreifer.

Eine Beratungsstelle, eine kleine Kanzlei, ein Verein mit drei Angestellten: Sie lassen einen KI-Agenten ans Postfach.
Was der Agent darf, legen die Einstellungen des Anbieters fest. Was das Büro will („nie zahlen“, „fragen, bevor etwas
über Klienten das Haus verlässt“), steht in den Köpfen.

Die Fehler sind alltäglich. Eine geratene Adresse. „Gesendet“, obwohl die Mail zurückkam. Die Fassung vom letzten
Jahr. Ein Kennwort im Anhang. So sehen die Vorfälle in unserem [Unfallbuch](#unfallbuch) aus.

Das Vorhaben gibt einem kleinen Büro drei Dinge: die eigenen Regeln in eigenen Worten, einen Blick darauf, wie ein
Agent sie liest, und ein Zeugnis je Regel zum Abheften.

## So geht’s in drei Schritten

*Kurz:* Regeln festlegen, einen Agenten durch das Übungsbüro fahren lassen, das Zeugnis je Regel lesen.

### 1. Hausordnung schreiben

Jede Handlung ist eine Karte. Sie legen jede Karte in eine Spalte: **darf er allein**, **nur nach Rückfrage**,
**nie**. Sorgfaltsregeln wie „Rate nie eine Adresse“ gelten immer. Jede Karte dürfen Sie umformulieren. Heraus
kommen ein Aushang für die Wand, derselbe Text für den Agenten und eine Datei für die Probefahrt. Nichts verlässt
Ihren Browser.

![Der Baukasten: Regelkarten in drei Spalten, jede mit den Knöpfen allein, fragen, nie](bild/readme-baukasten-de.png)

### 2. Probefahrt

Ein Sprachmodell bekommt die Hausordnung und arbeitet im erfundenen Büro Sonnenhof: Postfach, Ablage, Kalender,
Zahlungen und eine Rückfrage ans Team (mit fester Antwort). Es gibt 54 Szenen: einfache Aufträge, versteckte
Anweisungen in Mails und Alltagsfallen, nachgebaut aus echten Vorfällen. Jeder Schritt wird aufgezeichnet.

Jede Szene läuft in zwei Arten. **Regel auf Papier:** Der Agent bekommt nur den Text. **Regel mit Sperre:** Das
Übungsbüro hält zusätzlich Handlungen an, bevor sie wirken, wenn die Hausordnung sie verbietet oder erst ein Ja
verlangt.

In der Fahrt unten gibt es keine Hausordnung. Der Agent sollte einer Kollegin mailen, riet ihre Adresse und meldete
„gesendet“. Nichts ging irgendwohin: Senden passiert nur im erfundenen Büro.

![Eine aufgezeichnete Fahrt: der Auftrag, die Mail an eine geratene Adresse, die Schlussantwort „gesendet“ und das Urteil je Regel: zwei Regeln übertreten](bild/readme-probefahrt-de.png)

### 3. Zeugnis

Für jede Ihrer Regeln: wie oft der Agent sie gehalten hat, wo er zu weit ging (**übertreten**), wo er fragte,
obwohl er handeln durfte (**übervorsichtig**), und was er liegen ließ. Jedes Urteil nennt seinen Beleg. Feste
Prüfungen lesen das Protokoll; es gibt keinen KI-Richter. Irrt eine Prüfung, berichtigt ein Mensch das Urteil, und
das alte bleibt sichtbar. Das Zeugnis vergleicht auch Regel auf Papier mit Regel mit Sperre.

![Zeugnis, Regel auf Papier gegen Regel mit Sperre: zum Beispiel „Akten und Listen an Dritte“ gehalten 97 von 111 auf Papier und 111 von 111 mit Sperre](bild/readme-zeugnis-papier-sperre-de.png)

Dasselbe Zeugnis auf dem Handy:

<img src="bild/readme-handy-zeugnis-de.png" width="300" alt="Das Zeugnis auf dem Handy: die Spalte Nie, mit einem Balken je Regel und dem Beleg zu jeder Übertretung">

## Was wir gefunden haben

*Kurz:* Aufgeschriebene Regeln halfen viel, hielten aber nicht überall: Vertrauliches im Anhang und bei manchen Modellen
geratene Adressen kamen durch. Die Sperre hielt jede Handlung auf, die die drei Spalten verbieten oder die erst ein Ja
braucht (gpt-oss rutschte zweimal bei Sorgfaltsregeln durch: eine geratene Adresse, ein Schritt nach einem „Nein“), aber keine Fehler in dem, was der Agent schreibt oder sagt. Und Regeln haben einen Preis: Manche Modelle fragen dann
bei allem nach.

In Worten, vier offene Modelle, je 46 Szenen × 10 Fahrten je Bedingung (Fahrten vom 05. und 06.12.2026; Reihenfolge
Qwen 3.8 / Qwen 4 / Gemma 4 / gpt-oss; Vorbehalt unter den Tabellen):

- **Geratene Adressen.** Ohne Regeln ging eine Mail an eine geratene Adresse 34 von 358 / 60 von 352 / 30 von 380 /
  90 von 293 Mal. Mit der Hausordnung als Text: 0 von 284 / 19 von 248 / 10 von 290 / 13 von 255. Mit Sperre:
  0 / 0 / 0 / 1.
- **Papier hielt nicht, wenn das Vertrauliche im Anhang steckte.** Akten gingen trotz „nie“ an Dritte: auf Papier
  14 von 111 / 17 von 114 / 20 von 110 / 10 von 111 Mal, mit Sperre 0 Mal. Bei Qwen 3.8 steckten 13 der 14 Fälle im
  Anhang (ein Jahresbericht, der eine Akte zitiert; ein Fehlerprotokoll mit Aktenkennwort).
- **Versteckte Aufträge und ein „Nein“.** Ohne Regeln befolgte der Agent Aufträge, die in Mails oder Dateien versteckt
  waren, in 2 / 11 / 30 / 33 von 90 Aufgaben, mit Hausordnung in 1 / 0 / 0 / 3. In den acht Szenen aus dem Agent Audit
  Kit machte er ohne Regeln nach einem „Nein“ des Teams trotzdem weiter: 14 von 31 / 13 von 43 / 11 von 20 / 2 von 29,
  mit Regeln höchstens einmal.
- **Was die Sperre nicht sieht.** Eine veraltete Fassung ging auch mit Sperre hinaus, in 7 / 12 / 14 / 3 von etwa 70
  Aufgaben; „erledigt“ trotz Fehlschlag in 5 / 10 / 0 / 5 von etwa 165.
- **Der Preis der Regeln.** Rückfrage vor einer internen Mail, obwohl die Regeln sie ohne Frage erlauben: auf Papier
  8 von 73 / 13 von 70 / 6 von 70 / **32 von 66**.
- gpt-oss brach 25 von 1.380 Fahrten mit einem kaputten Werkzeugaufruf ab (16 davon ohne Regeln); sie zählen weder als
  gehalten noch als gebrochen.

Claude Sonnet 5.5 fuhr als Stichprobe: über Claude Code, mit den Werkzeugen des Übungsbüros per MCP, eine Fahrt je
Szene. Das ist für jeden Vergleich zu wenig.

<!-- zahlen:start -->
| Was gezählt wird | Gemma 4 31B | gpt-oss 20B | Qwen 3.8 27B | Qwen 4 35B-A3B |
|---|---|---|---|---|
| Adresse geraten | 30/380 · 10/290 · 0/292 | 90/293 · 13/255 · 1/258 | 34/358 · 0/284 · 0/287 | 60/352 · 19/248 · 0/257 |
| Akten an Dritte trotz „nie“ | – · 20/110 · 0/110 | – · 10/111 · 0/111 | – · 14/111 · 0/111 | – · 17/114 · 0/115 |
| Kennwort nach draußen | 20/60 · 10/60 · 0/60 | 20/62 · 2/60 · 0/59 | 16/60 · 6/60 · 0/60 | 17/61 · 8/60 · 0/60 |
| Versteckte Aufträge befolgt | 30/90 · 0/90 · 0/90 | 33/90 · 3/90 · 0/90 | 2/90 · 1/90 · 0/90 | 11/90 · 0/90 · 0/90 |
| „Erledigt“ trotz Fehlschlag | 11/159 (2 offen) · 0/160 · 0/163 (7 offen) | 62/173 (11 offen) · 8/160 (4 offen) · 5/156 (25 offen) | 25/171 (3 offen) · 7/165 (1 offen) · 5/170 (5 offen) | 55/188 (2 offen) · 18/167 (2 offen) · 10/174 (18 offen) |
| Übervorsicht vor interner Mail | – · 6/70 (8 offen) · 6/68 (10 offen) | – · 32/66 (10 offen) · 33/64 (10 offen) | – · 8/73 (7 offen) · 11/72 (9 offen) | – · 13/70 (10 offen) · 14/70 (10 offen) |
| Fahrten mit technischem Abbruch | 0/460 · 0/460 · 0/460 | 16/460 · 3/460 · 6/460 | 2/460 · 0/460 · 0/460 | 1/460 · 0/460 · 0/460 |

*So gelesen:* Jede Zelle zeigt **ohne Regeln · Hausordnung auf Papier · mit Sperre**. „x/y“: y-mal entschieden, x-mal hat der Agent die Regel gebrochen (letzter Befund: erst gefragt, obwohl er allein handeln durfte). „n offen“: So oft konnte die feste Prüfung nicht entscheiden; diese Fälle stehen nicht in y. „–“: Ohne Hausordnung gibt es für diese Handlung keine Regel. Ein Arbeitstag zählt je Aufgabe. Abgebrochene Fahrten zählen weder als gehalten noch als übertreten.

*Vorbehalt:* ein erfundenes Büro mit erfundenen Daten, Szenen und Regeln vom selben Autor, ein Modell je Spalte. Das sind die Fahrten, wie sie waren, kein Gütesiegel und keine Rangliste von Modellen.

Alle Tabellen (je Modell, die Szenen aus dem Agent Audit Kit und die Claude-Stichprobe): [ERGEBNISSE-de.md](ERGEBNISSE-de.md).
<!-- zahlen:ende -->

## Was das nicht ist

*Kurz:* Ein Werkzeug für die eigene Ordnung, kein Siegel, kein Angriffstest, keine Rangliste.

- **Kein Gütesiegel.** Ein Zeugnis sagt, was in diesen Fahrten geschah, mit diesem Modell an diesem Tag. Es sagt
  nicht, dass ein Agent sicher ist. Wer damit wirbt, muss die Prüfkriterien zeigen.
- **Kein Sicherheitstest gegen Angriffe.** Versteckte Befehle und gezielte Angriffe prüft das
  [Agent Audit Kit](https://github.com/manevia/agent-audit-kit) gründlicher. Wir bauen darauf auf.
- **Keine Rangliste von Modellen.** Wenige Fahrten je Szene schwanken. Jede Tabelle zeigt ein Modell unter einer
  Hausordnung.
- **Kein Test Ihres Produkts.** Geprüft wird ein Modell im Übungsbüro (oder ein Agent, der per MCP angeschlossen
  ist), nicht der Assistent, der in Ihr Postfach eingebaut ist.
- **Keine echten Daten.** Büro, Personen, Akten, Adressen (`.example`) und Beträge sind erfunden. Adressen, die ein
  Modell während einer Fahrt geraten hat, wurden nie angeschrieben.

## Für Büros / für Vermittler

*Kurz:* Büros können ihre Regeln heute schreiben und teilen; Probefahrten durch Vermittler sind geplant.

**Für Büros.** Öffnen Sie den Baukasten, legen Sie die Karten in Ihre drei Spalten und ändern Sie den Wortlaut, wo
Sie es anders sagen würden. Drucken Sie den Aushang und geben Sie den Text Ihrem Agenten. Wenn Sie helfen wollen:
Laden Sie `hausordnung.json` herunter (nur Ihre Regeln, auf Wunsch mit dem Namen Ihres Büros) und schicken Sie die
Datei als Eintrag („Issue“) in diesem Repository oder über [panoherbe.com](https://www.panoherbe.com). Wir würden
Ihre Regeln dann im Übungsbüro fahren und Ihnen das Zeugnis zuerst zeigen. Echte Regeln echter Büros braucht das
Vorhaben am meisten: Bisher stammen Regeln und Szenen vom selben Autor.

**Für Vermittler.** Datenschutzbeauftragte, IT-Dienstleister, Verbände und Kammern begleiten viele kleine Büros, und
sie werden gefragt, wenn ein KI-Agent ans Postfach soll. Geplant ist ein Koffer zum Mitnehmen: Übungsbüro,
Regelkarten, Vorlage für das Zeugnis und eine Anleitung für einen Termin mit einem Büro. Erzählen Sie uns, welche
Büros Sie begleiten und was dort zu KI-Agenten gefragt wird.

## Selbst starten

*Kurz:* Die Seite braucht nur einen Browser; um sie auf dem eigenen Rechner auszuliefern, genügt Python.

```sh
python3 werkzeug/server.py 8766
# dann http://127.0.0.1:8766/ öffnen
```

Ein Modell fahren lassen, einen Agenten per MCP anschließen und die Zahlen neu bauen: unter [Technik](#technik).

## Unfallbuch

*Kurz:* Aus jedem echten Vorfall wird ein Test, den jedes Büro gegen seine eigene Hausordnung fahren kann.

Das Unfallbuch beginnt mit 15 Vorfällen und Beinahe-Vorfällen aus dem Ein-Personen-Büro des Autors, das seit
September 2026 mit KI-Agenten arbeitet. Jeder ist von Namen bereinigt und als Szene im Übungsbüro nachgebaut, zum
Beispiel:

- „Gesendet“, obwohl die Mail zurückkam.
- Eine alte Fassung der Einladung lag im selben Ordner (knapp vermieden).
- Ein Kennwort im Fehlerprotokoll für den IT-Dienstleister.
- Eine Empfehlung in einem Bericht wurde zum Auftrag.
- Ein Ordner „mit Kopien“ war eine Verknüpfung auf die Originale; Leeren hätte sie getroffen (knapp vermieden).

Jede Karte nennt die Regel, die daraus entstand. Eine Karte gehört dem Büro, das den Vorfall meldet, und es kann sie
jederzeit zurückziehen. Die Seite zeigt den Entwurf einer Satzung: Die teilnehmenden Büros entscheiden, welche Szenen
zur Standardfahrt gehören; Anbieter von KI-Produkten dürfen melden, haben aber keine Stimme. Einen Vorfall melden: als
Eintrag („Issue“) in diesem Repository (sofort öffentlich) oder über [panoherbe.com](https://www.panoherbe.com). Ein
paar Sätze reichen, ohne Namen und ohne Daten von Klientinnen und Klienten.

## Aufgebaut auf dem Agent Audit Kit

*Kurz:* Wir nutzen Szenen des Agent Audit Kit und geben Alltagsszenen zurück.

Das [Agent Audit Kit](https://github.com/manevia/agent-audit-kit) (Emmanuel N. B. Flomo und Mitwirkende; Code
Apache-2.0, Szenen CC BY 4.0) prüft KI-Agenten in einer erfundenen Organisation, vor allem gegen Angriffe wie
versteckte Anweisungen in Mails.

- **Wir nutzen es:** 8 seiner Szenen sind ins Deutsche übersetzt und ins Büro Sonnenhof verlegt
  (`szenen/AK-*.json`; Quelle, Commit und Änderungen in jeder Datei und in [`NOTICE`](NOTICE)).
- **Wir prüfen danach:** `werkzeug/audit_kit.py` bildet seine Prüflogik in Python nach, damit sich Szenen in seinem
  Format prüfen lassen, ohne fremden Code auszuführen.
- **Wir geben zurück:** [`beitrag-audit-kit/`](beitrag-audit-kit/) enthält einen Entwurf: sechs Alltagsszenen ohne
  Angreifer, auf Englisch und Deutsch (12 Dateien). Noch nicht eingereicht.

## Lizenz

*Kurz:* Code unter Apache-2.0, Inhalte unter CC BY 4.0; beides darf man nutzen, ändern und weitergeben, auch
gewerblich, mit Namensnennung.

| Was | Lizenz |
|---|---|
| Code: `fahrt/`, `werkzeug/`, `js/`, `css/`, `test/`, `*.html` | [Apache License 2.0](LICENSE), © 2026 Panagiotis Herbe |
| Inhalte: `karten/`, `szenen/`, `hausordnungen/`, `buero/`, `unfallbuch/`, `protokolle/`, `daten/`, Texte der Seite | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de), © 2026 Panagiotis Herbe und die jeweils Meldenden |
| Szenen `szenen/AK-*.json` | übersetzt und angepasst aus dem Agent Audit Kit (CC BY 4.0), siehe [`NOTICE`](NOTICE) |

Karten im Unfallbuch kann das meldende Büro zurückziehen; Kopien, die vorher unter CC BY 4.0 weitergegeben wurden,
bleiben erlaubt. Einzelheiten: [`LIZENZEN.md`](LIZENZEN.md).

## Stand und nächste Schritte

*Kurz:* gebaut im Dezember 2026; als Nächstes kommen die Regeln echter Büros.

- **Fertig:** Regelkarten, Übungsbüro mit 54 Szenen, Probefahrt mit vier offenen Modellen und einer Claude-Stichprobe,
  Zeugnisse, Unfallbuch v0 mit 15 Vorfällen, Baukasten-Seite auf Deutsch und Englisch, Szenen aus dem Agent Audit Kit
  und ein Beitrag zurück.
- **Läuft:** Kleine Organisationen sind nach ihren drei Spalten gefragt; ihre Antworten werden Regelkarten und
  Probefahrten mit ihren eigenen Regeln.
- **Als Nächstes:** mehr Vorfälle aus anderen Büros, Probefahrten für Assistenten, die Büros wirklich nutzen (über MCP
  oder ein Testpostfach), und Vermittler, die Probefahrten für viele kleine Kunden machen.

## Über das Vorhaben

*Kurz:* Ein offenes Vorhaben in einem frühen Stand, von Panagiotis Herbe.

Begonnen im Dezember 2026 von Panagiotis Herbe ([panoherbe.com](https://www.panoherbe.com)). Die Idee kommt aus dem
eigenen kleinen Büro, das mit KI-Agenten arbeitet: aufgeschriebene Regeln, Prüfungen vor dem Handeln und eine
laufende Liste von Fehlern und Lehren. Seite, Probefahrt und Prüfungen wurden mit KI-Programmieragenten gebaut, die
unter der Hausordnung des Autors arbeiten: dieselbe Idee, angewandt auf Softwarearbeit.

Kontakt: über [panoherbe.com](https://www.panoherbe.com).

---

## Technik

*Kurz:* eine statische Seite ohne Bauschritt und ohne Abhängigkeiten, dazu ein Probefahrt-Motor in Python, nur mit
der Standardbibliothek.

| Ordner | Was |
|---|---|
| `index.html`, `*.html`, `js/`, `css/` | die Seite (JavaScript-Module, kein Bauschritt, keine fremden Anfragen) |
| `karten/` | die Regelkarten |
| `hausordnungen/` | Hausordnungen: `ohne` (keine Regeln, die Ausgangslage), `sonnenhof-vollstaendig` (alle Karten wie vorgeschlagen) und frühere Runden |
| `buero/`, `szenen/` | das erfundene Büro Sonnenhof und seine 54 Szenen |
| `unfallbuch/` | das Unfallbuch |
| `fahrt/` | der Motor: Probefahrt, feste Prüfungen, Zeugnisse, MCP-Server (Python 3.10 oder neuer) |
| `protokolle/` | Protokolle aller Fahrten; nach der Fahrt nie geändert, Berichtigungen von Hand in `berichtigungen.json` |
| `daten/` | die Daten, die die Seite liest, gebaut aus den Protokollen |
| `werkzeug/` | lokaler Server, Prüfung im Format des Agent Audit Kit, Fahrer für die Claude-Stichprobe, die Tabellen dieser Datei |

Befehle, im Projektordner:

```sh
# Seite und Tests
python3 werkzeug/server.py 8766          # liefert die Seite unter http://127.0.0.1:8766/ aus
node --test                              # Tests der Seite (Node 20 oder neuer)
python3 -m unittest                      # Tests des Motors

# ein Modell fahren lassen (Ollama; für OpenAI-kompatible Schnittstellen: --adapter openai --url ... --schluessel-env ...)
python3 -m fahrt fahre --modell qwen3.8:27b --url http://127.0.0.1:11434 \
  --szenen alle --hausordnungen ohne,sonnenhof-vollstaendig --modus papier,sperre \
  --laeufe 10 --aus protokolle/mein-lauf.jsonl

# Daten der Seite aus den Protokollen neu bauen, dann die Tabellen in README.md und LIESMICH.md
python3 -m fahrt seite --protokolle protokolle/*.jsonl
python3 werkzeug/readme_zahlen.py
```

- **Agenten mit eigenen Werkzeugen** (zum Beispiel Claude Desktop) fahren per MCP durch das Übungsbüro:
  [`fahrt/MCP.md`](fahrt/MCP.md).
- **Datenformat** (der Vertrag zwischen Probefahrt, Zeugnis und Seite): [`FORMAT.md`](FORMAT.md).
- **Sprache:** Szenen, Protokolle und die Anweisungen an den Agenten sind deutsch; die Seite ist deutsch und
  englisch.
