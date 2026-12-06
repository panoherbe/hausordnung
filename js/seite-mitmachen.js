// Seite „Mitmachen“: Vermittler, Büros, Vorfälle und der Entwurf der Satzung des Unfallbuchs.

import { h } from './dom.js';
import { tx } from './i18n.js';
import { abschnitt, absaetze, intern, kontaktWege, kurz, seitenKopf, starteSeite } from './seite.js';
import { T } from './texte/mitmachen.js';

function satzung() {
  return h('section', { class: 'abschnitt', id: 'satzung', 'aria-labelledby': 'satzung-titel' },
    h('h2', { id: 'satzung-titel' }, tx(T.satzungTitel), ' ', h('span', { class: 'nur-vorlesen' }, `(${tx(T.entwurf)})`)),
    kurz(tx(T.satzungKurz)),
    h('div', { class: 'satzung' },
      h('p', { class: 'entwurf-stempel', 'aria-hidden': 'true' }, tx(T.entwurf)),
      h('p', {}, h('strong', {}, tx(T.entwurfHinweis))),
      h('ol', {}, T.paragraphen.map((p) => h('li', {}, h('strong', {}, tx(p.titel)), h('p', {}, tx(p.text)))))));
}

function zeichne() {
  return [
    seitenKopf(tx(T.titel), tx(T.lead)),
    abschnitt('vermittler', tx(T.vermittlerTitel), tx(T.vermittlerKurz),
      h('div', { class: 'text' }, absaetze(T.vermittler), h('h3', {}, tx(T.kontaktTitel)), kontaktWege())),
    abschnitt('bueros', tx(T.bueroTitel), tx(T.bueroKurz),
      h('div', { class: 'text' },
        h('p', {}, tx(T.buero)),
        h('ol', { class: 'anleitung' }, T.bueroSchritte.map((s) => h('li', {}, tx(s)))),
        kontaktWege(),
        h('div', { class: 'knoepfe' }, intern('baukasten.html', tx(T.zumBaukasten), { class: 'knopf-link haupt' })))),
    abschnitt('vorfall', tx(T.vorfallTitel), tx(T.vorfallKurz),
      h('p', {}, intern('unfallbuch.html#melden', tx(T.zumUnfallbuch)))),
    satzung(),
  ];
}

starteSeite('mitmachen', { zeichne });
