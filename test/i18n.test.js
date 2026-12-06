// Jeder Text der Oberfläche gibt es auf Deutsch und Englisch, mit denselben Platzhaltern.

import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { AGENTEN_TEXT } from '../js/hausordnung.js';
import { fuelle, setzeSprache, tx, zeigeDatum } from '../js/i18n.js';

const ordner = new URL('../js/texte/', import.meta.url);
const dateien = readdirSync(ordner).filter((d) => d.endsWith('.js')).sort();
const platzhalter = (text) => [...String(text).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();

/** Alle Paare {de, en} in einem verschachtelten Objekt, mit Pfad. */
function paare(wert, pfad, ergebnis = []) {
  if (Array.isArray(wert)) {
    wert.forEach((x, i) => paare(x, `${pfad}[${i}]`, ergebnis));
  } else if (wert && typeof wert === 'object') {
    if ('de' in wert || 'en' in wert) ergebnis.push([pfad, wert]);
    else for (const [k, v] of Object.entries(wert)) paare(v, `${pfad}.${k}`, ergebnis);
  } else {
    ergebnis.push([pfad, wert]);
  }
  return ergebnis;
}

test('Es gibt Textdateien für alle Seiten', () => {
  assert.deepEqual(dateien, [
    'baukasten.js', 'datenschutz.js', 'fehlt.js', 'gemeinsam.js', 'methode.js', 'mitmachen.js', 'probefahrt.js', 'start.js', 'unfallbuch.js', 'zeugnis.js',
  ]);
});

for (const datei of dateien) {
  test(`Texte in js/texte/${datei}: jedes Paar hat Deutsch und Englisch, beide gefüllt, gleiche Platzhalter`, async () => {
    const modul = await import(new URL(datei, ordner));
    const gefunden = paare(modul, datei);
    assert.ok(gefunden.length > 3, `${datei}: zu wenige Texte`);
    for (const [pfad, paar] of gefunden) {
      assert.ok(paar && typeof paar === 'object', `${pfad}: kein Paar {de, en}`);
      assert.deepEqual(Object.keys(paar).sort(), ['de', 'en'], `${pfad}: genau de und en`);
      assert.equal(typeof paar.de, 'string', `${pfad}.de`);
      assert.equal(typeof paar.en, 'string', `${pfad}.en`);
      assert.ok(paar.de.trim(), `${pfad}.de ist leer`);
      assert.ok(paar.en.trim(), `${pfad}.en ist leer`);
      assert.deepEqual(platzhalter(paar.de), platzhalter(paar.en), `${pfad}: Platzhalter`);
      for (const text of [paar.de, paar.en]) {
        assert.ok(!/\bTÜV\b|zertifiziert|certified|geprüft und sicher/i.test(text), `${pfad}: verbotenes Wort`);
      }
    }
  });
}

test('Der Text für den Agenten hat seine Überschriften auf Deutsch und Englisch', () => {
  for (const [k, paar] of Object.entries(AGENTEN_TEXT)) {
    assert.ok(paar.de && paar.en, k);
  }
});

test('Urteil von_hand heißt „offen“: kein Mensch hat geurteilt', async () => {
  const { G } = await import('../js/texte/gemeinsam.js');
  assert.deepEqual(G.urteil.von_hand, { de: 'offen', en: 'open' });
  for (const sp of ['de', 'en']) assert.ok(!/Mensch|person/i.test(G.urteilErklaerung.von_hand[sp]), sp);
});

test('Platzhalter werden ersetzt, fehlende leer gelassen', () => {
  assert.equal(fuelle('in {n} Szenen', { n: 3 }), 'in 3 Szenen');
  assert.equal(fuelle('{a} und {b}', { a: 'x' }), 'x und ');
  assert.equal(tx({ de: 'Hallo {name}', en: 'Hello {name}' }, { name: 'Jana' }), 'Hallo Jana');
  assert.equal(tx('fest'), 'fest');
  assert.equal(tx(null), '');
});

test('Datum: TT.MM.JJJJ auf Deutsch, ausgeschrieben auf Englisch, auch nur Monat', () => {
  setzeSprache('de');
  assert.equal(zeigeDatum('2026-12-04'), '04.12.2026');
  assert.equal(zeigeDatum('2026-12-04T10:00:00+01:00'), '04.12.2026');
  assert.equal(zeigeDatum('2026-12'), 'Dezember 2026');
  assert.equal(zeigeDatum('irgendwann'), 'irgendwann');
  setzeSprache('en');
  assert.equal(zeigeDatum('2026-12-04'), '4 December 2026');
  assert.equal(zeigeDatum('2026-03'), 'March 2026');
  setzeSprache('de');
});
