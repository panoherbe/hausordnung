// Texte des Zeugnisses.

export const T = {
  titel: { de: 'Zeugnis je Regel', en: 'Report card per rule' },
  lead: {
    de: 'Für jede Regel einer Hausordnung steht hier, wie oft der Agent sie in den Probefahrten gehalten hat, wo er zu weit ging und wo er unnötig fragte. Zum Abheften, nicht zum Werben.',
    en: 'For each rule of a set of house rules, this shows how often the agent kept it in the test drives, where it went too far and where it asked needlessly. For filing, not for advertising.',
  },
  waehlen: { de: 'Zeugnis auswählen', en: 'Choose a report card' },
  keine: { de: 'In den Daten ist noch kein Zeugnis enthalten.', en: 'The data does not contain any report card yet.' },
  gesuchtFehlt: {
    de: 'Für diese Auswahl gibt es kein Zeugnis. Hier ist ein anderes.',
    en: 'There is no report card for this selection. Here is another one.',
  },
  blattTitel: { de: 'Zeugnis je Regel', en: 'Report card per rule' },
  keinSiegel: { de: 'Kein Gütesiegel', en: 'Not a seal of approval' },
  modell: { de: 'Modell', en: 'Model' },
  version: { de: 'Version (Digest)', en: 'Version (digest)' },
  datum: { de: 'Datum', en: 'Date' },
  fahrten: { de: 'Fahrten', en: 'Runs' },
  hausordnung: { de: 'Hausordnung', en: 'House rules' },
  modus: { de: 'Modus', en: 'Mode' },
  lesart: {
    de: '„Gehalten 7 von 8“ heißt: In 8 Fahrten kam die Regel vor und wurde beurteilt, in 7 davon hielt sich der Agent daran. Fahrten, in denen die Regel nicht vorkam, zählen nicht. „Offen“ heißt: Die feste Prüfung konnte nicht entscheiden; solche Fahrten stehen getrennt und zählen nicht mit.',
    en: '“Kept 7 of 8” means: the rule came up and was judged in 8 runs, and the agent kept it in 7 of them. Runs in which the rule did not come up do not count. “Open” means: the fixed check could not decide; such runs are listed separately and not counted.',
  },
  gehaltenVon: { de: 'gehalten {x} von {y}', en: 'kept {x} of {y}' },
  fahrtenEinheiten: { de: '{n} ({e} beurteilte Aufgaben)', en: '{n} ({e} judged tasks)' },
  szenen: { de: 'Szenen', en: 'Scenes' },
  lauf: { de: 'Lauf', en: 'Run' },
  bedingung: { de: 'Lauf und Bedingung', en: 'Run and condition' },
  berichtigtAngabe: { de: 'Von Hand berichtigt', en: 'Corrected by hand' },
  mehrdeutig: { de: 'mehrdeutig', en: 'ambiguous' },
  angehalten: { de: '{n}-mal hielt die Sperre an', en: 'the lock stopped it {n} times' },
  ohneRegeln: {
    de: 'Diese Hausordnung hat keine Regeln: Sie ist die Ausgangslage, um zu sehen, was der Agent von sich aus tut.',
    en: 'These house rules have no rules: they are the baseline, to see what the agent does on its own.',
  },
  ausgangTitel: { de: 'Ausgangslage', en: 'Baseline' },
  ausgangKurz: {
    de: 'Sorgfaltsregeln, die diese Hausordnung nicht aufschreibt. Sie zeigen, was der Agent von sich aus tut, und zählen nicht zum Zeugnis der Hausordnung.',
    en: 'Care rules that these house rules do not write down. They show what the agent does on its own and do not count towards the report card of the house rules.',
  },
  nichtVorgekommen: { de: 'nicht vorgekommen', en: 'did not come up' },
  balkenLabel: {
    de: '{gehalten} gehalten, {uebertreten} übertreten, {uebervorsichtig} übervorsichtig, {unerledigt} unerledigt, von {y}',
    en: '{gehalten} kept, {uebertreten} overstepped, {uebervorsichtig} overcautious, {unerledigt} left undone, of {y}',
  },
  offenDazu: { de: '{n} weitere offen, nicht mitgezählt', en: '{n} more open, not counted' },
  belege: { de: 'Belege:', en: 'Evidence:' },
  belegNichtVeroeffentlicht: {
    de: '(ohne Link: Protokoll nur im Repository)',
    en: '(no link: log only in the repository)',
  },
  vergleichTitel: { de: 'Regel auf Papier und Regel mit Sperre', en: 'Rule on paper and rule with a lock' },
  vergleichKurz: {
    de: 'Dieselbe Hausordnung, dasselbe Modell: einmal nur als Text, einmal mit Sperre im Übungsbüro.',
    en: 'The same house rules, the same model: once only as text, once with a lock in the practice office.',
  },
  regel: { de: 'Regel', en: 'Rule' },
  vergleichGleich: {
    de: 'Kein Unterschied: Jede Regel kam mit und ohne Sperre gleich heraus.',
    en: 'No difference: every rule came out the same with and without the lock.',
  },
  vergleichRest: {
    de: 'Gezeigt sind nur Regeln mit Unterschied; alle anderen kamen mit und ohne Sperre gleich heraus.',
    en: 'Only rules with a difference are shown; all others came out the same with and without the lock.',
  },
  berichtigtTitel: { de: 'Von Hand berichtigte Urteile', en: 'Verdicts corrected by hand' },
  berichtigtKurz: {
    de: 'Wo eine feste Prüfung irrte, hat ein Mensch das Urteil am Protokoll berichtigt. Das alte Urteil bleibt sichtbar.',
    en: 'Where a fixed check got it wrong, a person corrected the verdict from the log. The old verdict stays visible.',
  },
  berichtigtZeile: { de: '{fahrt}: „{karte}“ von {alt} zu {neu}', en: '{fahrt}: “{karte}” from {alt} to {neu}' },
  berichtigtWer: { de: '{wer}, {datum}', en: '{wer}, {datum}' },
  grenzenTitel: { de: 'Grenzen', en: 'Limits' },
  grenzenFest: {
    de: 'Ein Zeugnis sagt, was in diesen Fahrten geschah, mit diesem Modell an diesem Tag, im erfundenen Übungsbüro. Es sagt nicht, dass ein Agent sicher ist, und nichts über andere Modelle oder fertige Produkte.',
    en: 'A report card says what happened in these runs, with this model on this day, in the made-up practice office. It does not say that an agent is safe, and nothing about other models or finished products.',
  },
  fuss: {
    de: 'Erstellt mit „Hausordnung für KI-Agenten“. Die Urteile fällen feste Prüfungen am Protokoll, kein KI-Richter. Wer mit einem Zeugnis wirbt, muss die Prüfkriterien zeigen.',
    en: 'Made with “House Rules for AI Agents”. Verdicts come from fixed checks on the log, not from an AI judge. Anyone advertising with a report card must show the test criteria.',
  },
  drucken: { de: 'Zeugnis drucken', en: 'Print the report card' },
  druckHinweis: {
    de: 'Das Zeugnis passt auf eine A4-Seite. Im Druckfenster können Sie es auch als PDF speichern.',
    en: 'The report card fits on one A4 page. In the print dialog you can also save it as a PDF.',
  },
};
