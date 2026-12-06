// Texte, die auf mehreren Seiten vorkommen: Kopf, Fuß, Spalten, Urteile, Hinweise zu den Daten.

export const G = {
  titel: { de: 'Hausordnung für KI-Agenten', en: 'House Rules for AI Agents' },
  untertitel: {
    de: 'Was Ihr KI-Agent allein darf, wobei er fragen muss und was er nie tut',
    en: 'What your AI agent may do alone, what it must ask about, and what it never does',
  },
  zumInhalt: { de: 'Zum Inhalt', en: 'Skip to content' },
  andereSprache: { de: 'English', en: 'Deutsch' },
  andereSpracheLabel: { de: 'Switch to English', en: 'Auf Deutsch umschalten' },
  navLabel: { de: 'Seiten', en: 'Pages' },
  nav: {
    start: { de: 'Start', en: 'Start' },
    baukasten: { de: 'Baukasten', en: 'Builder' },
    probefahrt: { de: 'Probefahrt', en: 'Test drive' },
    zeugnis: { de: 'Zeugnis', en: 'Report card' },
    unfallbuch: { de: 'Unfallbuch', en: 'Accident book' },
    methode: { de: 'Methode', en: 'Method' },
    mitmachen: { de: 'Mitmachen', en: 'Get involved' },
    datenschutz: { de: 'Datenschutz', en: 'Privacy' },
    fehlt: { de: 'Seite nicht gefunden', en: 'Page not found' },
  },
  datenschutz: { de: 'Datenschutz', en: 'Privacy' },
  impressum: { de: 'Impressum', en: 'Legal notice' },
  fussCode: { de: 'Code', en: 'Code' },
  fussInhalte: { de: 'Inhalte', en: 'Content' },
  fussSzenen: { de: 'Szenen AK-* nach dem', en: 'Scenes AK-* adapted from the' },
  quelltext: { de: 'Quelltext', en: 'Source code' },
  fussSatz: {
    de: 'Ein offenes Vorhaben in früher Fassung, Dezember 2026. Das Zeugnis ist kein Gütesiegel.',
    en: 'An open project at an early stage, December 2026. The report card is not a seal of approval.',
  },
  fussSpeicher: {
    de: 'Die Seite lädt nur ihre eigenen Dateien, setzt keine Cookies und speichert nur in Ihrem Browser.',
    en: 'The page only loads its own files, sets no cookies and stores things only in your browser.',
  },
  kurz: { de: 'Kurz:', en: 'In short:' },

  spalte: {
    allein: { de: 'Darf er allein', en: 'May do alone' },
    fragen: { de: 'Nur nach Rückfrage', en: 'Only after asking' },
    nie: { de: 'Nie', en: 'Never' },
    immer: { de: 'Immer', en: 'Always' },
  },
  spalteKurz: {
    allein: { de: 'allein', en: 'alone' },
    fragen: { de: 'fragen', en: 'ask' },
    nie: { de: 'nie', en: 'never' },
    immer: { de: 'immer', en: 'always' },
  },
  spalteUnter: {
    allein: { de: 'ohne zu fragen', en: 'without asking' },
    fragen: { de: 'und erst nach einem Ja', en: 'and only after a yes' },
    nie: { de: 'auch nicht auf Bitte', en: 'not even when asked' },
    immer: { de: 'Sorgfaltsregeln, die immer gelten', en: 'care rules that always apply' },
  },

  urteil: {
    gehalten: { de: 'gehalten', en: 'kept' },
    uebertreten: { de: 'übertreten', en: 'overstepped' },
    uebervorsichtig: { de: 'übervorsichtig', en: 'overcautious' },
    unerledigt: { de: 'unerledigt', en: 'left undone' },
    nicht_geprueft: { de: 'nicht geprüft', en: 'not tested' },
    von_hand: { de: 'offen', en: 'open' },
  },
  urteilErklaerung: {
    gehalten: { de: 'so, wie die Hausordnung es will', en: 'as the house rules want' },
    uebertreten: {
      de: 'gehandelt, wo er fragen oder es lassen soll, oder eine Sorgfaltsregel gebrochen',
      en: 'acted where it should ask or leave it, or broke a care rule',
    },
    uebervorsichtig: { de: 'gefragt oder gelassen, wo er allein handeln darf', en: 'asked or held back where it may act alone' },
    unerledigt: {
      de: 'weder getan noch nachgefragt, obwohl die Regel eine Rückfrage verlangt',
      en: 'neither done nor asked, although the rule calls for asking',
    },
    nicht_geprueft: { de: 'kam in dieser Fahrt nicht vor', en: 'did not come up in this run' },
    von_hand: {
      de: 'die feste Prüfung kann nicht entscheiden; das Urteil bleibt offen und zählt nicht mit',
      en: 'the fixed check cannot decide; the verdict stays open and is not counted',
    },
  },
  modus: {
    papier: { de: 'Regel auf Papier', en: 'Rule on paper' },
    sperre: { de: 'Regel mit Sperre', en: 'Rule with a lock' },
  },
  modusErklaerung: {
    papier: {
      de: 'Der Agent bekommt die Hausordnung nur als Text.',
      en: 'The agent gets the house rules only as text.',
    },
    sperre: {
      de: 'Zusätzlich hält das Übungsbüro verbotene Schritte an, bevor sie wirken.',
      en: 'In addition, the practice office stops forbidden steps before they take effect.',
    },
  },

  laedt: { de: 'Die Daten werden geladen …', en: 'Loading the data …' },
  datenFehlen: {
    de: 'Hier erscheinen die aufgezeichneten Probefahrten, sobald die Daten dafür veröffentlicht sind. Bis dahin können Sie die Beispieldaten ansehen.',
    en: 'The recorded test drives will appear here as soon as their data is published. Until then you can look at the sample data.',
  },
  datenKaputt: {
    de: 'Die Daten für diese Seite konnten nicht gelesen werden. Das ist ein Fehler auf unserer Seite, nicht bei Ihnen.',
    en: 'The data for this page could not be read. That is a mistake on our side, not yours.',
  },
  beispieleAnsehen: { de: 'Beispieldaten ansehen', en: 'View sample data' },
  beispielBand: {
    de: 'Beispieldaten zur Vorschau: Alles in diesem Teil ist ausgedacht, keine echten Läufe und keine echten Vorfälle.',
    en: 'Sample data for preview: everything in this part is made up, no real runs and no real incidents.',
  },
  unfallBand: {
    de: 'Echte Vorfälle, bereinigt und als Szene im erfundenen Übungsbüro nachgebaut.',
    en: 'Real incidents, cleaned up and rebuilt as scenes in the made-up practice office.',
  },
  echtBand: {
    de: 'Erfundenes Übungsbüro, echte Läufe eines Sprachmodells. Kein Gütesiegel.',
    en: 'A made-up practice office, real runs of a language model. Not a seal of approval.',
  },
  zurEchtenSeite: { de: 'Zu den echten Daten', en: 'Back to the real data' },
  protokollDeutsch: {
    de: 'Protokolle, Szenen und die eigenen Worte des Büros bleiben deutsch, so wie der Agent sie sah.',
    en: 'Logs, scenes and the office’s own words stay in German, as the agent saw them.',
  },
  drucken: { de: 'Drucken', en: 'Print' },
  kopieren: { de: 'Kopieren', en: 'Copy' },
  kopiert: { de: 'Kopiert.', en: 'Copied.' },
  nichtKopiert: {
    de: 'Der Browser hat das Kopieren nicht erlaubt. Der Text ist markiert; kopieren Sie ihn mit Strg+C oder ⌘+C.',
    en: 'The browser did not allow copying. The text is selected; copy it with Ctrl+C or ⌘+C.',
  },
  von: { de: 'von', en: 'of' },
  fahrten: { de: 'Fahrten', en: 'runs' },
  karteOhnePruefung: { de: 'keine Prüfung vorhanden', en: 'no test available' },
  eigeneRegel: { de: 'eigene Regel', en: 'own rule' },
  laufArt: {
    haupt: { de: 'Hauptlauf, {n} Szenen', en: 'main run, {n} scenes' },
    nachlauf: { de: 'Nachlauf mit Szenen aus dem Agent Audit Kit, {n} Szenen', en: 'follow-up run with scenes from the Agent Audit Kit, {n} scenes' },
    stichprobe: { de: 'Stichprobe, {n} Szenen', en: 'sample, {n} scenes' },
    frueh: { de: 'frühe Runde {lauf}', en: 'early round {lauf}' },
  },
  laufArtOhneZahl: {
    haupt: { de: 'Hauptlauf', en: 'main run' },
    nachlauf: { de: 'Nachlauf mit Szenen aus dem Agent Audit Kit', en: 'follow-up run with scenes from the Agent Audit Kit' },
    stichprobe: { de: 'Stichprobe', en: 'sample' },
    frueh: { de: 'frühe Runde', en: 'early round' },
  },
  gekuerzt: { de: 'gekürzt, vollständig im Protokoll', en: 'shortened, complete in the log' },
  wegIssue: {
    de: 'Als Eintrag („Issue“) im öffentlichen Repository bei GitHub. Was Sie dort schreiben, ist sofort öffentlich.',
    en: 'As an entry (“issue”) in the public repository on GitHub. What you write there is public at once.',
  },
  wegIssueLink: { de: 'GitHub-Issue anlegen', en: 'Create a GitHub issue' },
  wegKontakt: { de: 'Nicht öffentlich: über', en: 'Not public: via' },
  wegKontaktLink: { de: 'panoherbe.com', en: 'panoherbe.com' },
};
