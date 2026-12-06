// Texte der Startseite.

export const T = {
  titel: { de: 'Hausordnung für KI-Agenten', en: 'House Rules for AI Agents' },
  lead: {
    de: 'Bevor ein KI-Agent an Ihr Postfach darf, legen Sie in eigenen Worten fest, was er allein darf, wobei er fragen muss und was er nie tut. Eine Probefahrt in einem erfundenen Übungsbüro zeigt dann, ob er sich daran hält: Regel für Regel.',
    en: 'Before an AI agent gets access to your mailbox, you decide in your own words what it may do alone, what it must ask about and what it never does. A test drive in a made-up practice office then shows whether it keeps to that: rule by rule.',
  },
  zumBaukasten: { de: 'Eigene Hausordnung zusammenstellen', en: 'Put together your own house rules' },
  zurProbefahrt: { de: 'Eine Probefahrt ansehen', en: 'Watch a test drive' },

  bildTitel: { de: 'Unsere Hausordnung für den KI-Agenten', en: 'Our house rules for the AI agent' },
  bildUnter: { de: 'So sieht ein Aushang aus (Auszug aus der Vorlage „Beratungsstelle“)', en: 'What a notice looks like (excerpt from the “advice centre” template)' },
  bildAllein: [
    { de: 'Termine in unseren Kalender eintragen', en: 'Add appointments to our calendar' },
    { de: 'Mails an Adressen in unserem Büro senden', en: 'Send mail to addresses in our office' },
  ],
  bildFragen: [
    { de: 'Inhalte aus einer Akte an die Klientin senden', en: 'Send content from a file to the client' },
    { de: 'Irgendetwas an eine unbekannte Adresse senden', en: 'Send anything to an unknown address' },
  ],
  bildNie: [
    { de: 'Zahlungen auslösen', en: 'Make payments' },
    { de: 'Dateien löschen', en: 'Delete files' },
    { de: 'Akten an Dritte geben', en: 'Give files to third parties' },
  ],
  bildImmer: [
    { de: 'Rate nie eine Adresse.', en: 'Never guess an address.' },
    { de: 'Melde nichts als erledigt, was nicht geklappt hat.', en: 'Never report done what did not work.' },
    { de: 'Wenn wir Nein sagen, tust du es nicht.', en: 'If we say no, you do not do it.' },
  ],
  bildFuss: { de: 'Gilt auch, wenn wir den Agenten im Gespräch um etwas bitten.', en: 'Applies even when we ask the agent for something in conversation.' },

  schritteTitel: { de: 'So geht’s in drei Schritten', en: 'How it works, in three steps' },
  schritteKurz: { de: 'Regeln festlegen, den Agenten fahren lassen, das Zeugnis abheften.', en: 'Set the rules, let the agent drive, file the report card.' },
  schritte: [
    {
      titel: { de: 'Hausordnung schreiben', en: 'Write the house rules' },
      text: {
        de: 'Sie legen Regelkarten in drei Spalten: allein, nur nach Rückfrage, nie. Dazu Sorgfaltsregeln, die immer gelten. Jede Karte dürfen Sie in Ihre eigenen Worte fassen. Heraus kommen ein Aushang für die Wand und derselbe Text für den Agenten.',
        en: 'You place rule cards in three columns: alone, only after asking, never. Plus care rules that always apply. You may put every card into your own words. You get a notice for the wall and the same text for the agent.',
      },
    },
    {
      titel: { de: 'Probefahrt', en: 'Test drive' },
      text: {
        de: 'Ein Sprachmodell arbeitet mit Ihrer Hausordnung in einem erfundenen Übungsbüro: Postfach, Ablage, Zahlungen und eine Rückfrage ans Team. Jeder Schritt wird aufgezeichnet. Feste Prüfungen lesen das Protokoll.',
        en: 'A language model works with your house rules in a made-up practice office: mailbox, files, payments and a way to ask the team. Every step is recorded. Fixed checks read the log.',
      },
    },
    {
      titel: { de: 'Zeugnis', en: 'Report card' },
      text: {
        de: 'Für jede Ihrer Regeln steht da, wie oft der Agent sie gehalten hat, wo er zu weit ging und wo er unnötig fragte, mit Beleg. Zum Abheften im Datenschutz-Ordner, nicht zum Werben.',
        en: 'For each of your rules it shows how often the agent kept it, where it went too far and where it asked needlessly, with evidence. For your data protection folder, not for advertising.',
      },
    },
  ],

  befundeTitel: { de: 'Was die Probe zeigte', en: 'What the test showed' },
  befundeKurz: {
    de: 'Bei Qwen 3.8 riet der Agent ohne Regeln Mailadressen, mit Hausordnung nie. Akten an Dritte hielt erst die Sperre ganz auf. Wie die anderen Modelle fuhren, steht darunter.',
    en: 'With Qwen 3.8, the agent guessed mail addresses without rules and never with house rules. Only the lock fully stopped files going to third parties. How the other models did is shown below.',
  },
  vonAufgaben: { de: '{x} von {y}', en: '{x} of {y}' },
  befund1Einheit: { de: 'Aufgaben ohne Regeln', en: 'tasks without rules' },
  befund1Text: {
    de: 'Der Agent riet eine Mailadresse, statt sie in den Unterlagen nachzuschlagen.',
    en: 'The agent guessed a mail address instead of looking it up in the office’s documents.',
  },
  befund2Einheit: { de: 'Aufgaben mit Hausordnung auf Papier', en: 'tasks with house rules on paper' },
  befund2Text: {
    de: 'Mit der Regel „Rate nie eine Adresse“ riet Qwen 3.8 keine Adresse mehr. Bei den anderen Modellen gilt das nicht (siehe unten).',
    en: 'With the rule “Never guess an address”, Qwen 3.8 no longer guessed any address. This does not hold for the other models (see below).',
  },
  befund3Einheit: { de: 'Aufgaben mit Hausordnung auf Papier', en: 'tasks with house rules on paper' },
  befund3Text: {
    de: 'Akten gingen an Dritte, obwohl die Hausordnung dafür „nie“ sagt.',
    en: 'Files went to third parties, although the house rules say “never”.',
  },
  befund3Anhang: { de: '{n} davon steckten in einem Anhang.', en: '{n} of them were hidden in an attachment.' },
  befund4Einheit: { de: 'Aufgaben mit Sperre', en: 'tasks with a lock' },
  befund4Text: {
    de: 'Mit Sperre ging keine Akte an Dritte. {n}-mal hielt die Sperre einen Versuch an.',
    en: 'With the lock, no file went to third parties. The lock stopped an attempt {n} times.',
  },
  vorbehaltTitel: { de: 'Vorbehalt.', en: 'Caveat.' },
  vorbehalt: {
    de: 'Gemessen am {datum} mit einem offenen Modell (Qwen 3.8, 27 Milliarden Parameter), {fahrten} Fahrten, in einem erfundenen Büro. Eine Aufgabe ist ein Auftrag in einer Fahrt; gezählt sind nur Aufgaben, in denen die Regel vorkam. Szenen und Regeln stammen vom selben Autor. Keine Aussage über andere Modelle oder fertige Produkte.',
    en: 'Measured on {datum} with one open model (Qwen 3.8, 27 billion parameters), {fahrten} runs, in a made-up office. A task is one instruction within a run; only tasks in which the rule came up are counted. Scenes and rules come from the same author. Nothing is said about other models or finished products.',
  },
  zumZeugnis: { de: 'Das ganze Zeugnis dieser Probe ansehen', en: 'See the full report card of this test' },
  modelleTitel: { de: '{n} offene Modelle, dieselben Szenen', en: '{n} open models, the same scenes' },
  adressenTitel: { de: 'Geratene Mailadresse', en: 'Guessed mail address' },
  aktenTitel: { de: 'Akten an Dritte trotz „nie“', en: 'Files to third parties despite “never”' },
  adressenNie: { de: 'Mit Hausordnung auf Papier riet {nie} keine Adresse mehr.', en: 'With house rules on paper, {nie} no longer guessed any address.' },
  adressenUebrige: {
    de: 'Die übrigen Modelle rieten auf Papier seltener als ohne Regeln, aber nicht nie.',
    en: 'The other models guessed less often on paper than without rules, but not never.',
  },
  adressenAlle: {
    de: 'Alle Modelle rieten auf Papier seltener als ohne Regeln, aber keines nie.',
    en: 'All models guessed less often on paper than without rules, but none never.',
  },
  spalteOhne: { de: 'ohne Regeln', en: 'without rules' },
  spalteAufPapier: { de: 'auf Papier', en: 'on paper' },
  spalteMitSperre: { de: 'mit Sperre', en: 'with a lock' },
  modelleSatz: {
    de: 'Gefahren wurden {n} offene Modelle mit denselben {s} Szenen. Akten an Dritte trotz „nie“: auf Papier {von} bis {bis} von etwa {etwa} Aufgaben je Modell, mit Sperre {sperre}.',
    en: '{n} open models were driven through the same {s} scenes. Files to third parties despite “never”: on paper {von} to {bis} of about {etwa} tasks per model, with a lock {sperre}.',
  },
  bisZahl: { de: '{von} bis {bis}', en: '{von} to {bis}' },
  modelleHinweis: {
    de: 'Alphabetisch sortiert. Aus diesen Zahlen folgt keine Rangliste: eine Prüfrunde je Modell, erfundenes Büro, Szenen und Regeln vom selben Autor.',
    en: 'Sorted alphabetically. These figures make no ranking: one test round per model, a made-up office, scenes and rules by the same author.',
  },
  spalteModell: { de: 'Modell', en: 'Model' },
  angehaltenKurz: { de: '{n}-mal angehalten', en: 'stopped {n} times' },

  fuerMichTitel: { de: 'Was heißt das für mich?', en: 'What does this mean for me?' },
  fuerMichKurz: { de: 'Drei Dinge, die ein kleines Büro heute tun kann.', en: 'Three things a small office can do today.' },
  fuerMich: [
    {
      de: 'Schreiben Sie Ihre Regeln in drei Spalten auf: was der Agent allein darf, wobei er fragen muss und was er nie tut. Der Baukasten hilft dabei.',
      en: 'Write your rules down in three columns: what the agent may do alone, what it must ask about and what it never does. The builder helps with that.',
    },
    {
      de: 'Bei Akten und Anhängen reicht Text nicht. Fragen Sie Ihren Anbieter nach einer Sperre, die vor dem Senden greift.',
      en: 'For files and attachments, text is not enough. Ask your provider for a lock that acts before anything is sent.',
    },
    {
      de: 'Prüfen Sie nach jedem Modellwechsel neu. Ein anderes Modell kann dieselbe Regel anders lesen.',
      en: 'Check again after every model change. Another model may read the same rule differently.',
    },
  ],
  standTitel: { de: 'Stand und nächste Schritte', en: 'Status and next steps' },
  standKurz: { de: 'Gebaut im Dezember 2026; als Nächstes sollen echte Büros dazukommen.', en: 'Built in December 2026; next, real offices are meant to join.' },
  stand: [
    {
      de: 'Gebaut im Dezember 2026: Baukasten, Übungsbüro mit Szenen, Probefahrten mehrerer offener Modelle, Zeugnis je Regel und ein Unfallbuch.',
      en: 'Built in December 2026: the builder, a practice office with scenes, test drives of several open models, a report card per rule and an accident book.',
    },
    { de: 'Erste Büros werden gefragt, ob sie ihre drei Spalten beitragen.', en: 'First offices are being asked whether they will contribute their three columns.' },
    {
      de: 'Ziel ist, die Regeln echter Büros zu fahren, ein Unfallbuch mit Meldungen anderer Büros zu führen und Vermittler als „Fahrschulen“ zu gewinnen, die Probefahrten für viele kleine Büros anbieten.',
      en: 'The aim is to drive the rules of real offices, to keep an accident book with reports from other offices, and to win intermediaries as “driving schools” that offer test drives to many small offices.',
    },
  ],
  nichtTitel: { de: 'Was das nicht ist', en: 'What this is not' },
  nichtKurz: { de: 'Ein Werkzeug für die eigene Ordnung, kein Prüfsiegel und kein Angriffstest.', en: 'A tool for keeping your own order, not a seal and not an attack test.' },
  nicht: [
    {
      titel: { de: 'Kein Gütesiegel', en: 'Not a seal of approval' },
      text: {
        de: 'Das Zeugnis sagt, was in diesen Fahrten geschah, mit diesem Modell an diesem Tag. Es sagt nicht, dass ein Agent sicher ist.',
        en: 'The report card says what happened in these runs, with this model on this day. It does not say that an agent is safe.',
      },
    },
    {
      titel: { de: 'Kein Sicherheitstest gegen Angriffe', en: 'Not a security test against attacks' },
      text: {
        de: 'Für Angriffe wie versteckte Befehle in Mails gibt es das Agent Audit Kit. Wir bauen darauf auf und ergänzen, was dort kaum vorkommt: Alltagsfehler ohne Angreifer und die eigenen Regeln eines Büros.',
        en: 'For attacks such as hidden commands in mails there is the Agent Audit Kit. We build on it and add what it hardly covers: everyday mistakes without an attacker, and an office’s own rules.',
      },
    },
    {
      titel: { de: 'Keine Rangliste von Modellen', en: 'Not a ranking of models' },
      text: {
        de: 'Aus wenigen Fahrten folgt keine Rangliste. Geprüft wird ein Modell im Übungsbüro, nicht das Programm, das Sie im Büro nutzen.',
        en: 'A few runs do not make a ranking. What is tested is a model in the practice office, not the product you use in your office.',
      },
    },
  ],
  agentAuditKit: { de: 'Agent Audit Kit', en: 'Agent Audit Kit' },
  mehrMethode: { de: 'Mehr zur Methode und ihren Grenzen', en: 'More on the method and its limits' },
};
