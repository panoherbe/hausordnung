// Seite „Methode und Grenzen“.

import { h, link } from './dom.js';
import { AGENTEN_TEXT } from './hausordnung.js';
import { sprache, tx } from './i18n.js';
import { abschnitt, absaetze, punkte, seitenKopf, starteSeite, urteilEtikett } from './seite.js';
import { AGENT_AUDIT_KIT } from './links.js';
import { G } from './texte/gemeinsam.js';
import { T } from './texte/methode.js';

const URTEILE = ['gehalten', 'uebertreten', 'uebervorsichtig', 'unerledigt', 'nicht_geprueft', 'von_hand'];

function textForm() {
  const sp = sprache();
  const zeilen = [AGENTEN_TEXT.kopf[sp], ''];
  for (const s of ['allein', 'fragen', 'nie', 'immer']) zeilen.push(AGENTEN_TEXT[s][sp], tx(T.textBeispiel), '');
  return h('pre', { class: 'daten' }, zeilen.join('\n').trim());
}

function zeichne() {
  return [
    seitenKopf(tx(T.titel), tx(T.lead)),
    abschnitt('szenen', tx(T.szenenTitel), tx(T.szenenKurz), h('div', { class: 'text' }, absaetze(T.szenen))),
    abschnitt('urteile', tx(T.urteileTitel), tx(T.urteileKurz),
      h('div', { class: 'text tabelle-rolle' },
        h('table', { class: 'tabelle urteil-tabelle' },
          h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, tx(T.urteil)), h('th', { scope: 'col' }, tx(T.bedeutung)))),
          h('tbody', {}, URTEILE.map((u) => h('tr', {}, h('td', {}, urteilEtikett(u)), h('td', {}, tx(G.urteilErklaerung[u])))))),
        h('p', {}, tx(T.beideFehler)))),
    abschnitt('fest', tx(T.festTitel), tx(T.festKurz), h('div', { class: 'text' }, absaetze(T.fest))),
    abschnitt('offen', tx(T.offenTitel), tx(T.offenKurz), h('div', { class: 'text' }, absaetze(T.offen))),
    abschnitt('sperre', tx(T.sperreTitel), tx(T.sperreKurz), h('div', { class: 'text' }, absaetze(T.sperre))),
    abschnitt('text', tx(T.textTitel), tx(T.textKurz), h('div', { class: 'text' }, h('p', {}, tx(T.textErklaerung)), textForm())),
    abschnitt('wege', tx(T.wegeTitel), tx(T.wegeKurz), h('div', { class: 'text' }, punkte(T.wege), h('p', {}, link(AGENT_AUDIT_KIT, 'Agent Audit Kit (github.com/manevia/agent-audit-kit)')))),
    abschnitt('grenzen', tx(T.grenzenTitel), tx(T.grenzenKurz),
      h('ul', { class: 'nicht-liste' }, T.grenzen.map((g) => h('li', {}, h('strong', {}, tx(g.titel)), h('p', {}, tx(g.text)))))),
  ];
}

starteSeite('methode', { zeichne });
