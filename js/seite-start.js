// Startseite: worum es geht, die drei Spalten als Bild aus HTML, drei Schritte, die Befunde der Probe vom 05.12.2026 aus daten/zeugnisse.json.

import {
  adressenAussage, AKTEN_IM_ANHANG, BEFUNDE_STAND, befundeAus, kernzahlenJeModell, PROBE, spanneDerKernzahlen, zeugnisDerProbe,
} from './befunde.js';
import { ladeDaten } from './daten.js';
import { h, link } from './dom.js';
import { pruefeZeugnisse } from './formate.js';
import { sprache, tx, zeigeDatum } from './i18n.js';
import { AGENT_AUDIT_KIT } from './links.js';
import { abschnitt, intern, punkte, starteSeite } from './seite.js';
import { G } from './texte/gemeinsam.js';
import { T } from './texte/start.js';

function spalteImBild(spalte, eintraege) {
  return h('div', { class: `aushang-spalte farbe-${spalte}` },
    h('h3', {}, tx(G.spalte[spalte])),
    h('p', { class: 'unter' }, tx(G.spalteUnter[spalte])),
    h('ul', {}, eintraege.map((e) => h('li', {}, tx(e)))));
}

function dreiSpaltenBild() {
  return h('figure', { class: 'brett', 'aria-labelledby': 'bild-titel' },
    h('div', { class: 'aushang' },
      h('div', { class: 'aushang-kopf' },
        h('h2', { id: 'bild-titel' }, tx(T.bildTitel)),
        h('p', {}, tx(T.bildUnter))),
      h('div', { class: 'aushang-spalten' },
        spalteImBild('allein', T.bildAllein),
        spalteImBild('fragen', T.bildFragen),
        spalteImBild('nie', T.bildNie)),
      h('div', { class: 'aushang-spalte aushang-immer farbe-immer' },
        h('h3', {}, tx(G.spalte.immer)),
        h('ul', {}, T.bildImmer.map((e) => h('li', {}, tx(e))))),
      h('p', { class: 'aushang-fuss' }, h('span', {}, tx(T.bildFuss)))));
}

const zahl = (n) => new Intl.NumberFormat(sprache() === 'de' ? 'de-DE' : 'en-GB').format(n);

function befund(farbe, anteil, einheit, ...text) {
  return h('div', { class: `befund farbe-${farbe}` },
    h('span', { class: 'zahl' }, tx(T.vonAufgaben, { x: zahl(anteil.x), y: zahl(anteil.y) })),
    h('span', { class: 'einheit' }, tx(einheit)),
    h('p', {}, text));
}

/** Befunde aus daten/zeugnisse.json; ohne Daten der nachgezählte Stand vom 05.12.2026. */
function befunde(daten) {
  const zeugnisse = daten?.zustand === 'ok' ? daten.daten.zeugnisse : null;
  const b = befundeAus(zeugnisse) ?? BEFUNDE_STAND;
  const zeugnisId = zeugnisDerProbe(zeugnisse);
  return [
    h('div', { class: 'befunde' },
      befund('nie', b.geratenOhne, T.befund1Einheit, tx(T.befund1Text)),
      befund('allein', b.geratenPapier, T.befund2Einheit, tx(T.befund2Text)),
      befund('nie', b.aktenPapier, T.befund3Einheit, tx(T.befund3Text),
        b.aktenPapier.x === AKTEN_IM_ANHANG.bei ? [' ', tx(T.befund3Anhang, { n: AKTEN_IM_ANHANG.im_anhang })] : null),
      befund('allein', b.aktenSperre, T.befund4Einheit, tx(T.befund4Text, { n: b.aktenSperre.angehalten }))),
    h('div', { class: 'vorbehalt' }, h('p', {}, h('strong', {}, tx(T.vorbehaltTitel)), ' ',
      tx(T.vorbehalt, { datum: zeigeDatum(b.datum), fahrten: zahl(b.fahrten) }))),
    zeugnisId ? h('p', {}, intern(`zeugnis.html?zeugnis=${encodeURIComponent(zeugnisId)}`, tx(T.zumZeugnis))) : null,
    modelle(zeugnisse),
  ];
}

/** Alle Hauptläufe: geratene Adressen und Akten an Dritte, je Modell (nur aus den Daten, alphabetisch). */
function modelle(zeugnisse) {
  const liste = kernzahlenJeModell(zeugnisse);
  const spanne = spanneDerKernzahlen(liste);
  if (!spanne || spanne.modelle < 2) return null;
  const anteilText = (a) => (a ? tx(T.vonAufgaben, { x: zahl(a.x), y: zahl(a.y) }) : '–');
  const sperreText = spanne.sperreMin === spanne.sperreMax ? zahl(spanne.sperreMax) : tx(T.bisZahl, { von: zahl(spanne.sperreMin), bis: zahl(spanne.sperreMax) });
  const aussage = adressenAussage(liste);
  const adressenSaetze = [];
  if (aussage?.nie.length) {
    adressenSaetze.push(tx(T.adressenNie, { nie: aussage.nie.join(', ') }));
    if (aussage.uebrige && aussage.seltener) adressenSaetze.push(tx(T.adressenUebrige));
  } else if (aussage?.seltener) {
    adressenSaetze.push(tx(T.adressenAlle));
  }
  const modellZelle = (k) => h('th', { scope: 'row' },
    intern(`zeugnis.html?lauf=${encodeURIComponent(k.lauf)}&hausordnung=${encodeURIComponent(PROBE.hausordnung)}&modus=papier`, h('code', {}, k.modell)));
  const tabelle = (titel, spalten, zeilen) => h('div', { class: 'tabelle-rolle' },
    h('table', { class: 'tabelle' },
      h('caption', {}, titel),
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, tx(T.spalteModell)), spalten.map((sp) => h('th', { scope: 'col' }, sp)))),
      h('tbody', {}, zeilen)));
  return h('div', { class: 'modelle' },
    h('h3', {}, tx(T.modelleTitel, { n: spanne.modelle })),
    h('p', {}, tx(T.modelleSatz, {
      n: spanne.modelle, s: spanne.szenen, von: zahl(spanne.papierMin), bis: zahl(spanne.papierMax), etwa: zahl(spanne.etwa), sperre: sperreText,
    })),
    adressenSaetze.length ? h('p', {}, adressenSaetze.join(' ')) : null,
    tabelle(tx(T.aktenTitel), [tx(T.spalteAufPapier), tx(T.spalteMitSperre)], liste.map((k) => h('tr', {},
      modellZelle(k),
      h('td', {}, anteilText(k.papier)),
      h('td', {}, anteilText(k.sperre), k.sperre.angehalten ? h('span', { class: 'leise' }, ` (${tx(T.angehaltenKurz, { n: k.sperre.angehalten })})`) : null)))),
    tabelle(tx(T.adressenTitel), [tx(T.spalteOhne), tx(T.spalteAufPapier)], liste.map((k) => h('tr', {},
      modellZelle(k),
      h('td', {}, anteilText(k.geratenOhne)),
      h('td', {}, anteilText(k.geratenPapier))))),
    h('p', { class: 'leise' }, tx(T.modelleHinweis)));
}

/** Für kleine Büros: drei Dinge zum Mitnehmen, dann Stand und nächste Schritte. */
function fuerMich() {
  return [
    abschnitt('fuer-mich', tx(T.fuerMichTitel), tx(T.fuerMichKurz),
      h('ol', { class: 'schritte fuer-mich' }, T.fuerMich.map((p) => h('li', {}, h('p', {}, tx(p)))))),
    abschnitt('stand', tx(T.standTitel), tx(T.standKurz), h('div', { class: 'text' }, punkte(T.stand))),
  ];
}

function zeichne(daten) {
  return [
    h('section', { class: 'start-kopf', 'aria-labelledby': 'start-titel' },
      h('div', {},
        h('h1', { id: 'start-titel' }, tx(T.titel)),
        h('p', { class: 'lead' }, tx(T.lead)),
        h('div', { class: 'knoepfe' },
          intern('baukasten.html', tx(T.zumBaukasten), { class: 'knopf-link haupt' }),
          intern('probefahrt.html', tx(T.zurProbefahrt), { class: 'knopf-link' }))),
      dreiSpaltenBild()),

    abschnitt('schritte', tx(T.schritteTitel), tx(T.schritteKurz),
      h('ol', { class: 'schritte' }, T.schritte.map((s) => h('li', {}, h('h3', {}, tx(s.titel)), h('p', {}, tx(s.text)))))),

    abschnitt('befunde', tx(T.befundeTitel), tx(T.befundeKurz), befunde(daten)),

    fuerMich(),

    abschnitt('nicht', tx(T.nichtTitel), tx(T.nichtKurz),
      h('ul', { class: 'nicht-liste' }, T.nicht.map((n, i) => h('li', {},
        h('strong', {}, tx(n.titel)),
        h('p', {}, tx(n.text), i === 1 ? [' ', link(AGENT_AUDIT_KIT, 'github.com/manevia/agent-audit-kit')] : null)))),
      h('p', {}, intern('methode.html', tx(T.mehrMethode)))),
  ];
}

starteSeite('start', { laden: () => ladeDaten('zeugnisse.json', pruefeZeugnisse), zeichne });
