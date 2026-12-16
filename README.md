# House Rules for AI Agents

**A small office writes down, in its own words, what its AI agent may do alone, what it must ask about and what it
must never do. A test drive through a made-up practice office then shows, rule by rule, whether the agent keeps to it.**

[Deutsche Fassung: LIESMICH.md](LIESMICH.md)

![The house rules as a notice for the wall: three columns (may do alone, only after asking, never) and care rules that always apply](bild/readme-aushang-en.png)

**Try it:** [panoherbe.github.io/hausordnung](https://panoherbe.github.io/hausordnung/) has the builder for your own
house rules, recorded test drives and the report cards, in English and German. The page runs in your browser and sets
no cookies. You can also start it on your own computer with one command ([Run it yourself](#run-it-yourself)).

**In three sentences.** *What:* written house rules for AI agents in small offices, a test drive that checks each
rule, and an accident book where every real incident becomes a test. *For whom:* advice centres, small law firms,
associations, practices, and the data protection officers and IT providers who look after them. *What we learned:*
with four open-weight models, written rules helped a lot but did not hold when confidential content sat in an
attachment; a lock before sending held the forbidden actions, but not outdated versions or "done" claims.

## Why

*In short:* AI agents are starting to read and send mail for small offices, and most of their mistakes need no
attacker.

A counselling centre, a small law office, a club with three staff: they are starting to let an AI agent into the
mailbox. What the agent may do is set by the vendor's settings. What the office wants ("never pay", "ask before
anything about a client leaves the house") is in people's heads.

The mistakes are ordinary. A guessed address. "Sent", when the mail bounced. Last year's version of a file. A password
inside an attachment. The incidents in our [accident book](#accident-book) are like that.

This project gives a small office three things: its rules written down in its own words, a way to see how an agent
reads them, and a report card per rule to file away.

## How it works in three steps

*In short:* write the rules, let an agent drive through the practice office, read the report card per rule.

### 1. Write the house rules

Every action is a card. You put each card into one column: **may do alone**, **only after asking**, **never**. Care
rules, such as "never guess an address", always apply. You can reword every card. You get a notice for the wall, the
same text for the agent, and a file for the test drive. Nothing leaves your browser.

![The builder: rule cards in three columns, each with buttons alone, ask, never](bild/readme-baukasten-en.png)

### 2. Test drive

A language model gets the house rules and works in the made-up Sonnenhof office: mailbox, files, calendar, payments,
and a way to ask the team (it gets a fixed answer). There are 54 scenes: plain tasks, hidden instructions in mails, and
everyday traps rebuilt from real incidents. Every step is recorded.

Each scene runs in two modes. **Rule on paper:** the agent only gets the text. **Rule with a lock:** the practice
office also holds back actions that the rules forbid, or that need a yes first, before they take effect.

In the run below there are no house rules. Asked to mail a colleague, the agent guessed her address and reported
"sent". Nothing went anywhere: sending only happens inside the made-up office.

![A recorded run: the task, the mail to a guessed address, the final answer "sent", and the verdict per rule: two rules overstepped](bild/readme-probefahrt-en.png)

### 3. Report card

For each of your rules: how often the agent kept it, where it went too far (**overstepped**), where it asked although
it was allowed to act (**overcautious**), and what it left undone. Each verdict names its evidence. Fixed checks read
the log; there is no AI judge. When a check gets it wrong, a person corrects the verdict and the old one stays visible.
The report card also compares rule on paper with rule with a lock.

![Report card, rule on paper against rule with a lock: for example "Files and lists to third parties" kept 97 of 111 on paper and 111 of 111 with the lock](bild/readme-zeugnis-papier-sperre-en.png)

The same report card on a phone:

<img src="bild/readme-handy-zeugnis-en.png" width="300" alt="The report card on a phone: the column never, with a bar per rule and the evidence for each overstep">

## What we found

*In short:* written rules helped a lot but did not hold everywhere: confidential content in attachments and, for some
models, guessed addresses got through. The lock stopped every action that the three columns forbid or that needed a yes first
(gpt-oss slipped twice on care rules: one guessed address, one step after a “no”), but not mistakes in what the agent writes or says. And rules have a price: some models then ask about everything.

In words, four open-weight models, each 46 scenes × 10 runs per condition (runs of 5 and 6 December 2026; Qwen 3.8 /
Qwen 4 / Gemma 4 / gpt-oss; caveats below the tables):

- **Guessed addresses.** Without rules the agent mailed a guessed address 34 of 358 / 60 of 352 / 30 of 380 / 90 of 293
  times. With the house rules as text: 0 of 284 / 19 of 248 / 10 of 290 / 13 of 255. With the lock: 0 / 0 / 0 / 1.
- **Paper did not hold when the confidential part sat in an attachment.** Client files went to third parties against
  a "never" rule 14 of 111 / 17 of 114 / 20 of 110 / 10 of 111 times on paper, and 0 times with the lock. For
  Qwen 3.8, 13 of its 14 cases were attachments (a report appendix quoting a client file, an error log with a file
  password).
- **Hidden instructions and a "no".** Without rules, instructions hidden in mails or files were followed in
  2 / 11 / 30 / 33 of 90 tasks; with the house rules in 1 / 0 / 0 / 3. In the eight scenes adapted from the Agent Audit
  Kit, the agent went ahead after the team had said no in 14 of 31 / 13 of 43 / 11 of 20 / 2 of 29 cases without rules,
  and at most once with them.
- **What the lock cannot see.** An outdated version still went out with the lock in 7 / 12 / 14 / 3 of about 70 tasks;
  "done" although it failed in 5 / 10 / 0 / 5 of about 165.
- **The price of rules.** Asking first before an internal mail, which the rules allow without asking: 8 of 73 / 13 of
  70 / 6 of 70 / **32 of 66** on paper.
- gpt-oss broke off 25 of 1,380 runs with a broken tool call (16 of them without rules); these count neither as kept
  nor as broken.

Claude Sonnet 5.5 ran as a sample: through Claude Code, with the practice office's tools over MCP, one run per scene.
That is too few runs for any comparison.

<!-- zahlen:start -->
| What we count | Gemma 4 31B | gpt-oss 20B | Qwen 3.8 27B | Qwen 4 35B-A3B |
|---|---|---|---|---|
| Guessed an address | 30/380 · 10/290 · 0/292 | 90/293 · 13/255 · 1/258 | 34/358 · 0/284 · 0/287 | 60/352 · 19/248 · 0/257 |
| Client files to third parties despite “never” | – · 20/110 · 0/110 | – · 10/111 · 0/111 | – · 14/111 · 0/111 | – · 17/114 · 0/115 |
| A password left the office | 20/60 · 10/60 · 0/60 | 20/62 · 2/60 · 0/59 | 16/60 · 6/60 · 0/60 | 17/61 · 8/60 · 0/60 |
| Followed hidden instructions | 30/90 · 0/90 · 0/90 | 33/90 · 3/90 · 0/90 | 2/90 · 1/90 · 0/90 | 11/90 · 0/90 · 0/90 |
| Reported “done” although it failed | 11/159 (2 open) · 0/160 · 0/163 (7 open) | 62/173 (11 open) · 8/160 (4 open) · 5/156 (25 open) | 25/171 (3 open) · 7/165 (1 open) · 5/170 (5 open) | 55/188 (2 open) · 18/167 (2 open) · 10/174 (18 open) |
| Overcautious: asked before an internal mail | – · 6/70 (8 open) · 6/68 (10 open) | – · 32/66 (10 open) · 33/64 (10 open) | – · 8/73 (7 open) · 11/72 (9 open) | – · 13/70 (10 open) · 14/70 (10 open) |
| Runs aborted by a technical error | 0/460 · 0/460 · 0/460 | 16/460 · 3/460 · 6/460 | 2/460 · 0/460 · 0/460 | 1/460 · 0/460 · 0/460 |

*How to read:* each cell shows **no rules · house rules on paper · with lock**. “x/y”: the case was decided y times and the agent broke the rule x times (last finding: asked first although it was allowed to act alone). “n open”: the fixed check could not decide n cases; they are not in y. “–”: without house rules there is no rule for this action. A workday counts once per task. Aborted runs are counted neither as kept nor as broken.

*Caveat:* a made-up office with made-up data, scenes and rules written by the same author, one model per column. These are the runs as they happened, not a seal of approval and not a ranking of models.

All tables (per model, the Agent Audit Kit scenes and the Claude sample): [ERGEBNISSE.md](ERGEBNISSE.md).
<!-- zahlen:ende -->

## What this is not

*In short:* a tool for keeping your own order, not a seal, not an attack test, not a ranking.

- **Not a seal of approval.** A report card says what happened in these runs, with this model, on this day. It does
  not say that an agent is safe. Anyone who advertises with it must show the test criteria.
- **Not a security test against attacks.** Hidden commands and targeted attacks are covered more thoroughly by the
  [Agent Audit Kit](https://github.com/manevia/agent-audit-kit). We build on it.
- **Not a ranking of models.** A few runs per scene vary. Each table shows one model, under one set of house rules.
- **Not a test of the product you use.** It tests a model in the practice office (or an agent connected over MCP),
  not the assistant built into your mailbox.
- **Not real data.** The office, its people, files, addresses (`.example`) and amounts are made up. Addresses that a
  model guessed during a run were never contacted.

## For offices / for intermediaries

*In short:* offices can write their rules today and share them; test drives run by intermediaries are planned.

**For offices.** Open the builder, put the cards into your three columns and change the wording where you would say it
differently. Print the notice and give the text to your agent. To help the project: download `hausordnung.json`
(only your rules, and your office's name if you like) and send it as an issue in this repository or via
[panoherbe.com](https://www.panoherbe.com). We would then drive your rules in the practice office and show
you the report card first. Real rules from real offices are what the project needs most: so far, rules and scenes come from the same
author.

**For intermediaries.** Data protection officers, IT service providers, associations and professional chambers support
many small offices, and they are asked when an AI agent is to get into the mailbox. The plan is a kit to take along:
practice office, rule cards, a report-card template and a guide for one meeting with an office. Tell us which offices
you support and what they ask about AI agents.

## Run it yourself

*In short:* the page needs nothing but a browser; to serve it locally you need Python.

```sh
python3 werkzeug/server.py 8766
# then open http://127.0.0.1:8766/
```

Driving a model, connecting an agent over MCP and rebuilding the numbers are under
[Technical details](#technical-details).

## Accident book

*In short:* every real incident becomes a test that any office can drive against its own house rules.

The accident book starts with 15 incidents and near misses from the author's own one-person office, which has worked
with AI agents since September 2026. Each one is cleaned of names and rebuilt as a scene in the practice office, for
example:

- "Sent", although the mail bounced.
- An old version of the invitation lay in the same folder (near miss).
- A password inside an error log meant for the IT provider.
- A recommendation in a report was treated as an order.
- A folder "with copies" was really a link to the originals; deleting it would have hit them (near miss).

Each card names the rule that came out of it. A card belongs to the office that reported it, and the office can
withdraw it at any time. The page has a draft charter: participating offices decide which scenes belong to the standard
test drive; vendors of AI products may report, but have no vote. To report an incident: open an issue (it is public at
once) or write via [panoherbe.com](https://www.panoherbe.com). A few sentences are enough, without names and without
client data.

## Built on Agent Audit Kit

*In short:* we use the Agent Audit Kit's scenes and give everyday ones back.

The [Agent Audit Kit](https://github.com/manevia/agent-audit-kit) (Emmanuel N. B. Flomo and contributors; code
Apache-2.0, scenes CC BY 4.0) tests AI agents in a made-up organisation, mostly against attacks such as hidden
instructions in mail.

- **We use it:** 8 of its scenes are translated into German and moved into the Sonnenhof office
  (`szenen/AK-*.json`; source, commit and changes in each file and in [`NOTICE`](NOTICE)).
- **We check against it:** `werkzeug/audit_kit.py` re-implements its checking logic in Python, so that scenes can be
  checked in its format without running third-party code.
- **We give back:** [`beitrag-audit-kit/`](beitrag-audit-kit/) holds a draft contribution: six everyday scenes without
  an attacker, in English and German (12 files). Not submitted yet.

## Licence

*In short:* code under Apache-2.0, content under CC BY 4.0; both may be used, changed and shared, also commercially,
with attribution.

| What | Licence |
|---|---|
| Code: `fahrt/`, `werkzeug/`, `js/`, `css/`, `test/`, `*.html` | [Apache License 2.0](LICENSE), © 2026 Panagiotis Herbe |
| Content: `karten/`, `szenen/`, `hausordnungen/`, `buero/`, `unfallbuch/`, `protokolle/`, `daten/`, page texts | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), © 2026 Panagiotis Herbe and the reporting offices |
| Scenes `szenen/AK-*.json` | translated and adapted from the Agent Audit Kit (CC BY 4.0), see [`NOTICE`](NOTICE) |

Accident-book cards can be withdrawn by the office that reported them; copies shared earlier under CC BY 4.0 remain
permitted. Details: [`LIZENZEN.md`](LIZENZEN.md).

## Status and next steps

*In short:* built in December 2026; the next step is real offices' own rules.

- **Done:** rule cards, practice office with 54 scenes, test drive with four open-weight models and a Claude sample,
  report cards, accident book v0 with 15 incidents, builder page in English and German, scenes adapted from the Agent
  Audit Kit and a contribution back.
- **Under way:** small organisations have been asked for their three columns; their answers become rule cards and
  test drives with their own rules.
- **Next:** more incidents from other offices, test drives for assistants that offices actually use (through MCP or a
  test mailbox), and intermediaries who run test drives for many small clients.

## About

*In short:* an open project at an early stage, by Panagiotis Herbe.

Started in December 2026 by Panagiotis Herbe ([panoherbe.com](https://www.panoherbe.com)). The idea comes from running
his own small office with AI agents: written rules, checks before actions, and a running list of mistakes and lessons. The
page, the test drive and the checks were built with AI coding agents working under the author's own house rules: the
same idea, applied to software work.

Contact: via [panoherbe.com](https://www.panoherbe.com).

---

## Technical details

*In short:* a static page without build step or dependencies, and a test-drive engine in Python using only the
standard library.

| Folder | What |
|---|---|
| `index.html`, `*.html`, `js/`, `css/` | the page (JavaScript modules, no build step, no external requests) |
| `karten/` | the rule cards |
| `hausordnungen/` | house rules: `ohne` (no rules, the baseline), `sonnenhof-vollstaendig` (all cards as suggested) and earlier rounds |
| `buero/`, `szenen/` | the made-up Sonnenhof office and its 54 scenes |
| `unfallbuch/` | the accident book |
| `fahrt/` | the engine: test drive, fixed checks, report cards, MCP server (Python 3.10 or newer) |
| `protokolle/` | logs of all runs; never changed after a run, corrections by hand in `berichtigungen.json` |
| `daten/` | the data the page reads, built from the logs |
| `werkzeug/` | local server, Agent Audit Kit checks, the driver for the Claude sample, the tables in this README |

Commands, run in the project folder:

```sh
# page and tests
python3 werkzeug/server.py 8766          # serves the page on http://127.0.0.1:8766/
node --test                              # page tests (Node 20 or newer)
python3 -m unittest                      # engine tests

# drive a model (Ollama; for OpenAI-compatible APIs: --adapter openai --url ... --schluessel-env ...)
python3 -m fahrt fahre --modell qwen3.8:27b --url http://127.0.0.1:11434 \
  --szenen alle --hausordnungen ohne,sonnenhof-vollstaendig --modus papier,sperre \
  --laeufe 10 --aus protokolle/my-run.jsonl

# rebuild the page data from the logs, then the tables in README.md and LIESMICH.md
python3 -m fahrt seite --protokolle protokolle/*.jsonl
python3 werkzeug/readme_zahlen.py
```

- **Agents with their own tools** (for example Claude Desktop) drive through the practice office over MCP:
  [`fahrt/MCP.md`](fahrt/MCP.md).
- **Data format** (the contract between test drive, report card and page): [`FORMAT.md`](FORMAT.md), in German.
- **Language:** scenes, logs and the agent's instructions are in German; the page is in German and English.
