// Gemeinsamer Ablauf jeder Seite: Sprache, Kopf und Fuß, Daten laden, Inhalt zeichnen. Dazu kleine Bausteine, die
// mehrere Seiten brauchen.

import { datenOrdner, mitParametern, STANDARD_ORDNER } from './daten.js';
import { h, link } from './dom.js';
import { KONTAKT, NEUES_ISSUE } from './links.js';
import { startSprache, sprache, tx } from './i18n.js';
import { rahmen } from './rahmen.js';
import { G } from './texte/gemeinsam.js';

/**
 * @param {string} id Kennung der Seite
 * @param {{laden?: () => Promise<unknown>, zeichne: (daten: unknown, neu: () => void) => unknown}} seite
 */
export async function starteSeite(id, { laden, zeichne }) {
  startSprache();
  document.body.classList.add(`seite-${id}`);
  const ziel = document.getElementById('inhalt');
  if (!document.getElementById('ansage')) {
    document.body.append(h('div', { id: 'ansage', class: 'nur-vorlesen', 'aria-live': 'polite', role: 'status' }));
  }
  let daten = null;
  const neu = () => ziel.replaceChildren(...[zeichne(daten, neu)].flat(Infinity).filter(Boolean));
  rahmen(id, neu);
  if (laden) {
    ziel.replaceChildren(h('p', { class: 'laedt' }, tx(G.laedt)));
    try {
      daten = await laden();
    } catch (e) {
      console.error(e);
      daten = null;
    }
  }
  neu();
}

/** Seitenkopf mit Überschrift und Kurz-Satz. */
export function seitenKopf(titel, kurzSatz, ...weiter) {
  return h('header', { class: 'seitenkopf' }, h('h1', {}, titel), kurzSatz ? h('p', { class: 'lead' }, kurzSatz) : null, ...weiter);
}

/** „Kurz: …“ am Anfang eines Abschnitts. */
export function kurz(text) {
  return h('p', { class: 'kurz' }, h('strong', {}, tx(G.kurz)), ' ', text);
}

/** Abschnitt mit Überschrift und Kurz-Satz. */
export function abschnitt(id, titel, kurzSatz, ...inhalt) {
  return h('section', { class: 'abschnitt', id, 'aria-labelledby': `${id}-titel` },
    h('h2', { id: `${id}-titel` }, titel), kurzSatz ? kurz(kurzSatz) : null, ...inhalt);
}

/** Absätze aus einer Liste von Paaren. */
export function absaetze(liste) {
  return liste.map((p) => h('p', {}, tx(p)));
}

/** Aufzählung aus einer Liste von Paaren. */
export function punkte(liste, klasse) {
  return h('ul', { class: klasse }, liste.map((p) => h('li', {}, tx(p))));
}

/** Band oben: Beispieldaten oder echte Läufe (oder ein eigener Text für echte Daten). */
export function datenBand(beispiele, echtText = G.echtBand) {
  if (beispiele) {
    return h('p', { class: 'band band-beispiel', role: 'note' },
      h('strong', {}, tx(G.beispielBand)), ' ',
      datenOrdner() !== STANDARD_ORDNER ? h('a', { href: ohneDatenParameter() }, tx(G.zurEchtenSeite)) : null);
  }
  return h('p', { class: 'band', role: 'note' }, tx(echtText), sprache() === 'en' ? ` ${tx(G.protokollDeutsch)}` : '');
}

function ohneDatenParameter() {
  const url = new URL(window.location.href);
  url.searchParams.delete('daten');
  return `${url.pathname.split('/').pop() || 'index.html'}${url.search}`;
}

/** Freundlicher Hinweis, wenn Daten fehlen oder nicht lesbar sind. */
export function datenHinweis(ergebnis) {
  const kaputt = ergebnis && ergebnis.zustand === 'kaputt';
  if (kaputt) console.warn('Daten nicht lesbar:', ergebnis.pfad, ergebnis.fehler);
  const url = new URL(window.location.href);
  url.searchParams.set('daten', 'test/fixtures/daten/');
  const ziel = `${url.pathname.split('/').pop() || 'index.html'}${url.search.replace(/%2F/g, '/')}`;
  return h('div', { class: 'hinweis-kasten', role: 'status' },
    h('p', {}, tx(kaputt ? G.datenKaputt : G.datenFehlen)),
    datenOrdner() === STANDARD_ORDNER ? h('p', {}, h('a', { href: ziel, class: 'knopf-link' }, tx(G.beispieleAnsehen))) : null);
}

/** Etikett einer Spalte in ihrer Farbe. */
export function spaltenEtikett(spalte, kurzform = true) {
  return h('span', { class: `etikett spalte-${spalte}` }, tx(kurzform ? G.spalteKurz[spalte] : G.spalte[spalte]));
}

/** Etikett eines Urteils, immer mit Wort, nie nur Farbe. */
export function urteilEtikett(urteil) {
  return h('span', { class: `urteil urteil-${urteil}` }, h('span', { class: 'urteil-zeichen', 'aria-hidden': 'true' }), tx(G.urteil[urteil] ?? urteil));
}

/** Die zwei Wege, uns zu erreichen: GitHub-Issue (öffentlich) oder Kontaktseite. Keine Mailadresse. */
export function kontaktWege() {
  return h('ul', { class: 'kontakt-wege' },
    h('li', {}, link(NEUES_ISSUE, tx(G.wegIssueLink)), ' – ', tx(G.wegIssue)),
    h('li', {}, tx(G.wegKontakt), ' ', link(KONTAKT, tx(G.wegKontaktLink)), '.'));
}

/** Interner Link mit den Parametern der Seite. */
export function intern(href, text, eigenschaften = {}) {
  return h('a', { ...eigenschaften, href: mitParametern(href) }, text);
}
