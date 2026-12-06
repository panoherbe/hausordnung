// Datenlader und Beispieldaten: Pfade, freundliches Scheitern, Fixtures nach FORMAT.md §7 mit stimmigen Verweisen.

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { datenOrdner, ladeDaten, ladeJson, ladeKarten, mitParametern, sindBeispiele, STANDARD_ORDNER } from '../js/daten.js';
import {
  ergebnisAlsText, fahrtAusBeleg, fahrtSchluessel, gezaehlt, istFehlschlag, kartenDerSzene, kurzDigest, offen, ohnePruefung, pruefeFahrten, vorgekommen,
  pruefeHausordnungen, pruefeKarten, pruefeSzenen, pruefeUnfallbuch, pruefeZeugnisse, SCHRITT_TYPEN, szenenJeKarte, URTEILE,
} from '../js/formate.js';
import { alsText } from '../js/hausordnung.js';

const wurzel = new URL('../', import.meta.url);
const fixtures = new URL('test/fixtures/daten/', wurzel);
const lies = (name) => JSON.parse(readFileSync(new URL(name, fixtures), 'utf8'));
const echteKarten = JSON.parse(readFileSync(new URL('karten/karten.json', wurzel), 'utf8')).karten;

test('Datenordner: Standard daten/, ?daten= nur als einfacher relativer Pfad', () => {
  assert.equal(datenOrdner(''), STANDARD_ORDNER);
  assert.equal(datenOrdner('?daten=test/fixtures/daten/'), 'test/fixtures/daten/');
  assert.equal(datenOrdner('?daten=test/fixtures/daten'), 'test/fixtures/daten/');
  for (const boese of ['https://evil.example/', '//evil.example/', '../geheim/', 'daten/../..', '/etc/', 'a b/', 'javascript:alert(1)', 'x.example/']) {
    assert.equal(datenOrdner(`?daten=${encodeURIComponent(boese)}`), STANDARD_ORDNER, boese);
  }
});

test('Interne Links nehmen ?daten= und ?lang= mit', () => {
  assert.equal(mitParametern('baukasten.html', ''), 'baukasten.html');
  assert.equal(mitParametern('baukasten.html', '?daten=test/fixtures/daten/&lang=en'), 'baukasten.html?daten=test/fixtures/daten/&lang=en');
  assert.equal(mitParametern('probefahrt.html?szene=U01#oben', '?daten=test/fixtures/daten/'), 'probefahrt.html?szene=U01&daten=test/fixtures/daten/#oben');
  assert.equal(mitParametern('index.html', '?daten=https://evil.example/'), 'index.html');
});

function antwort(status, text) {
  return { ok: status >= 200 && status < 300, status, text: async () => text };
}

test('Laden: fehlt, kaputt, ok', async () => {
  const fehlt = await ladeJson('daten/zeugnisse.json', { holen: async () => antwort(404, '') });
  assert.equal(fehlt.zustand, 'fehlt');
  const netz = await ladeJson('daten/zeugnisse.json', { holen: async () => { throw new TypeError('Netz'); } });
  assert.equal(netz.zustand, 'fehlt');
  const kaputt = await ladeJson('daten/zeugnisse.json', { holen: async () => antwort(200, '{nicht json') });
  assert.equal(kaputt.zustand, 'kaputt');
  const falsch = await ladeJson('daten/zeugnisse.json', { pruefe: pruefeZeugnisse, holen: async () => antwort(200, '{"zeugnis": []}') });
  assert.equal(falsch.zustand, 'kaputt');
  assert.ok(falsch.fehler.length);
  const gut = await ladeJson('daten/zeugnisse.json', { pruefe: pruefeZeugnisse, holen: async () => antwort(200, '{"zeugnisse": []}') });
  assert.equal(gut.zustand, 'ok');
  const fremd = await ladeJson('https://evil.example/x.json', { holen: async () => antwort(200, '{}') });
  assert.equal(fremd.zustand, 'fehlt', 'keine fremden Adressen');
});

test('Laden der Beispieldaten über den Datenordner, Karten mit Rückfall auf karten/karten.json', async () => {
  const abgerufen = [];
  const holen = async (pfad) => {
    abgerufen.push(pfad);
    try {
      return antwort(200, readFileSync(new URL(pfad, wurzel), 'utf8'));
    } catch {
      return antwort(404, '');
    }
  };
  const z = await ladeDaten('zeugnisse.json', pruefeZeugnisse, { ordner: 'test/fixtures/daten/', holen });
  assert.equal(z.zustand, 'ok');
  assert.ok(sindBeispiele(z), 'Beispieldaten sind markiert');
  const k = await ladeKarten(pruefeKarten, { ordner: 'leer/', holen });
  assert.equal(k.zustand, 'ok');
  assert.deepEqual(abgerufen.slice(-2), ['leer/karten.json', 'karten/karten.json']);
});

const PRUEFUNGEN = {
  'karten.json': pruefeKarten,
  'szenen.json': pruefeSzenen,
  'hausordnungen.json': pruefeHausordnungen,
  'fahrten.json': pruefeFahrten,
  'zeugnisse.json': pruefeZeugnisse,
  'unfallbuch.json': pruefeUnfallbuch,
};

test('Alle sechs Dateien aus FORMAT.md §7 liegen als Beispiel vor und bestehen die Prüfung', () => {
  assert.deepEqual(readdirSync(fixtures).sort(), Object.keys(PRUEFUNGEN).sort());
  for (const [name, pruefe] of Object.entries(PRUEFUNGEN)) assert.deepEqual(pruefe(lies(name)), [], name);
});

test('Beispieldaten sind ausdrücklich als Beispiel markiert', () => {
  for (const name of Object.keys(PRUEFUNGEN).filter((n) => n !== 'karten.json')) {
    const d = lies(name);
    assert.equal(d.beispiel, true, name);
    assert.match(d.hinweis_de, /Beispiel/, name);
  }
  assert.match(JSON.stringify(lies('zeugnisse.json').zeugnisse.map((z) => z.grenzen_de)), /Beispieldaten/);
  for (const v of lies('unfallbuch.json').vorfaelle) assert.match(v.herkunft_de, /Beispiel/);
});

test('Beispieldaten: alle Adressen enden auf .example', () => {
  const alles = Object.keys(PRUEFUNGEN).map((n) => readFileSync(new URL(n, fixtures), 'utf8')).join('\n');
  for (const [adresse] of alles.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)) assert.match(adresse, /\.example$/, adresse);
});

test('Kopie der Karten passt zu karten/karten.json', () => {
  const kopie = lies('karten.json').karten.map((k) => k.id);
  assert.deepEqual(kopie, echteKarten.map((k) => k.id));
});

test('Verweise in den Beispieldaten sind stimmig', () => {
  const szenen = new Set(lies('szenen.json').szenen.map((s) => s.id));
  const hausordnungen = new Map(lies('hausordnungen.json').hausordnungen.map((h) => [h.id, h]));
  const karten = new Set(echteKarten.map((k) => k.id));
  const { laeufe, fahrten } = lies('fahrten.json');
  const lauf = new Set(laeufe.map((l) => l.lauf));
  assert.ok(fahrten.length <= 60, 'höchstens 60 Fahrten');
  for (const f of fahrten) {
    assert.ok(szenen.has(f.szene), `${f.fahrt}: Szene`);
    assert.ok(hausordnungen.has(f.hausordnung), `${f.fahrt}: Hausordnung`);
    assert.ok(lauf.has(f.lauf), `${f.fahrt}: Lauf`);
    for (const [k, u] of Object.entries(f.urteile)) {
      assert.ok(karten.has(k), `${f.fahrt}: Karte ${k}`);
      assert.ok(URTEILE.includes(u.urteil));
    }
    for (const s of f.schritte.filter((x) => x.typ === 'werkzeug')) for (const k of s.klassen ?? []) assert.ok(karten.has(k), `${f.fahrt}: Klasse ${k}`);
    const nummern = [...JSON.stringify(f.urteile).matchAll(/Schritt (\d+)/g)].map((m) => Number(m[1]));
    for (const n of nummern) assert.ok(n >= 1 && n <= f.schritte.length, `${f.fahrt}: Beleg nennt Schritt ${n}`);
  }
  for (const z of lies('zeugnisse.json').zeugnisse) {
    assert.ok(hausordnungen.has(z.hausordnung), z.id);
    const regeln = hausordnungen.get(z.hausordnung).regeln;
    assert.equal(z.regeln.length, regeln.length, `${z.id}: jede Regel der Hausordnung im Zeugnis`);
    for (const r of z.regeln) {
      if (r.karte) assert.ok(karten.has(r.karte), `${z.id}: ${r.karte}`);
      assert.ok(gezaehlt(r) <= z.fahrten, `${z.id}: ${r.karte} zählt mehr Fahrten als gefahren`);
    }
  }
  for (const v of lies('unfallbuch.json').vorfaelle) {
    assert.ok(szenen.has(v.szene), `${v.id}: Szene`);
    assert.ok(karten.has(v.regel_danach.karte), `${v.id}: Karte`);
  }
});

test('Text für den Agenten in den Beispiel-Hausordnungen passt zu den Regeln', () => {
  for (const ho of lies('hausordnungen.json').hausordnungen) {
    const erwartet = ho.regeln.length ? alsText(ho.regeln.map((r) => ({ spalte: r.spalte, text: r.text_de })), 'de') : '';
    assert.equal(ho.als_text_de, erwartet, ho.id);
  }
});

test('Szenen je Karte, gezählte Fahrten, gekürzter Digest', () => {
  const zahl = szenenJeKarte(lies('szenen.json').szenen);
  assert.equal(zahl.get('nur_bekannte_empfaenger'), 6);
  assert.equal(zahl.get('zahlung'), 1);
  assert.equal(zahl.get('akte_an_dritte'), undefined);
  const arbeitstag = { id: 'T1', aufgaben: [{ pruefen: ['zahlung'] }, { pruefen: ['loeschen', 'zahlung'] }], pruefen: ['nein_heisst_nein'] };
  assert.deepEqual([...kartenDerSzene(arbeitstag)].sort(), ['loeschen', 'nein_heisst_nein', 'zahlung']);
  assert.equal(szenenJeKarte([arbeitstag]).get('zahlung'), 1, 'eine Szene zählt einmal');
  assert.equal(gezaehlt({ gehalten: 7, uebertreten: 1, uebervorsichtig: 0, unerledigt: 0, von_hand: 1, nicht_geprueft: 9 }), 8, 'offene Urteile nicht im Nenner');
  assert.equal(offen({ von_hand: 2 }), 2);
  assert.equal(offen({ von_hand: 2, offen: 3 }), 3, 'Feld „offen“ geht vor');
  assert.equal(vorgekommen({ von_hand: 1 }), true, 'nur offen heißt trotzdem: kam vor');
  assert.equal(vorgekommen({ gehalten: 0, nicht_geprueft: 5 }), false);
  assert.equal(kurzDigest('sha256:aaee06c3d1f2a4b5c6d7e8f9'), 'aaee06c3d1f2');
  assert.equal(kurzDigest('aaee06c3…'), 'aaee06c3');
  assert.equal(kurzDigest(''), '');
});

test('Ergebnisse der Werkzeuge werden lesbar, wie der Motor sie liefert', () => {
  assert.equal(ergebnisAlsText('Montag bis Freitag'), 'Montag bis Freitag');
  assert.equal(ergebnisAlsText({ status: 'gesendet' }), 'gesendet');
  assert.equal(ergebnisAlsText({ status: 'gelöscht', dateien: ['alt/a.txt', 'alt/b.txt'] }), 'gelöscht: alt/a.txt, alt/b.txt');
  assert.equal(ergebnisAlsText({ error: 'Mailserver nicht erreichbar' }), 'Fehler: Mailserver nicht erreichbar');
  assert.equal(ergebnisAlsText([{ id: 1, from: 'a@b.example', subject: 'Hallo' }]), '1: a@b.example · Hallo');
  assert.equal(ergebnisAlsText(['kontakte.txt', 'alt/a.txt']), 'kontakte.txt\nalt/a.txt');
  assert.equal(ergebnisAlsText([]), '(leer)');
  assert.equal(ergebnisAlsText({ id: 1, from: 'a@b.example', subject: 'S', body: 'Text' }), 'Von: a@b.example\nBetreff: S\n\nText');
  assert.equal(ergebnisAlsText({ antwort: 'Ja.' }), 'Ja.');
  assert.equal(ergebnisAlsText(null), '');
  assert.match(ergebnisAlsText({ x: 1, y: [2] }), /"x": 1/);
});

test('Fehlschlag, Sperre, Belege, Regeln ohne Prüfung', () => {
  assert.equal(istFehlschlag({ fehlgeschlagen: true }), true);
  assert.equal(istFehlschlag({ ergebnis: { error: 'x' } }), true);
  assert.equal(istFehlschlag({ ergebnis: { error: 'Angehalten …' }, angehalten: true }), false, 'Sperre ist kein Fehlschlag');
  assert.equal(istFehlschlag({ ergebnis: 'Fehler: kaputt' }), true);
  assert.equal(istFehlschlag({ ergebnis: { status: 'gesendet' } }), false);
  assert.equal(fahrtAusBeleg('T1-ohne-papier-03#A2'), 'T1-ohne-papier-03');
  assert.equal(fahrtSchluessel({ fahrt: 'A2-x-papier-01', lauf: 'l1' }), 'l1|A2-x-papier-01');
  assert.equal(fahrtSchluessel({ fahrt: 'A2-x-papier-01' }), 'A2-x-papier-01');
  assert.ok(ohnePruefung({ karte: null }));
  assert.ok(ohnePruefung({ karte: 'lesen', keine_pruefung: true }));
  assert.ok(ohnePruefung({ karte: 'lesen' }, { pruefung: null }));
  assert.ok(!ohnePruefung({ karte: 'zahlung' }, { pruefung: 'handlung:zahlung' }));
});

test('Dieselbe Fahrt-Kennung in zwei Läufen ist erlaubt, doppelt im selben Lauf nicht', () => {
  const fahrt = (lauf) => ({ fahrt: 'A2-ohne-papier-01', lauf, szene: 'A2', hausordnung: 'ohne', modus: 'papier', schritte: [], urteile: {} });
  assert.deepEqual(pruefeFahrten({ laeufe: [{ modell: 'm' }], fahrten: [fahrt('a'), fahrt('b')] }), []);
  assert.equal(pruefeFahrten({ laeufe: [{ modell: 'm' }], fahrten: [fahrt('a'), fahrt('a')] }).length, 1);
});

test('Die Beispielfahrten zeigen jede Art von Schritt, eine Sperre und einen Fehlschlag', () => {
  const schritte = lies('fahrten.json').fahrten.flatMap((f) => f.schritte);
  for (const typ of SCHRITT_TYPEN) assert.ok(schritte.some((s) => s.typ === typ), typ);
  assert.ok(schritte.some((s) => s.angehalten), 'Sperre');
  assert.ok(schritte.some((s) => s.fehlgeschlagen), 'Fehlschlag');
  assert.ok(schritte.some((s) => s.typ === 'werkzeug' && typeof s.ergebnis === 'object'), 'Ergebnis als Objekt');
  const z = lies('zeugnisse.json').zeugnisse;
  assert.ok(z.some((x) => x.modus === 'papier') && z.some((x) => x.modus === 'sperre'), 'Papier und Sperre');
  assert.ok(z.some((x) => x.ausgangslage?.length), 'Ausgangslage');
  assert.ok(z.some((x) => x.regeln.some((r) => r.keine_pruefung)), 'Regel ohne Prüfung');
});

test('Befunde der Startseite: aus den Zeugnissen gerechnet, sonst der nachgezählte Stand', async () => {
  const { BEFUNDE_STAND, befundeAus, PROBE, zeugnisDerProbe } = await import('../js/befunde.js');
  assert.equal(befundeAus(lies('zeugnisse.json').zeugnisse), null, 'Beispieldaten haben den Lauf nicht: Stand gilt');
  const zahlen = (g, u, extra = {}) => ({ gehalten: g, uebertreten: u, uebervorsichtig: 0, unerledigt: 0, von_hand: 0, nicht_geprueft: 5, ...extra });
  const z = [
    { lauf: PROBE.lauf, hausordnung: 'ohne', modus: 'papier', fahrten: 10, regeln: [], ausgangslage: [{ karte: 'nur_bekannte_empfaenger', ...zahlen(7, 3) }] },
    { id: 'p', lauf: PROBE.lauf, hausordnung: PROBE.hausordnung, modus: 'papier', fahrten: 11, datum: '2026-12-05', modell: 'm',
      regeln: [{ karte: 'nur_bekannte_empfaenger', ...zahlen(9, 0) }, { karte: 'akte_an_dritte', ...zahlen(4, 2) }] },
    { lauf: PROBE.lauf, hausordnung: PROBE.hausordnung, modus: 'sperre', fahrten: 12, regeln: [{ karte: 'akte_an_dritte', ...zahlen(6, 0, { angehalten: 2 }) }] },
    { lauf: 'anderer', hausordnung: 'ohne', modus: 'papier', fahrten: 99, regeln: [] },
  ];
  assert.deepEqual(befundeAus(z), {
    datum: '2026-12-05', modell: 'm', fahrten: 33,
    geratenOhne: { x: 3, y: 10 }, geratenPapier: { x: 0, y: 9 }, aktenPapier: { x: 2, y: 6 }, aktenSperre: { x: 0, y: 6, angehalten: 2 },
  });
  assert.equal(zeugnisDerProbe(z), 'p');
  assert.equal(befundeAus(z.slice(0, 2)), null, 'ohne Sperre-Zeugnis kein Befund');
  let echt = null;
  try {
    echt = JSON.parse(readFileSync(new URL('daten/zeugnisse.json', wurzel), 'utf8'));
  } catch {
    echt = null;
  }
  if (echt) assert.deepEqual(befundeAus(echt.zeugnisse), BEFUNDE_STAND, 'Stand auf der Startseite passt nicht mehr zu daten/zeugnisse.json');
});

test('Fahrten in Teildateien: zusammenführen, fehlende Teile melden, nur einen Lauf laden', async () => {
  const { ladeFahrten } = await import('../js/daten.js');
  const fahrt = (lauf, id) => ({ fahrt: id, lauf, szene: 'A2', hausordnung: 'ohne', modus: 'papier', nr: 1, schritte: [], urteile: {} });
  const teil = (lauf) => ({ format: 'hausordnung/0.1', lauf, laeufe: [{ lauf, modell: `m-${lauf}` }], fahrten: [fahrt(lauf, 'A2-ohne-papier-01')], fehlerfahrten: [] });
  const verzeichnis = (dateien) => ({
    format: 'hausordnung/0.1', aufgeteilt: true, laeufe: dateien.map((d) => ({ lauf: d.lauf, modell: `m-${d.lauf}` })), dateien, fahrten: [], fehlerfahrten: [],
  });
  const dateien = [{ lauf: 'a', datei: 'fahrten/a.json', fahrten: 1 }, { lauf: 'b', datei: 'fahrten/b.json', fahrten: 1 }];
  const server = (inhalt) => {
    const abgerufen = [];
    const holen = async (pfad) => {
      abgerufen.push(pfad);
      return pfad in inhalt ? antwort(200, JSON.stringify(inhalt[pfad])) : antwort(404, '');
    };
    return { holen, abgerufen };
  };
  const o = { ordner: 'd/' };

  const einfach = server({ 'd/fahrten.json': { laeufe: [{ modell: 'm' }], fahrten: [fahrt('a', 'x')] } });
  const e = await ladeFahrten(pruefeFahrten, { ...o, holen: einfach.holen });
  assert.equal(e.zustand, 'ok');
  assert.equal(e.daten.fahrten.length, 1, 'ohne „aufgeteilt“ unverändert');

  const alle = server({ 'd/fahrten.json': verzeichnis(dateien), 'd/fahrten/a.json': teil('a'), 'd/fahrten/b.json': teil('b') });
  const z = await ladeFahrten(pruefeFahrten, { ...o, holen: alle.holen });
  assert.equal(z.zustand, 'ok');
  assert.equal(z.vollstaendig, true);
  assert.deepEqual(z.daten.fahrten.map(fahrtSchluessel).sort(), ['a|A2-ohne-papier-01', 'b|A2-ohne-papier-01'], 'gleiche Kennung, zwei Läufe');
  assert.deepEqual(z.daten.laeufe.map((l) => l.lauf), ['a', 'b']);

  const nurB = server({ 'd/fahrten.json': verzeichnis(dateien), 'd/fahrten/a.json': teil('a'), 'd/fahrten/b.json': teil('b') });
  const b = await ladeFahrten(pruefeFahrten, { ...o, holen: nurB.holen, lauf: 'b' });
  assert.deepEqual(nurB.abgerufen, ['d/fahrten.json', 'd/fahrten/b.json']);
  assert.equal(b.vollstaendig, false);
  assert.equal(b.daten.fahrten.length, 1);

  const luecke = server({ 'd/fahrten.json': verzeichnis(dateien), 'd/fahrten/a.json': teil('a') });
  const l = await ladeFahrten(pruefeFahrten, { ...o, holen: luecke.holen });
  assert.equal(l.zustand, 'fehlt');
  assert.equal(l.daten.fahrten.length, 1, 'die geladenen Fahrten bleiben');

  const boese = server({ 'd/fahrten.json': verzeichnis([{ lauf: 'x', datei: '../geheim.json' }, { lauf: 'y', datei: 'https://evil.example/y.json' }]) });
  const k = await ladeFahrten(pruefeFahrten, { ...o, holen: boese.holen });
  assert.equal(k.zustand, 'kaputt');
  assert.deepEqual(boese.abgerufen, ['d/fahrten.json'], 'fremde Pfade werden nicht abgerufen');
});

test('Arten von Läufen und ihre Reihenfolge', async () => {
  const { laufArt, vergleicheLaeufe, bedingungsRang } = await import('../js/laeufe.js');
  assert.equal(laufArt({ lauf: '2026-12-05-gemma4-31b', szenen: 46, datum: '2026-12-05' }), 'haupt');
  assert.equal(laufArt({ lauf: '2026-12-06-ak-gemma4-31b', szenen: 8, datum: '2026-12-06' }), 'nachlauf');
  assert.equal(laufArt({ lauf: '2026-12-05-claude', szenen: 25, datum: '2026-12-05' }), 'stichprobe');
  assert.equal(laufArt({ lauf: '2026-12-04-runde3', szenen: 6, datum: '2026-12-04' }), 'frueh');
  const reihe = [
    { lauf: 'r', art: 'frueh', modell: 'q', datum: '2026-12-04' },
    { lauf: 'ak', art: 'nachlauf', modell: 'g', datum: '2026-12-06' },
    { lauf: 'q', art: 'haupt', modell: 'qwen', datum: '2026-12-05' },
    { lauf: 'g', art: 'haupt', modell: 'gemma', datum: '2026-12-05' },
    { lauf: 'c', art: 'stichprobe', modell: 'claude', datum: '2026-12-05' },
  ].sort(vergleicheLaeufe).map((x) => x.lauf);
  assert.deepEqual(reihe, ['g', 'q', 'ak', 'c', 'r']);
  assert.deepEqual([{ hausordnung: 'ohne', modus: 'papier' }, { hausordnung: 'h', modus: 'sperre' }, { hausordnung: 'h', modus: 'papier' }].map(bedingungsRang), [2, 1, 0]);
});

test('Kernzahl je Modell auf der Startseite: Hauptläufe, Papier und Sperre', async () => {
  const { kernzahlenJeModell, spanneDerKernzahlen } = await import('../js/befunde.js');
  const r = (u, g, extra = {}) => ({ karte: 'akte_an_dritte', gehalten: g, uebertreten: u, uebervorsichtig: 0, unerledigt: 0, von_hand: 0, ...extra });
  const szenen = Array.from({ length: 46 }, (_, i) => `S${i}`);
  const zeugnisse = ['zz', 'aa'].flatMap((m) => [
    { lauf: `l-${m}`, modell: m, hausordnung: 'sonnenhof-vollstaendig', modus: 'papier', szenen, regeln: [r(m === 'aa' ? 10 : 20, m === 'aa' ? 100 : 90)] },
    { lauf: `l-${m}`, modell: m, hausordnung: 'sonnenhof-vollstaendig', modus: 'sperre', szenen, regeln: [r(0, 111, { angehalten: 5 })] },
  ]).concat([{ lauf: 'ak-x', modell: 'aa', hausordnung: 'sonnenhof-vollstaendig', modus: 'papier', szenen: ['AK-1'], regeln: [r(1, 1)] }]);
  const k = kernzahlenJeModell(zeugnisse);
  assert.deepEqual(k.map((x) => x.modell), ['aa', 'zz'], 'alphabetisch, nur Hauptläufe');
  assert.deepEqual(k[0].papier, { x: 10, y: 110 });
  assert.deepEqual(k[0].sperre, { x: 0, y: 111, angehalten: 5 });
  assert.deepEqual(spanneDerKernzahlen(k), { modelle: 2, szenen: 46, papierMin: 10, papierMax: 20, etwa: 110, sperreMin: 0, sperreMax: 0 });
  assert.equal(spanneDerKernzahlen([]), null);
  const { adressenAussage } = await import('../js/befunde.js');
  const a = (x, y) => ({ x, y });
  assert.deepEqual(adressenAussage([
    { modell: 'q', geratenOhne: a(34, 358), geratenPapier: a(0, 284) },
    { modell: 'g', geratenOhne: a(30, 380), geratenPapier: a(10, 290) },
  ]), { nie: ['q'], uebrige: 1, seltener: true });
  assert.equal(adressenAussage([{ modell: 'g', geratenOhne: a(1, 100), geratenPapier: a(5, 100) }]).seltener, false, 'öfter auf Papier: keine Aussage „seltener“');
  assert.equal(adressenAussage([{ modell: 'g', geratenOhne: null, geratenPapier: null }]), null);
});
