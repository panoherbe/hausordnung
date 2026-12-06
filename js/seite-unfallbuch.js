// Unfallbuch: Vorfälle aus daten/unfallbuch.json als Karten, Eigentum und Rückzug, Anleitung zum Melden.

import { ladeDaten, ladeKarten, sindBeispiele } from './daten.js';
import { h } from './dom.js';
import { pruefeKarten, pruefeUnfallbuch } from './formate.js';
import { feld, sprache, tx, zeigeDatum } from './i18n.js';
import { abschnitt, absaetze, datenBand, datenHinweis, intern, kontaktWege, seitenKopf, spaltenEtikett, starteSeite } from './seite.js';
import { G } from './texte/gemeinsam.js';
import { T } from './texte/unfallbuch.js';

async function laden() {
  const [u, k] = await Promise.all([ladeDaten('unfallbuch.json', pruefeUnfallbuch), ladeKarten(pruefeKarten)]);
  return { u, k };
}

function vorfallKarte(v, karten) {
  const regel = v.regel_danach ?? {};
  const karte = regel.karte ? karten.get(regel.karte) : null;
  const regelText = regel[`text_${sprache()}`] ?? regel.text_de;
  return h('li', { class: 'vorfall', id: v.id },
    h('p', { class: 'vorfall-kopf' },
      h('span', { class: 'vorfall-id' }, v.id),
      v.datum ? h('span', {}, zeigeDatum(v.datum)) : null,
      v.gemeldet_von ? h('span', {}, tx(T.gemeldetVon, { wer: v.gemeldet_von })) : null),
    h('h3', {}, feld(v, 'titel')),
    h('h4', {}, tx(T.wasGeschah)),
    h('p', {}, feld(v, 'was_geschah')),
    h('h4', {}, tx(T.warum)),
    h('p', {}, feld(v, 'warum')),
    h('h4', {}, tx(T.regelDanach)),
    h('div', { class: 'regel-danach' },
      karte ? h('p', {}, spaltenEtikett(karte.spalte_vorschlag), ' ', h('strong', {}, feld(karte, 'titel'))) : null,
      h('p', { lang: regel[`text_${sprache()}`] ? null : 'de' }, regelText)),
    v.szene ? h('p', {}, intern(`probefahrt.html?szene=${encodeURIComponent(v.szene)}`, tx(T.szeneAnsehen))) : null,
    h('div', { class: 'vorfall-fuss' },
      feld(v, 'herkunft') ? h('p', {}, h('strong', {}, tx(T.herkunft)), ' ', feld(v, 'herkunft')) : null,
      h('p', {}, v.zurueckziehbar ? tx(T.gehoert) : tx(T.gehoertNicht))));
}

function vorfaelle(daten) {
  if (!daten || daten.u.zustand !== 'ok') return datenHinweis(daten?.u);
  const liste = daten.u.daten.vorfaelle;
  const karten = new Map((daten.k.zustand === 'ok' ? daten.k.daten.karten : []).map((k) => [k.id, k]));
  return [
    datenBand(sindBeispiele(daten.u), G.unfallBand),
    liste.length ? h('ul', { class: 'vorfaelle' }, liste.map((v) => vorfallKarte(v, karten))) : h('p', { class: 'hinweis-kasten' }, tx(T.keine)),
  ];
}

function zeichne(daten) {
  return [
    seitenKopf(tx(T.titel), tx(T.lead)),
    abschnitt('vorfaelle', tx(T.vorfaelleTitel), tx(T.vorfaelleKurz), vorfaelle(daten)),
    abschnitt('eigentum', tx(T.eigentumTitel), tx(T.eigentumKurz),
      h('div', { class: 'text' }, absaetze(T.eigentum), h('p', {}, intern('mitmachen.html#satzung', tx(T.satzungLink))))),
    abschnitt('melden', tx(T.meldenTitel), tx(T.meldenKurz),
      h('div', { class: 'text' },
        h('ol', { class: 'anleitung' }, T.meldenSchritte.map((s) => h('li', {}, tx(s)))),
        h('h3', {}, tx(T.wegeTitel)),
        kontaktWege(),
        h('p', {}, tx(T.danach)))),
    h('p', { class: 'leise' }, tx(G.fussSatz)),
  ];
}

starteSeite('unfallbuch', { laden, zeichne });
