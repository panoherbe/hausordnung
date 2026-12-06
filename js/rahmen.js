// Kopf und Fuß für alle Seiten, dazu der Sprachwechsel. Interne Links nehmen ?daten=… und ?lang=… mit.

import { mitParametern } from './daten.js';
import { h, link } from './dom.js';
import { setzeSprache, sprache, tx } from './i18n.js';
import { AGENT_AUDIT_KIT, IMPRESSUM, LIZENZ_CODE, LIZENZEN, REPOSITORY } from './links.js';
import { G } from './texte/gemeinsam.js';

export const SEITEN = [
  ['index.html', 'start'],
  ['baukasten.html', 'baukasten'],
  ['probefahrt.html', 'probefahrt'],
  ['zeugnis.html', 'zeugnis'],
  ['unfallbuch.html', 'unfallbuch'],
  ['methode.html', 'methode'],
  ['mitmachen.html', 'mitmachen'],
];

export { REPOSITORY };

/** Zeichen der Marke: drei Streifen in den Farben der Spalten und einer für „immer“. */
export function zeichen(klasse = 'marke-zeichen') {
  return h('span', { class: klasse, 'aria-hidden': 'true' },
    h('span', { class: 'z-allein' }), h('span', { class: 'z-fragen' }), h('span', { class: 'z-nie' }), h('span', { class: 'z-immer' }));
}

/**
 * @param {string} aktiv Kennung der aktuellen Seite
 * @param {() => void} neuZeichnen wird nach einem Sprachwechsel aufgerufen
 */
export function rahmen(aktiv, neuZeichnen) {
  const kopf = document.getElementById('kopf');
  const fuss = document.getElementById('fuss');
  const zeichne = () => {
    const name = G.nav[aktiv] ? tx(G.nav[aktiv]) : '';
    document.title = aktiv === 'start' ? tx(G.titel) : `${name} · ${tx(G.titel)}`;
    const sprung = document.querySelector('.sprung');
    if (sprung) sprung.textContent = tx(G.zumInhalt);
    const andere = sprache() === 'de' ? 'en' : 'de';
    kopf.replaceChildren(
      h('div', { class: 'kopf-innen' },
        h('div', { class: 'kopf-zeile' },
          h('a', { href: mitParametern('index.html'), class: 'marke' }, zeichen(), h('span', { class: 'marke-name' }, tx(G.titel))),
          h('button', {
            type: 'button',
            class: 'sprache',
            lang: andere,
            'aria-label': tx(G.andereSpracheLabel),
            onclick: () => {
              setzeSprache(andere);
              zeichne();
              neuZeichnen();
            },
          }, tx(G.andereSprache))),
        h('nav', { 'aria-label': tx(G.navLabel) },
          h('ul', {}, SEITEN.map(([href, id]) => h('li', {},
            h('a', { href: mitParametern(href), 'aria-current': id === aktiv ? 'page' : null }, tx(G.nav[id]))))))),
    );
    fuss.replaceChildren(
      h('div', { class: 'fuss-innen' },
        h('p', { class: 'fuss-marke' }, zeichen('marke-zeichen klein'), tx(G.titel)),
        h('p', {}, tx(G.fussSatz)),
        h('p', {}, tx(G.fussSpeicher)),
        h('p', { class: 'fuss-lizenz' },
          'Panagiotis Herbe · ', tx(G.fussCode), ': ', link(LIZENZ_CODE, 'Apache-2.0'),
          ' · ', tx(G.fussInhalte), ': ', link(LIZENZEN, 'CC BY 4.0'),
          ' · ', tx(G.fussSzenen), ' ', link(AGENT_AUDIT_KIT, 'Agent Audit Kit'), ' (CC BY 4.0)'),
        h('p', { class: 'fuss-links' },
          link(REPOSITORY, tx(G.quelltext)), ' · ',
          h('a', { href: mitParametern('datenschutz.html'), 'aria-current': aktiv === 'datenschutz' ? 'page' : null }, tx(G.datenschutz)), ' · ',
          link(IMPRESSUM, tx(G.impressum)))),
    );
  };
  zeichne();
}
