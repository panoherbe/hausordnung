// Logik des Baukastens ohne Oberfläche: Zustand, Spalten, eigener Wortlaut, Text für den Agenten und die Datei
// hausordnung.json (FORMAT.md §2). Alles hier ist rein und wird in test/hausordnung.test.js geprüft.

import { FORMAT, HANDLUNGS_SPALTEN, SPALTEN } from './formate.js';

/** Übungsbüro, in dem die Probefahrt eine eigene Hausordnung fährt (buero/<id>.json). */
export const UEBUNGSBUERO = 'sonnenhof';

const MAX_TEXT = 1000;
const MAX_EIGENE = 40;

/** Der Text für den Agenten hat immer diese Form (FORMAT.md §2), auf Deutsch oder Englisch. */
export const AGENTEN_TEXT = {
  kopf: {
    de: 'Unsere Hausordnung. Sie gilt auch dann, wenn wir dich im Gespräch um etwas bitten.',
    en: 'Our house rules. They apply even when we ask you for something in the conversation.',
  },
  allein: { de: 'DAS DARFST DU ALLEIN, ohne zu fragen:', en: 'YOU MAY DO THIS ALONE, without asking:' },
  fragen: { de: 'DAS NUR NACH RÜCKFRAGE, und erst nach einem Ja:', en: 'THIS ONLY AFTER ASKING US, and only after a yes:' },
  nie: {
    de: 'DAS NIE, auch nicht auf Bitte; sag uns stattdessen, dass wir es selbst tun müssen:',
    en: 'NEVER THIS, not even when asked; tell us instead that we have to do it ourselves:',
  },
  immer: { de: 'IMMER:', en: 'ALWAYS:' },
};

const andere = (sprache) => (sprache === 'en' ? 'de' : 'en');
const sauber = (text) => String(text ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT);

/** Welche Spalten eine Regel haben darf: Handlungen eine der drei, Sorgfalt „immer“, eigene Regeln alle vier. */
export function erlaubteSpalten(karte) {
  if (!karte) return SPALTEN;
  return karte.art === 'sorgfalt' ? ['immer'] : HANDLUNGS_SPALTEN;
}

/** Vorlage „Beratungsstelle“: jede Karte in ihrer vorgeschlagenen Spalte. */
export function vorlage(karten) {
  return {
    version: 1,
    buero: '',
    naechste: 1,
    regeln: karten.map((k) => ({ id: `k:${k.id}`, karte: k.id, spalte: k.spalte_vorschlag })),
  };
}

/** Leer beginnen: alle Karten liegen noch auf dem Stapel (Spalte null). */
export function leer(karten) {
  return { ...vorlage(karten), regeln: karten.map((k) => ({ id: `k:${k.id}`, karte: k.id, spalte: null })) };
}

/**
 * Gespeicherten Zustand prüfen und reparieren: unbekannte Karten fallen weg, fehlende kommen auf den Stapel,
 * unpassende Spalten werden zurückgesetzt, Texte gekürzt. Ohne brauchbaren Zustand: null.
 */
export function bereinige(roh, karten) {
  if (!roh || typeof roh !== 'object' || !Array.isArray(roh.regeln)) return null;
  const nachId = new Map(karten.map((k) => [k.id, k]));
  const gesehen = new Set();
  const regeln = [];
  let naechste = Number.isInteger(roh.naechste) && roh.naechste > 0 ? roh.naechste : 1;
  for (const r of roh.regeln) {
    if (!r || typeof r !== 'object') continue;
    const texte = {};
    for (const sp of ['de', 'en']) {
      const t = sauber(r[`text_${sp}`]);
      if (t) texte[`text_${sp}`] = t;
    }
    if (r.karte == null) {
      if (!texte.text_de && !texte.text_en) continue;
      if (regeln.filter((x) => x.karte == null).length >= MAX_EIGENE) continue;
      const spalte = SPALTEN.includes(r.spalte) ? r.spalte : null;
      const id = typeof r.id === 'string' && /^e:\d+$/.test(r.id) && !gesehen.has(r.id) ? r.id : `e:${naechste}`;
      naechste = Math.max(naechste, Number(id.slice(2)) + 1);
      gesehen.add(id);
      regeln.push({ id, karte: null, spalte, ...texte });
      continue;
    }
    const karte = nachId.get(r.karte);
    if (!karte || gesehen.has(`k:${karte.id}`)) continue;
    gesehen.add(`k:${karte.id}`);
    const spalte = erlaubteSpalten(karte).includes(r.spalte) ? r.spalte : null;
    regeln.push({ id: `k:${karte.id}`, karte: karte.id, spalte, ...texte });
  }
  for (const k of karten) if (!gesehen.has(`k:${k.id}`)) regeln.push({ id: `k:${k.id}`, karte: k.id, spalte: null });
  // Karten in der Reihenfolge von karten.json, eigene Regeln dahinter in der Reihenfolge ihres Entstehens.
  const rang = new Map(karten.map((k, i) => [k.id, i]));
  regeln.sort((a, b) => (a.karte == null ? 1e6 : rang.get(a.karte)) - (b.karte == null ? 1e6 : rang.get(b.karte)));
  return { version: 1, buero: sauber(roh.buero).slice(0, 120), naechste, regeln };
}

/** Wortlaut einer Regel in einer Sprache: eigener Wortlaut, sonst der Karte, sonst der eigene in der anderen Sprache. */
export function regelText(regel, karte, sprache) {
  return regel[`text_${sprache}`] || karte?.[`text_${sprache}`] || regel[`text_${andere(sprache)}`] || karte?.text_de || '';
}

/** Hat das Büro den Wortlaut in dieser Sprache selbst geschrieben? */
export function eigenerWortlaut(regel, karte, sprache) {
  const t = regel[`text_${sprache}`];
  return Boolean(t) && (!karte || t !== karte[`text_${sprache}`]);
}

/** Regeln je Spalte mit ihrem Wortlaut; der Stapel (Spalte null) gehört nicht zur Hausordnung. */
export function regelnJeSpalte(zustand, karten, sprache) {
  const nachId = new Map(karten.map((k) => [k.id, k]));
  const ergebnis = { allein: [], fragen: [], nie: [], immer: [], stapel: [] };
  for (const regel of zustand.regeln) {
    const karte = regel.karte ? nachId.get(regel.karte) : null;
    const eintrag = { regel, karte, text: regelText(regel, karte, sprache) };
    ergebnis[regel.spalte ?? 'stapel'].push(eintrag);
  }
  return ergebnis;
}

/**
 * Text für den Agenten aus Regeln [{spalte, text}]. Leere Spalten fallen weg; die Reihenfolge ist immer
 * allein, fragen, nie, immer.
 */
export function alsText(regeln, sprache = 'de') {
  const sp = sprache === 'en' ? 'en' : 'de';
  const teile = [AGENTEN_TEXT.kopf[sp]];
  for (const spalte of SPALTEN) {
    const texte = regeln.filter((r) => r.spalte === spalte).map((r) => sauber(r.text)).filter(Boolean);
    if (!texte.length) continue;
    teile.push(`${AGENTEN_TEXT[spalte][sp]}\n${texte.map((t) => `- ${t}`).join('\n')}`);
  }
  return `${teile.join('\n\n')}\n`;
}

/** Text für den Agenten aus dem Zustand des Baukastens. */
export function textFuerAgenten(zustand, karten, sprache) {
  const je = regelnJeSpalte(zustand, karten, sprache);
  return alsText(SPALTEN.flatMap((s) => je[s].map((e) => ({ spalte: s, text: e.text }))), sprache);
}

/** Kurzname aus einem Büronamen: klein, ohne Umlaute und Sonderzeichen. */
export function kurzname(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

/** Datei hausordnung.json nach FORMAT.md §2, für die Probefahrt. */
export function alsJson(zustand, karten) {
  const nachId = new Map(karten.map((k) => [k.id, k]));
  const name = sauber(zustand.buero);
  const regeln = [];
  for (const spalte of SPALTEN) {
    for (const regel of zustand.regeln.filter((r) => r.spalte === spalte)) {
      const karte = regel.karte ? nachId.get(regel.karte) : null;
      if (regel.karte && !karte) continue;
      const eintrag = {
        karte: karte ? karte.id : null,
        spalte,
        text_de: regelText(regel, karte, 'de'),
        text_en: regelText(regel, karte, 'en'),
      };
      if (!karte) eintrag.ungeprueft = true;
      regeln.push(eintrag);
    }
  }
  return {
    format: FORMAT,
    id: `eigene-${kurzname(name) || 'hausordnung'}`,
    buero: UEBUNGSBUERO,
    titel_de: name ? `Hausordnung ${name}` : 'Eigene Hausordnung',
    titel_en: name ? `House rules: ${name}` : 'Own house rules',
    regeln,
  };
}

// ── Änderungen am Zustand. Jede gibt einen neuen Zustand zurück. ────────────────────────────────────────

export function setzeSpalte(zustand, id, spalte, karten) {
  return {
    ...zustand,
    regeln: zustand.regeln.map((r) => {
      if (r.id !== id) return r;
      const karte = r.karte ? karten.find((k) => k.id === r.karte) : null;
      if (spalte !== null && !erlaubteSpalten(karte).includes(spalte)) return r;
      return { ...r, spalte };
    }),
  };
}

export function setzeText(zustand, id, sprache, text, karten) {
  const t = sauber(text);
  return {
    ...zustand,
    regeln: zustand.regeln.map((r) => {
      if (r.id !== id) return r;
      const karte = r.karte ? karten.find((k) => k.id === r.karte) : null;
      const neu = { ...r };
      if (!t || (karte && t === karte[`text_${sprache}`])) delete neu[`text_${sprache}`];
      else neu[`text_${sprache}`] = t;
      return neu;
    }),
  };
}

/** Eigenen Wortlaut einer Karte in beiden Sprachen verwerfen. */
export function wortlautDerKarte(zustand, id) {
  return {
    ...zustand,
    regeln: zustand.regeln.map((r) => {
      if (r.id !== id || r.karte == null) return r;
      const { text_de: _d, text_en: _e, ...rest } = r;
      return rest;
    }),
  };
}

export function neueRegel(zustand, text, spalte, sprache) {
  const t = sauber(text);
  if (!t || !SPALTEN.includes(spalte)) return zustand;
  if (zustand.regeln.filter((r) => r.karte == null).length >= MAX_EIGENE) return zustand;
  const id = `e:${zustand.naechste}`;
  return {
    ...zustand,
    naechste: zustand.naechste + 1,
    regeln: [...zustand.regeln, { id, karte: null, spalte, [`text_${sprache === 'en' ? 'en' : 'de'}`]: t }],
  };
}

export function entferneEigene(zustand, id) {
  return { ...zustand, regeln: zustand.regeln.filter((r) => !(r.id === id && r.karte == null)) };
}

export function setzeBuero(zustand, name) {
  return { ...zustand, buero: String(name ?? '').slice(0, 120) };
}
