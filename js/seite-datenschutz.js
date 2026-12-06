// Seite „Datenschutz und Impressum“.

import { h, link } from './dom.js';
import { tx } from './i18n.js';
import { GITHUB_DATENSCHUTZ, IMPRESSUM } from './links.js';
import { abschnitt, seitenKopf, starteSeite } from './seite.js';
import { T } from './texte/datenschutz.js';

function zeichne() {
  return h('div', { class: 'text' },
    seitenKopf(tx(T.titel), tx(T.lead)),
    abschnitt('impressum', tx(T.impressumTitel), tx(T.impressumKurz),
      h('p', {}, tx(T.impressumName), ' ', link(IMPRESSUM, tx(T.impressumLink)), '.')),
    abschnitt('laden', tx(T.ladenTitel), tx(T.ladenKurz), h('p', {}, tx(T.laden))),
    abschnitt('speicher', tx(T.speicherTitel), tx(T.speicherKurz), h('p', {}, tx(T.speicher))),
    abschnitt('dateien', tx(T.dateienTitel), tx(T.dateienKurz), h('p', {}, tx(T.dateien))),
    abschnitt('hoster', tx(T.hosterTitel), tx(T.hosterKurz), h('p', {}, tx(T.hoster), ' ', link(GITHUB_DATENSCHUTZ, tx(T.github)), '.')),
    abschnitt('links', tx(T.linksTitel), tx(T.linksKurz), h('p', {}, tx(T.links))),
    abschnitt('rechte', tx(T.rechteTitel), tx(T.rechteKurz), h('p', {}, tx(T.rechte)), h('p', { class: 'leise' }, tx(T.stand))));
}

starteSeite('datenschutz', { zeichne });
