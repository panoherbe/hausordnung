// Baukasten: Regelkarten in drei Spalten legen, Wortlaut ändern, eigene Regeln, und daraus Aushang, Text für den
// Agenten und hausordnung.json. Alles bleibt im Browser (localStorage, wenn erlaubt).

import { ladeDaten, ladeKarten } from './daten.js';
import { ansagen, h, herunterladen, kopiere, speicher } from './dom.js';
import { pruefeKarten, pruefeSzenen, szenenJeKarte, HANDLUNGS_SPALTEN, SPALTEN } from './formate.js';
import {
  alsJson, bereinige, eigenerWortlaut, entferneEigene, leer, neueRegel, regelnJeSpalte, setzeBuero, setzeSpalte, setzeText,
  textFuerAgenten, vorlage, wortlautDerKarte,
} from './hausordnung.js';
import { feld, heuteIso, sprache, tx, zeigeDatum } from './i18n.js';
import { abschnitt, kurz, seitenKopf, starteSeite } from './seite.js';
import { T } from './texte/baukasten.js';
import { G } from './texte/gemeinsam.js';

const SCHLUESSEL = 'hausordnung.baukasten';

let karten = [];
let kartenNachId = new Map();
let szenenZahl = null;
let zustand = null;
let bearbeite = null;
let reiter = 'aushang';
let speichernGeht = true;
let fokusNach = null;
let gezogen = null;
let neuZeichnen = () => {};

// ── Zustand ändern ─────────────────────────────────────────────────────────

function speichere() {
  speichernGeht = speicher.schreib(SCHLUESSEL, zustand);
}

function aendere(neu, { ansage, fokus } = {}) {
  zustand = neu;
  speichere();
  fokusNach = fokus ?? null;
  neuZeichnen();
  if (ansage) ansagen(ansage);
}

function titelVon(regel) {
  const karte = regel.karte ? kartenNachId.get(regel.karte) : null;
  return karte ? feld(karte, 'titel') : tx(G.eigeneRegel);
}

function verschiebe(regel, spalte, fokusTeil) {
  const neu = setzeSpalte(zustand, regel.id, spalte, karten);
  const titel = titelVon(regel);
  aendere(neu, {
    ansage: spalte ? tx(T.angesagtSpalte, { titel, spalte: tx(G.spalte[spalte]) }) : tx(T.angesagtStapel, { titel }),
    fokus: `[data-fokus="${regel.id}|${fokusTeil ?? (spalte ? `wahl|${spalte}` : 'wahl|erste')}"]`,
  });
}

function hatRegeln() {
  return zustand.regeln.some((r) => r.spalte != null);
}

// ── Eine Regelkarte ────────────────────────────────────────────────────────

function wahlKnoepfe(regel, karte) {
  const titel = titelVon(regel);
  if (karte && karte.art === 'sorgfalt') {
    // Sorgfalt gilt immer: in der Spalte braucht es keine Wahl, auf dem Stapel einen Knopf zum Zurücklegen.
    if (regel.spalte === 'immer') return null;
    return h('div', { class: 'wahl eins' },
      h('button', {
        type: 'button',
        class: 'w-immer',
        'data-fokus': `${regel.id}|wahl|erste`,
        onclick: () => verschiebe(regel, 'immer', 'aendern'),
      }, tx(T.inImmerLegen, { titel })));
  }
  const spalten = karte ? HANDLUNGS_SPALTEN : SPALTEN;
  const klasse = spalten.length === 4 ? 'wahl vier' : 'wahl';
  return h('div', { class: klasse, role: 'group', 'aria-label': tx(T.spalteFuer, { titel }) },
    spalten.map((s, i) => h('button', {
      type: 'button',
      class: `w-${s}`,
      'aria-pressed': String(regel.spalte === s),
      'data-fokus': i === 0 && regel.spalte !== s ? `${regel.id}|wahl|erste ${regel.id}|wahl|${s}` : `${regel.id}|wahl|${s}`,
      onclick: () => {
        if (regel.spalte !== s) verschiebe(regel, s);
      },
    }, tx(G.spalteKurz[s]))));
}

function metaZeile(regel, karte) {
  const teile = [];
  if (!karte) teile.push(h('span', {}, tx(T.nochKeinePruefung)));
  else if (karte.pruefung == null) teile.push(h('span', {}, tx(T.ohnePruefung)));
  else if (szenenZahl) {
    const n = szenenZahl.get(karte.id) ?? 0;
    teile.push(h('span', {}, n === 0 ? tx(T.inKeinerSzene) : n === 1 ? tx(T.inSzene) : tx(T.inSzenen, { n })));
  }
  const sp = sprache();
  const andere = sp === 'de' ? 'en' : 'de';
  if (eigenerWortlaut(regel, karte, sp)) teile.push(h('span', { class: 'geaendert' }, tx(T.geaendert)));
  else if (karte && eigenerWortlaut(regel, karte, andere)) teile.push(h('span', { class: 'geaendert' }, tx(T.nurInSprache)));
  return teile.length ? h('p', { class: 'meta' }, teile) : null;
}

function bearbeitenFeld(regel, karte, text) {
  const id = `wortlaut-${regel.id.replace(':', '-')}`;
  const titel = titelVon(regel);
  const feldEl = h('textarea', { id, rows: '4', maxlength: '1000' });
  feldEl.value = text;
  const uebernehmen = () => {
    bearbeite = null;
    aendere(setzeText(zustand, regel.id, sprache(), feldEl.value, karten), { fokus: `[data-fokus="${regel.id}|aendern"]` });
  };
  const abbrechen = () => {
    bearbeite = null;
    fokusNach = `[data-fokus="${regel.id}|aendern"]`;
    neuZeichnen();
  };
  feldEl.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') abbrechen();
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) uebernehmen();
  });
  return h('div', { class: 'bearbeiten' },
    h('label', { for: id, class: 'nur-vorlesen' }, tx(T.wortlautFeld, { titel })),
    feldEl,
    h('p', { class: 'feld-hilfe' }, tx(T.wortlautHinweis)),
    h('div', { class: 'knoepfe' },
      h('button', { type: 'button', class: 'haupt klein', onclick: uebernehmen }, tx(T.uebernehmen)),
      h('button', { type: 'button', class: 'klein', onclick: abbrechen }, tx(T.abbrechen)),
      karte && (regel.text_de || regel.text_en)
        ? h('button', {
          type: 'button',
          class: 'leise klein',
          onclick: () => {
            bearbeite = null;
            aendere(wortlautDerKarte(zustand, regel.id), { fokus: `[data-fokus="${regel.id}|aendern"]` });
          },
        }, tx(T.wortlautKarte))
        : null));
}

function regelkarte({ regel, karte, text }, ebene = 'h4') {
  const titel = titelVon(regel);
  const inBearbeitung = bearbeite === regel.id;
  const farbe = regel.spalte ?? 'stapel';
  const karteEl = h('article', {
    class: `regelkarte farbe-${farbe}`,
    'data-id': regel.id,
    draggable: inBearbeitung ? null : 'true',
    'aria-label': titel,
  },
  h(ebene, { class: 'karte-titel' }, titel),
  inBearbeitung ? bearbeitenFeld(regel, karte, text) : h('p', { class: 'wortlaut' }, text),
  metaZeile(regel, karte),
  karte ? h('details', {}, h('summary', {}, tx(T.warum)), h('p', {}, feld(karte, 'erklaerung'))) : null,
  wahlKnoepfe(regel, karte),
  h('div', { class: 'karten-aktionen' },
    inBearbeitung ? null : h('button', {
      type: 'button',
      class: 'leise',
      'data-fokus': `${regel.id}|aendern`,
      onclick: () => {
        bearbeite = regel.id;
        fokusNach = `#wortlaut-${regel.id.replace(':', '-')}`;
        neuZeichnen();
      },
    }, tx(T.aendern)),
    regel.spalte != null && karte ? h('button', {
      type: 'button',
      class: 'leise',
      onclick: () => verschiebe(regel, null, 'wahl|erste'),
    }, tx(T.herausnehmen)) : null,
    !karte ? h('button', {
      type: 'button',
      class: 'leise',
      onclick: () => aendere(entferneEigene(zustand, regel.id), { ansage: tx(T.angesagtGeloescht), fokus: '#eigene-text' }),
    }, tx(T.loeschen)) : null));
  karteEl.addEventListener('dragstart', (e) => {
    gezogen = regel.id;
    karteEl.classList.add('zieht');
    try {
      e.dataTransfer.setData('text/plain', regel.id);
      e.dataTransfer.effectAllowed = 'move';
    } catch {
      /* ältere Browser */
    }
  });
  karteEl.addEventListener('dragend', () => {
    gezogen = null;
    karteEl.classList.remove('zieht');
    document.querySelectorAll('.ziel-aktiv').forEach((el) => el.classList.remove('ziel-aktiv'));
  });
  return h('li', {}, karteEl);
}

/** Ablagefläche für Ziehen und Ablegen; `spalte` null ist der Stapel. */
function ablage(element, spalte) {
  const erlaubt = () => {
    const regel = zustand.regeln.find((r) => r.id === gezogen);
    if (!regel) return false;
    if (spalte === null) return regel.karte != null && regel.spalte != null;
    const karte = regel.karte ? kartenNachId.get(regel.karte) : null;
    if (!karte) return true;
    return karte.art === 'sorgfalt' ? spalte === 'immer' : HANDLUNGS_SPALTEN.includes(spalte);
  };
  element.addEventListener('dragover', (e) => {
    if (!erlaubt()) return;
    e.preventDefault();
    element.classList.add('ziel-aktiv');
  });
  element.addEventListener('dragleave', (e) => {
    if (!element.contains(e.relatedTarget)) element.classList.remove('ziel-aktiv');
  });
  element.addEventListener('drop', (e) => {
    element.classList.remove('ziel-aktiv');
    if (!erlaubt()) return;
    e.preventDefault();
    const regel = zustand.regeln.find((r) => r.id === gezogen);
    gezogen = null;
    if (regel && regel.spalte !== spalte) verschiebe(regel, spalte);
  });
  return element;
}

// ── Spalten, Stapel, eigene Regel ──────────────────────────────────────────

function zahlText(n) {
  return n === 1 ? tx(T.zahlRegel) : tx(T.zahlRegeln, { n });
}

function spaltenFeld(je) {
  const spalte = (s) => ablage(h('section', { class: `spalte farbe-${s}`, 'aria-labelledby': `spalte-${s}` },
    h('div', { class: 'spalte-kopf' }, h('h3', { id: `spalte-${s}` }, tx(G.spalte[s])), h('span', { class: 'spalte-zahl' }, zahlText(je[s].length))),
    h('p', { class: 'unter' }, tx(G.spalteUnter[s])),
    je[s].length ? h('ul', { class: 'karten-liste' }, je[s].map((e) => regelkarte(e))) : h('p', { class: 'leer-spalte' }, tx(T.leereSpalte))), s);
  return [
    h('div', { class: 'spalten-feld' }, HANDLUNGS_SPALTEN.map(spalte)),
    h('div', { class: 'immer-feld' }, spalte('immer')),
  ];
}

function stapelFeld(je) {
  return ablage(h('section', { class: 'stapel', 'aria-labelledby': 'stapel-titel' },
    h('h2', { id: 'stapel-titel' }, tx(T.stapelTitel), ` (${je.stapel.length})`),
    kurz(je.stapel.length ? tx(T.stapelKurz) : tx(T.stapelLeer)),
    je.stapel.length ? h('ul', { class: 'karten-liste' }, je.stapel.map((e) => regelkarte(e, 'h3'))) : null), null);
}

function eigeneRegelFeld() {
  const text = h('input', { id: 'eigene-text', type: 'text', maxlength: '1000', placeholder: tx(T.eigeneBeispiel), autocomplete: 'off' });
  const auswahl = h('select', { id: 'eigene-spalte' },
    SPALTEN.map((s) => h('option', { value: s, selected: s === 'fragen' }, tx(G.spalte[s]))));
  const fehler = h('p', { class: 'feld-hilfe', id: 'eigene-fehler', 'aria-live': 'polite' });
  const hinzu = () => {
    if (!text.value.trim()) {
      fehler.textContent = tx(T.eigeneLeer);
      text.focus();
      return;
    }
    aendere(neueRegel(zustand, text.value, auswahl.value, sprache()), { ansage: tx(T.angesagtNeu), fokus: '#eigene-text' });
  };
  text.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      hinzu();
    }
  });
  return abschnitt('eigene', tx(T.eigeneTitel), tx(T.eigeneKurz),
    h('div', { class: 'eigene-regel' },
      h('div', { class: 'feld' }, h('label', { for: 'eigene-text' }, tx(T.eigeneFeld)), text),
      h('div', { class: 'feld' }, h('label', { for: 'eigene-spalte' }, tx(T.eigeneSpalte)), auswahl),
      h('button', { type: 'button', class: 'haupt', onclick: hinzu }, tx(T.hinzufuegen))),
    fehler,
    h('p', { class: 'leise' }, tx(T.ohnePruefungErklaerung)));
}

// ── Ausgaben: Aushang, Text, Datei ─────────────────────────────────────────

function aushang(je, { ueberschrift = 'h3', spaltenUeberschrift = 'h4' } = {}) {
  const name = String(zustand.buero || '').trim();
  const liste = (s) => (je[s].length
    ? h('ul', {}, je[s].map((e) => h('li', {}, e.text)))
    : h('ul', {}, h('li', { class: 'leise' }, tx(T.aushangLeer))));
  return h('div', { class: 'aushang' },
    h('div', { class: 'aushang-kopf' },
      h(ueberschrift, {}, tx(T.aushangTitel)),
      name ? h('p', {}, name) : null),
    h('div', { class: 'aushang-spalten' }, HANDLUNGS_SPALTEN.map((s) => h('div', { class: `aushang-spalte farbe-${s}` },
      h(spaltenUeberschrift, {}, tx(G.spalte[s])),
      h('p', { class: 'unter' }, tx(G.spalteUnter[s])),
      liste(s)))),
    je.immer.length ? h('div', { class: 'aushang-spalte aushang-immer farbe-immer' },
      h(spaltenUeberschrift, {}, tx(G.spalte.immer)),
      h('p', { class: 'unter' }, tx(G.spalteUnter.immer)),
      liste('immer')) : null,
    h('div', { class: 'aushang-fuss' },
      h('span', {}, tx(T.aushangGilt)),
      h('span', {}, tx(T.aushangStand, { datum: zeigeDatum(heuteIso()) }))),
    h('p', { class: 'aushang-fuss' }, h('span', {}, tx(T.aushangHerkunft))));
}

function druckbereich(je) {
  let bereich = document.getElementById('druck');
  if (!bereich) {
    bereich = h('div', { id: 'druck', 'aria-hidden': 'true' });
    document.body.append(bereich);
  }
  bereich.lang = sprache();
  bereich.replaceChildren(aushang(je, { ueberschrift: 'h2', spaltenUeberschrift: 'h3' }));
}

function aktualisiereNachName() {
  const je = regelnJeSpalte(zustand, karten, sprache());
  const vorschau = document.getElementById('aushang-vorschau');
  if (vorschau) vorschau.replaceChildren(aushang(je));
  const json = document.getElementById('json-vorschau');
  if (json) json.textContent = JSON.stringify(alsJson(zustand, karten), null, 2);
  druckbereich(je);
}

function aushangPanel(je) {
  const eingabe = h('input', {
    id: 'buero-name', type: 'text', maxlength: '120', value: zustand.buero, placeholder: tx(T.bueroBeispiel), autocomplete: 'organization',
  });
  eingabe.addEventListener('input', () => {
    zustand = setzeBuero(zustand, eingabe.value);
    speichere();
    aktualisiereNachName();
  });
  return [
    h('div', { class: 'feld buero-feld' }, h('label', { for: 'buero-name' }, tx(T.bueroName)), eingabe),
    h('div', { class: 'knoepfe' }, h('button', { type: 'button', class: 'haupt', onclick: () => window.print() }, tx(T.aushangDrucken))),
    h('p', { class: 'leise' }, tx(T.aushangHinweis)),
    h('div', { class: 'brett' }, h('div', { id: 'aushang-vorschau' }, aushang(je))),
  ];
}

function textPanel() {
  const text = textFuerAgenten(zustand, karten, sprache());
  const feldEl = h('textarea', { id: 'agenten-text', class: 'agententext', readonly: true, rows: '22', spellcheck: 'false' });
  feldEl.value = text;
  const meldung = h('p', { class: 'feld-hilfe', 'aria-live': 'polite' });
  return [
    h('p', {}, tx(T.textHinweis)),
    h('div', { class: 'knoepfe' },
      h('button', {
        type: 'button',
        class: 'haupt',
        onclick: async () => {
          const ok = await kopiere(text, feldEl);
          meldung.textContent = ok ? tx(G.kopiert) : tx(G.nichtKopiert);
        },
      }, tx(G.kopieren)),
      h('button', {
        type: 'button',
        onclick: () => herunterladen(sprache() === 'de' ? 'hausordnung-fuer-den-agenten.txt' : 'house-rules-for-the-agent.txt', text),
      }, tx(T.textSpeichern))),
    meldung,
    h('label', { for: 'agenten-text' }, tx(T.textFeld)),
    feldEl,
    h('p', { class: 'leise' }, tx(T.textSprache)),
  ];
}

function dateiPanel() {
  const json = JSON.stringify(alsJson(zustand, karten), null, 2);
  return [
    h('p', {}, tx(T.dateiHinweis)),
    h('div', { class: 'knoepfe' },
      h('button', { type: 'button', class: 'haupt', onclick: () => herunterladen('hausordnung.json', `${json}\n`, 'application/json;charset=utf-8') }, tx(T.dateiLaden))),
    h('details', {}, h('summary', {}, tx(T.dateiVorschau)), h('pre', { class: 'daten', id: 'json-vorschau' }, json)),
  ];
}

function ausgaben(je) {
  const REITER = [['aushang', T.reiterAushang], ['text', T.reiterText], ['datei', T.reiterDatei]];
  const wechsle = (neu, fokus) => {
    reiter = neu;
    fokusNach = fokus ? `#reiter-${neu}` : null;
    neuZeichnen();
  };
  const leiste = h('div', { class: 'reiter', role: 'tablist', 'aria-label': tx(T.ausgabenTitel) },
    REITER.map(([id, titel], i) => h('button', {
      type: 'button',
      role: 'tab',
      id: `reiter-${id}`,
      'aria-selected': String(reiter === id),
      'aria-controls': `tafel-${id}`,
      tabindex: reiter === id ? '0' : '-1',
      onclick: () => wechsle(id, true),
      onkeydown: (e) => {
        const schritt = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!schritt) return;
        e.preventDefault();
        wechsle(REITER[(i + schritt + REITER.length) % REITER.length][0], true);
      },
    }, tx(titel))));
  let inhalt;
  if (!hatRegeln()) inhalt = [h('p', { class: 'hinweis-kasten' }, tx(T.leereHausordnung))];
  else if (reiter === 'text') inhalt = textPanel();
  else if (reiter === 'datei') inhalt = dateiPanel();
  else inhalt = aushangPanel(je);
  return abschnitt('ausgaben', tx(T.ausgabenTitel), tx(T.ausgabenKurz),
    leiste,
    h('div', { role: 'tabpanel', id: `tafel-${reiter}`, 'aria-labelledby': `reiter-${reiter}`, tabindex: '0' }, inhalt));
}

// ── Seite ──────────────────────────────────────────────────────────────────

function werkzeugleiste() {
  const ersetze = (neu, ansage) => {
    if (JSON.stringify(neu.regeln) !== JSON.stringify(zustand.regeln) && !window.confirm(tx(T.ersetzen))) return;
    bearbeite = null;
    aendere({ ...neu, buero: zustand.buero }, { ansage });
  };
  return h('div', { class: 'werkzeugleiste' },
    h('button', { type: 'button', onclick: () => ersetze(vorlage(karten), tx(T.angesagtVorlage)) }, tx(T.vorlage)),
    h('button', { type: 'button', onclick: () => ersetze(leer(karten), tx(T.angesagtLeer)) }, tx(T.leer)),
    h('button', {
      type: 'button',
      class: 'leise',
      onclick: () => {
        if (!window.confirm(tx(T.wirklich))) return;
        speicher.loesch(SCHLUESSEL);
        bearbeite = null;
        aendere(vorlage(karten), { ansage: tx(T.angesagtVorlage) });
      },
    }, tx(T.zuruecksetzen)));
}

async function laden() {
  const [k, s] = await Promise.all([ladeKarten(pruefeKarten), ladeDaten('szenen.json', pruefeSzenen)]);
  return { k, s };
}

function zeichne(daten, neu) {
  neuZeichnen = neu;
  const kopf = seitenKopf(tx(T.titel), tx(T.lead));
  if (!daten || daten.k.zustand !== 'ok') return [kopf, h('p', { class: 'hinweis-kasten', role: 'status' }, tx(T.kartenFehlen))];
  if (!zustand) {
    karten = daten.k.daten.karten;
    kartenNachId = new Map(karten.map((k) => [k.id, k]));
    szenenZahl = daten.s.zustand === 'ok' ? szenenJeKarte(daten.s.daten.szenen) : null;
    zustand = bereinige(speicher.lies(SCHLUESSEL), karten) ?? vorlage(karten);
    speichere();
  }
  const je = regelnJeSpalte(zustand, karten, sprache());
  druckbereich(je);
  if (fokusNach) {
    const ziel = fokusNach;
    fokusNach = null;
    queueMicrotask(() => {
      const el = document.querySelector(ziel.startsWith('[data-fokus=') ? ziel.replace(/^\[data-fokus="(.*)"\]$/, '[data-fokus~="$1"]') : ziel);
      if (el) el.focus();
    });
  }
  return [
    kopf,
    werkzeugleiste(),
    h('p', { class: 'leise' }, speichernGeht ? tx(T.gespeichert) : tx(T.nichtGespeichert), ' ', tx(T.vorlageHinweis)),
    szenenZahl ? null : h('p', { class: 'leise' }, tx(T.szenenFehlen)),
    stapelFeld(je),
    h('section', { class: 'abschnitt', 'aria-labelledby': 'spalten-titel' },
      h('h2', { id: 'spalten-titel' }, tx(T.spaltenTitel)),
      kurz(tx(T.spaltenKurz)),
      h('p', { class: 'leise' }, tx(T.ziehenHinweis)),
      spaltenFeld(je)),
    eigeneRegelFeld(),
    ausgaben(je),
  ];
}

starteSeite('baukasten', { laden, zeichne });
