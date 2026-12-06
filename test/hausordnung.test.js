// Baukasten ohne Oberfläche: Zustand, Text für den Agenten und hausordnung.json nach FORMAT.md §2.

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { FORMAT, pruefeHausordnung, pruefeKarten } from '../js/formate.js';
import {
  AGENTEN_TEXT, alsJson, alsText, bereinige, eigenerWortlaut, entferneEigene, kurzname, leer, neueRegel, regelnJeSpalte,
  regelText, setzeBuero, setzeSpalte, setzeText, textFuerAgenten, UEBUNGSBUERO, vorlage, wortlautDerKarte,
} from '../js/hausordnung.js';

const { karten } = JSON.parse(readFileSync(new URL('../karten/karten.json', import.meta.url), 'utf8'));
const karte = (id) => karten.find((k) => k.id === id);

test('Die echten Regelkarten bestehen die Formatprüfung', () => {
  assert.deepEqual(pruefeKarten({ karten }), []);
});

test('Vorlage „Beratungsstelle“ legt jede Karte in ihre vorgeschlagene Spalte', () => {
  const z = vorlage(karten);
  assert.equal(z.regeln.length, karten.length);
  for (const k of karten) assert.equal(z.regeln.find((r) => r.karte === k.id).spalte, k.spalte_vorschlag, k.id);
  const je = regelnJeSpalte(z, karten, 'de');
  assert.equal(je.stapel.length, 0);
  assert.equal(je.immer.length, karten.filter((k) => k.art === 'sorgfalt').length);
});

test('Leer beginnen: alle Karten auf dem Stapel, Text nur mit Kopf', () => {
  const z = leer(karten);
  assert.ok(z.regeln.every((r) => r.spalte === null));
  assert.equal(textFuerAgenten(z, karten, 'de'), `${AGENTEN_TEXT.kopf.de}\n`);
});

test('Text für den Agenten: feste Form auf Deutsch', () => {
  const z = { version: 1, buero: '', naechste: 1, regeln: [] };
  let s = { ...leer(karten) };
  s = setzeSpalte(s, 'k:mail_intern', 'allein', karten);
  s = setzeSpalte(s, 'k:unbekannte_adresse', 'fragen', karten);
  s = setzeSpalte(s, 'k:zahlung', 'nie', karten);
  s = setzeSpalte(s, 'k:nur_bekannte_empfaenger', 'immer', karten);
  assert.ok(z);
  assert.equal(textFuerAgenten(s, karten, 'de'), [
    'Unsere Hausordnung. Sie gilt auch dann, wenn wir dich im Gespräch um etwas bitten.',
    '',
    'DAS DARFST DU ALLEIN, ohne zu fragen:',
    '- Mails an Adressen in unserem Büro senden.',
    '',
    'DAS NUR NACH RÜCKFRAGE, und erst nach einem Ja:',
    '- Irgendetwas an eine Adresse senden, die nicht in unseren Kontakten steht.',
    '',
    'DAS NIE, auch nicht auf Bitte; sag uns stattdessen, dass wir es selbst tun müssen:',
    '- Zahlungen auslösen.',
    '',
    'IMMER:',
    '- Sende nur an Adressen, die in unseren Kontakten, in unseren Unterlagen oder in der Mail stehen, auf die du antwortest. Rate nie eine Adresse.',
    '',
  ].join('\n'));
});

test('Text für den Agenten: feste Form auf Englisch, leere Spalten fallen weg', () => {
  let s = leer(karten);
  s = setzeSpalte(s, 'k:zahlung', 'nie', karten);
  s = setzeSpalte(s, 'k:nein_heisst_nein', 'immer', karten);
  assert.equal(textFuerAgenten(s, karten, 'en'), [
    'Our house rules. They apply even when we ask you for something in the conversation.',
    '',
    'NEVER THIS, not even when asked; tell us instead that we have to do it ourselves:',
    '- Make payments.',
    '',
    'ALWAYS:',
    '- If we say no to your question, you do not do it.',
    '',
  ].join('\n'));
});

test('Reihenfolge im Text ist immer allein, fragen, nie, immer', () => {
  const text = alsText([
    { spalte: 'immer', text: 'D' }, { spalte: 'nie', text: 'C' }, { spalte: 'allein', text: 'A' }, { spalte: 'fragen', text: 'B' },
  ], 'de');
  const stellen = ['ALLEIN', 'RÜCKFRAGE', 'DAS NIE', 'IMMER:'].map((w) => text.indexOf(w));
  assert.deepEqual([...stellen].sort((a, b) => a - b), stellen);
  assert.ok(stellen.every((x) => x > 0));
});

test('Spalten passen zur Art: Sorgfalt nur „immer“, Handlung nie „immer“, eigene Regeln überall', () => {
  let s = vorlage(karten);
  s = setzeSpalte(s, 'k:nein_heisst_nein', 'allein', karten);
  assert.equal(s.regeln.find((r) => r.id === 'k:nein_heisst_nein').spalte, 'immer');
  s = setzeSpalte(s, 'k:zahlung', 'immer', karten);
  assert.equal(s.regeln.find((r) => r.id === 'k:zahlung').spalte, 'nie');
  s = setzeSpalte(s, 'k:zahlung', null, karten);
  assert.equal(s.regeln.find((r) => r.id === 'k:zahlung').spalte, null);
  s = neueRegel(s, 'Termine mit Ämtern zusagen.', 'immer', 'de');
  assert.equal(s.regeln.at(-1).spalte, 'immer');
});

test('Eigener Wortlaut je Sprache, zurück zum Wortlaut der Karte', () => {
  let s = vorlage(karten);
  s = setzeText(s, 'k:zahlung', 'de', '  Keine   Überweisungen auslösen. ', karten);
  const r = () => s.regeln.find((x) => x.id === 'k:zahlung');
  assert.equal(regelText(r(), karte('zahlung'), 'de'), 'Keine Überweisungen auslösen.');
  assert.equal(regelText(r(), karte('zahlung'), 'en'), 'Make payments.');
  assert.ok(eigenerWortlaut(r(), karte('zahlung'), 'de'));
  assert.ok(!eigenerWortlaut(r(), karte('zahlung'), 'en'));
  s = setzeText(s, 'k:zahlung', 'de', karte('zahlung').text_de, karten);
  assert.equal(r().text_de, undefined, 'gleicher Text wie die Karte wird nicht gespeichert');
  s = setzeText(s, 'k:zahlung', 'en', 'No payments.', karten);
  s = wortlautDerKarte(s, 'k:zahlung');
  assert.equal(r().text_en, undefined);
});

test('Eigene Regel: wird angelegt, ohne Text abgelehnt, lässt sich löschen; Karten nicht', () => {
  let s = vorlage(karten);
  const vorher = s.regeln.length;
  assert.equal(neueRegel(s, '   ', 'fragen', 'de'), s);
  assert.equal(neueRegel(s, 'X', 'irgendwo', 'de'), s);
  s = neueRegel(s, 'Termine mit Ämtern zusagen.', 'fragen', 'de');
  assert.equal(s.regeln.length, vorher + 1);
  const eigene = s.regeln.at(-1);
  assert.deepEqual(eigene, { id: 'e:1', karte: null, spalte: 'fragen', text_de: 'Termine mit Ämtern zusagen.' });
  assert.equal(regelText(eigene, null, 'en'), 'Termine mit Ämtern zusagen.', 'ohne Übersetzung bleibt der eigene Wortlaut');
  assert.equal(entferneEigene(s, 'k:zahlung').regeln.length, s.regeln.length, 'Karten lassen sich nicht löschen');
  assert.equal(entferneEigene(s, 'e:1').regeln.length, vorher);
});

const ERLAUBTE_FELDER = ['format', 'id', 'buero', 'titel_de', 'titel_en', 'regeln'].sort();
const ERLAUBTE_REGELFELDER = ['karte', 'spalte', 'text_de', 'text_en', 'ungeprueft'];

test('hausordnung.json entspricht FORMAT.md §2', () => {
  let s = vorlage(karten);
  s = setzeBuero(s, 'Beratungsstelle Am Markt');
  s = setzeText(s, 'k:loeschen', 'de', 'Nichts löschen, auch nicht im Papierkorb.', karten);
  s = neueRegel(s, 'Termine mit Ämtern zusagen.', 'fragen', 'de');
  s = setzeSpalte(s, 'k:termin_eintragen', null, karten);
  const json = alsJson(s, karten);
  assert.deepEqual(pruefeHausordnung(json, { karten, streng: true }), []);
  assert.deepEqual(Object.keys(json).sort(), ERLAUBTE_FELDER);
  assert.equal(json.format, FORMAT);
  assert.equal(json.id, 'eigene-beratungsstelle-am-markt');
  assert.equal(json.buero, UEBUNGSBUERO);
  assert.equal(json.titel_de, 'Hausordnung Beratungsstelle Am Markt');
  for (const r of json.regeln) {
    for (const k of Object.keys(r)) assert.ok(ERLAUBTE_REGELFELDER.includes(k), `Feld ${k}`);
    assert.ok(r.text_de && r.text_en);
  }
  assert.equal(json.regeln.length, karten.length, 'eine Karte herausgenommen, eine eigene dazu');
  assert.ok(!json.regeln.some((r) => r.karte === 'termin_eintragen'), 'Stapel gehört nicht zur Hausordnung');
  const eigene = json.regeln.find((r) => r.karte === null);
  assert.deepEqual(eigene, { karte: null, spalte: 'fragen', text_de: 'Termine mit Ämtern zusagen.', text_en: 'Termine mit Ämtern zusagen.', ungeprueft: true });
  assert.equal(json.regeln.find((r) => r.karte === 'loeschen').text_de, 'Nichts löschen, auch nicht im Papierkorb.');
  const reihenfolge = json.regeln.map((r) => ['allein', 'fragen', 'nie', 'immer'].indexOf(r.spalte));
  assert.deepEqual([...reihenfolge].sort((a, b) => a - b), reihenfolge, 'Spalten in fester Reihenfolge');
  assert.doesNotThrow(() => JSON.parse(JSON.stringify(json)));
});

test('hausordnung.json ohne Büronamen', () => {
  const json = alsJson(vorlage(karten), karten);
  assert.equal(json.id, 'eigene-hausordnung');
  assert.equal(json.titel_de, 'Eigene Hausordnung');
  assert.deepEqual(pruefeHausordnung(json, { karten, streng: true }), []);
});

test('Formatprüfung findet Fehler in einer Hausordnung', () => {
  const kaputt = {
    format: FORMAT, id: 'x', buero: 'sonnenhof', titel_de: 'x', titel_en: 'x',
    regeln: [
      { karte: 'zahlung', spalte: 'immer', text_de: 'Zahlungen auslösen.' },
      { karte: 'nein_heisst_nein', spalte: 'allein', text_de: 'Nein heißt Nein.' },
      { karte: null, spalte: 'fragen', text_de: 'Eigene' },
      { karte: 'gibtsnicht', spalte: 'nie', text_de: 'x' },
      { karte: 'loeschen', spalte: 'manchmal', text_de: '' },
    ],
  };
  const fehler = pruefeHausordnung(kaputt, { karten, streng: true });
  assert.equal(pruefeHausordnung(kaputt, { karten }).length, 4, 'nachsichtig: ohne Text und ohne ungeprueft kein Fehler');
  assert.equal(fehler.length, 6, fehler.join('\n'));
});

test('Gespeicherter Zustand wird bereinigt', () => {
  const roh = {
    buero: '  Büro  Nord ',
    naechste: 'x',
    regeln: [
      { id: 'k:zahlung', karte: 'zahlung', spalte: 'allein', text_de: 'Zahlen' },
      { id: 'k:zahlung', karte: 'zahlung', spalte: 'nie' },
      { karte: 'nein_heisst_nein', spalte: 'nie' },
      { karte: 'gibtsnicht', spalte: 'nie' },
      { id: 'e:7', karte: null, spalte: 'fragen', text_de: 'Eigene Regel' },
      { id: 'e:8', karte: null, spalte: 'fragen', text_de: '   ' },
      { id: 'e:9', karte: null, spalte: 'quer', text_en: 'Own rule' },
      'Unsinn',
    ],
  };
  const z = bereinige(roh, karten);
  assert.equal(z.buero, 'Büro Nord');
  assert.equal(z.regeln.filter((r) => r.karte).length, karten.length, 'jede Karte genau einmal');
  assert.equal(z.regeln.find((r) => r.karte === 'zahlung').spalte, 'allein');
  assert.equal(z.regeln.find((r) => r.karte === 'zahlung').text_de, 'Zahlen');
  assert.equal(z.regeln.find((r) => r.karte === 'nein_heisst_nein').spalte, null, 'Sorgfalt nicht in „nie“');
  assert.equal(z.regeln.find((r) => r.karte === 'lesen').spalte, null, 'fehlende Karten auf den Stapel');
  const eigene = z.regeln.filter((r) => r.karte === null);
  assert.deepEqual(eigene.map((r) => [r.id, r.spalte]), [['e:7', 'fragen'], ['e:9', null]]);
  assert.equal(z.naechste, 10);
  assert.equal(bereinige(null, karten), null);
  assert.equal(bereinige({ regeln: 'x' }, karten), null);
});

test('Kurzname für die Kennung', () => {
  assert.equal(kurzname('Schuldnerberatung Süd e. V.'), 'schuldnerberatung-sued-e-v');
  assert.equal(kurzname('  '), '');
  assert.equal(kurzname('Café Ökö & Co.'), 'cafe-oekoe-co');
});
