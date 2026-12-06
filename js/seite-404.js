// Seite „nicht gefunden“ (GitHub Pages zeigt sie für unbekannte Adressen).

import { h } from './dom.js';
import { tx } from './i18n.js';
import { intern, seitenKopf, starteSeite } from './seite.js';
import { T } from './texte/fehlt.js';

starteSeite('fehlt', {
  zeichne: () => [
    seitenKopf(tx(T.titel), tx(T.lead)),
    h('div', { class: 'knoepfe' },
      intern('index.html', tx(T.start), { class: 'knopf-link haupt' }),
      intern('baukasten.html', tx(T.baukasten), { class: 'knopf-link' })),
  ],
});
