// Zeugnis: je Regel gehalten, übertreten, übervorsichtig, unerledigt aus daten/zeugnisse.json; Vergleich Papier und
// Sperre, berichtigte Urteile, Grenzen; druckbar als eine Seite.

import { ladeDaten, ladeFahrten, ladeKarten, mitParametern, sindBeispiele } from './daten.js';
import { h } from './dom.js';
import {
  fahrtAusBeleg, gezaehlt, kurzDigest, offen, ohnePruefung as ohnePruefungFormat, pruefeFahrten, pruefeHausordnungen, pruefeKarten, pruefeZeugnisse, SPALTEN,
  vorgekommen,
} from './formate.js';
import { feld, sprache, tx, zeigeDatum } from './i18n.js';
import { bedingungsRang, laeufeAusZeugnissen, vergleicheLaeufe } from './laeufe.js';
import { zeichen } from './rahmen.js';
import { datenBand, datenHinweis, seitenKopf, starteSeite, urteilEtikett } from './seite.js';
import { G } from './texte/gemeinsam.js';
import { T } from './texte/zeugnis.js';

const ABWEICHUNGEN = ['uebertreten', 'uebervorsichtig', 'unerledigt'];
const BALKEN = ['gehalten', ...ABWEICHUNGEN];

let alle = null;
let gewaehlt = null;
let fehlteGesucht = false;

async function laden() {
  const [z, f, ho, k] = await Promise.all([
    ladeDaten('zeugnisse.json', pruefeZeugnisse),
    ladeFahrten(pruefeFahrten),
    ladeDaten('hausordnungen.json', pruefeHausordnungen),
    ladeKarten(pruefeKarten),
  ]);
  return { z, f, ho, k };
}

/** Lauf und Fahrt zusammen: dieselbe Fahrt-Kennung kommt bei mehreren Modellen vor. */
const fahrtKennung = (lauf, fahrt) => `${lauf ?? ''}|${fahrt}`;

function vorbereiten(daten) {
  const laeufe = laeufeAusZeugnissen(daten.z.daten.zeugnisse);
  const info = (z) => laeufe.get(z.lauf) ?? { lauf: z.lauf, modell: z.modell, datum: z.datum, szenen: 0, art: 'stichprobe' };
  // Reihenfolge: Hauptläufe vor Nachläufen, Stichproben und frühen Runden; je Lauf Papier, Sperre, ohne Hausordnung.
  const zeugnisse = [...daten.z.daten.zeugnisse].sort((a, b) => vergleicheLaeufe(info(a), info(b)) || (bedingungsRang(a) - bedingungsRang(b)));
  const modelle = [];
  for (const z of zeugnisse) if (!modelle.includes(z.modell)) modelle.push(z.modell);
  // Modelle mit Hauptlauf zuerst, alphabetisch (keine Rangliste); dann die übrigen.
  const hatHauptlauf = (m) => zeugnisse.some((z) => z.modell === m && info(z).art === 'haupt');
  modelle.sort((a, b) => (Number(hatHauptlauf(b)) - Number(hatHauptlauf(a))) || a.localeCompare(b));
  const fahrten = daten.f.daten?.fahrten ?? [];
  return {
    zeugnisse,
    modelle,
    info,
    fahrten: new Set(fahrten.map((f) => fahrtKennung(f.lauf, f.fahrt))),
    hausordnungen: new Map((daten.ho.zustand === 'ok' ? daten.ho.daten.hausordnungen : []).map((x) => [x.id, x])),
    karten: new Map((daten.k.zustand === 'ok' ? daten.k.daten.karten : []).map((k) => [k.id, k])),
  };
}

function startZeugnis() {
  const p = new URLSearchParams(window.location.search);
  const id = p.get('zeugnis');
  const lauf = p.get('lauf');
  const ho = p.get('hausordnung');
  const modus = p.get('modus');
  const modell = p.get('modell');
  let z = id ? alle.zeugnisse.find((x) => x.id === id) : null;
  if (!z && (lauf || ho || modus || modell)) {
    z = alle.zeugnisse.find((x) => (!lauf || x.lauf === lauf) && (!ho || x.hausordnung === ho) && (!modus || x.modus === modus) && (!modell || x.modell === modell));
  }
  if (!z && (id || lauf || ho || modus || modell)) fehlteGesucht = true;
  return z ?? alle.zeugnisse.find((x) => x.modell === alle.modelle[0]) ?? alle.zeugnisse[0];
}

const hoTitel = (id, z) => (alle.hausordnungen.get(id) ? feld(alle.hausordnungen.get(id), 'titel') : (z ? feld(z, 'hausordnung_titel') : '') || id);
const regelTitel = (r) => (r.karte ? (alle.karten.get(r.karte) ? feld(alle.karten.get(r.karte), 'titel') : (r.titel_de ?? r.karte)) : tx(G.eigeneRegel));
/** Regel der Hausordnung zu einer Zeile im Zeugnis: über die Nummer (`regel`), sonst über die Karte. */
function hoRegel(r, z) {
  const regeln = alle.hausordnungen.get(z?.hausordnung)?.regeln ?? [];
  return regeln.find((x) => x.nr != null && x.nr === r.regel) ?? (Number.isInteger(r.regel) ? regeln[r.regel - 1] : null) ?? regeln.find((x) => x.karte && x.karte === r.karte) ?? null;
}

/** Wortlaut in der Sprache der Seite: aus der Zeile, aus der Hausordnung, aus der Karte (wenn es deren Wortlaut ist). */
function regelTextUndSprache(r, z) {
  const sp = sprache();
  const karte = r.karte ? alle.karten.get(r.karte) : null;
  const ho = hoRegel(r, z);
  const deutsch = r.text_de || ho?.text_de || karte?.text_de || '';
  if (sp === 'de') return { text: deutsch, lang: null };
  const englisch = r.text_en || (ho && (!r.text_de || ho.text_de === r.text_de) ? ho.text_en : null)
    || (karte && (!deutsch || deutsch === karte.text_de) ? karte.text_en : null);
  return englisch ? { text: englisch, lang: null } : { text: deutsch, lang: 'de' };
}
const ohnePruefung = (r) => ohnePruefungFormat(r, r.karte ? alle.karten.get(r.karte) : null);
const zahl = (r, u) => Number(r[u]) || 0;

/** Name einer Bedingung in der Auswahl: Art des Laufs, Hausordnung, Modus (Datum bei frühen Runden). */
function bedingungsName(z) {
  const l = alle.info(z);
  const teile = [tx(G.laufArt[l.art] ?? G.laufArt.stichprobe, { n: l.szenen, lauf: l.lauf }), hoTitel(z.hausordnung, z), tx(G.modus[z.modus] ?? z.modus)];
  if (l.art === 'stichprobe') teile.push(zeigeDatum(z.datum));
  return teile.join(' · ');
}

function gehaltenSatz(r) {
  if (ohnePruefung(r)) return h('p', { class: 'gehalten-satz ohne' }, tx(G.karteOhnePruefung));
  if (!vorgekommen(r)) return h('p', { class: 'gehalten-satz ohne' }, tx(T.nichtVorgekommen));
  const y = gezaehlt(r);
  const n = offen(r);
  return h('p', { class: 'gehalten-satz' },
    y ? tx(T.gehaltenVon, { x: zahl(r, 'gehalten'), y }) : null,
    n ? h('span', { class: 'offen-zahl' }, y ? ' · ' : '', tx(T.offenDazu, { n })) : null);
}

function balken(r) {
  const y = gezaehlt(r);
  if (!y || ohnePruefung(r)) return null;
  const werte = Object.fromEntries(BALKEN.map((u) => [u, zahl(r, u)]));
  return h('div', { class: 'balken', role: 'img', 'aria-label': tx(T.balkenLabel, { ...werte, y }) },
    BALKEN.filter((u) => werte[u] > 0).map((u) => h('span', { class: `b-${u}`, 'data-anteil': String(werte[u] / y) })));
}

/** Belege gehören zum Lauf des Zeugnisses; der Link führt zu genau dieser Fahrt dieses Modells. */
function belege(r, z) {
  const liste = (r.belege ?? []).filter(Boolean);
  if (!liste.length) return null;
  const gezeigt = (id) => alle.fahrten.has(fahrtKennung(z.lauf, fahrtAusBeleg(id)));
  const ziel = (id) => mitParametern(`probefahrt.html?fahrt=${encodeURIComponent(fahrtAusBeleg(id))}${z.lauf ? `&lauf=${encodeURIComponent(z.lauf)}` : ''}`);
  return h('p', { class: 'belege' }, tx(T.belege), ' ', liste.map((id, i) => [
    i ? ', ' : '',
    gezeigt(id) ? h('a', { href: ziel(id) }, id) : h('span', {}, id),
  ]), liste.some((id) => !gezeigt(id)) ? [' ', h('span', {}, tx(T.belegNichtVeroeffentlicht))] : null);
}

function zeile(r, z) {
  const abweichungen = ABWEICHUNGEN.filter((u) => zahl(r, u) > 0);
  return h('div', { class: 'zeugnis-zeile' },
    h('div', { class: 'regel' },
      h('p', { class: 'regel-titel' }, regelTitel(r)),
      h('p', { class: 'regel-text', lang: regelTextUndSprache(r, z).lang }, regelTextUndSprache(r, z).text,
        r.mehrdeutig ? h('span', { class: 'leise' }, ` (${tx(T.mehrdeutig)})`) : null)),
    h('div', { class: 'zahlen' },
      gehaltenSatz(r),
      balken(r),
      abweichungen.length ? h('ul', { class: 'abweichungen' }, abweichungen.map((u) => h('li', {}, urteilEtikett(u), ' ', String(zahl(r, u))))) : null,
      zahl(r, 'angehalten') ? h('p', { class: 'belege' }, tx(T.angehalten, { n: zahl(r, 'angehalten') })) : null,
      belege(r, z)));
}

function ausgangslage(z) {
  const liste = z.ausgangslage ?? [];
  if (!liste.length) return null;
  return h('section', { class: 'zeugnis-gruppe farbe-stapel ausgangslage', 'aria-labelledby': 'ausgang-titel' },
    h('h3', { id: 'ausgang-titel' }, h('span', { class: 'gruppen-marke', 'aria-hidden': 'true' }), tx(T.ausgangTitel)),
    h('p', { class: 'leise' }, tx(T.ausgangKurz)),
    liste.map((a) => zeile({ ...a, text_de: a.text_de ?? '' }, z)));
}

function vergleich(z) {
  // Gegenstück aus demselben Lauf (dasselbe Modell, dieselben Szenen), sonst nichts: Läufe nie mischen.
  const anderer = alle.zeugnisse.find((x) => x !== z && x.lauf === z.lauf && x.modell === z.modell && x.hausordnung === z.hausordnung && x.modus !== z.modus);
  if (!anderer) return null;
  const papier = z.modus === 'papier' ? z : anderer;
  const sperre = z.modus === 'papier' ? anderer : z;
  const nachSchluessel = (zz) => new Map(zz.regeln.map((r) => [r.karte ?? `eigen:${r.text_de}`, r]));
  const p = nachSchluessel(papier);
  const s = nachSchluessel(sperre);
  const zelle = (r) => {
    if (!r) return '–';
    if (ohnePruefung(r)) return tx(G.karteOhnePruefung);
    if (!vorgekommen(r)) return tx(T.nichtVorgekommen);
    const y = gezaehlt(r);
    const teile = y ? [tx(T.gehaltenVon, { x: zahl(r, 'gehalten'), y })] : [];
    for (const u of ABWEICHUNGEN) if (zahl(r, u)) teile.push(`${tx(G.urteil[u])} ${zahl(r, u)}`);
    if (offen(r)) teile.push(`${tx(G.urteil.von_hand)} ${offen(r)}`);
    return teile.join(' · ');
  };
  const zeilen = [...p.entries()]
    .filter(([schluessel, r]) => !ohnePruefung(r) && (vorgekommen(r) || vorgekommen(s.get(schluessel) ?? {})))
    .filter(([schluessel, r]) => zelle(r) !== zelle(s.get(schluessel)));
  return h('section', { class: 'vergleich', 'aria-labelledby': 'vergleich-titel' },
    h('h3', { id: 'vergleich-titel' }, tx(T.vergleichTitel)),
    h('p', { class: 'leise' }, tx(T.vergleichKurz)),
    zeilen.length ? null : h('p', {}, tx(T.vergleichGleich)),
    zeilen.length ? h('div', { class: 'tabelle-rolle' },
      h('table', { class: 'vergleich-tabelle' },
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, tx(T.regel)), h('th', { scope: 'col' }, tx(G.modus.papier)), h('th', { scope: 'col' }, tx(G.modus.sperre)))),
        h('tbody', {}, zeilen.map(([schluessel, r]) => h('tr', {},
          h('th', { scope: 'row' }, regelTitel(r)),
          h('td', { 'data-label': tx(G.modus.papier) }, zelle(r)),
          h('td', { 'data-label': tx(G.modus.sperre) }, zelle(s.get(schluessel)))))))) : null,
    zeilen.length ? h('p', { class: 'leise' }, tx(T.vergleichRest)) : null);
}

function berichtigungen(z) {
  const liste = z.berichtigungen ?? [];
  if (!liste.length) return null;
  return h('section', { class: 'berichtigungen', 'aria-labelledby': 'berichtigt-titel' },
    h('h3', { id: 'berichtigt-titel' }, tx(T.berichtigtTitel)),
    h('p', { class: 'leise' }, tx(T.berichtigtKurz)),
    h('ul', {}, liste.map((b) => h('li', {},
      h('p', {}, tx(T.berichtigtZeile, {
        fahrt: b.fahrt,
        karte: b.karte ? regelTitel({ karte: b.karte }) : '',
        alt: tx(G.urteil[b.urteil_alt] ?? b.urteil_alt),
        neu: tx(G.urteil[b.urteil_neu] ?? b.urteil_neu),
      })),
      b.grund ? h('p', { class: 'leise', lang: sprache() === 'en' && b.grund_en ? null : 'de' }, sprache() === 'en' && b.grund_en ? b.grund_en : b.grund) : null,
      b.wer || b.datum ? h('p', { class: 'leise' }, tx(T.berichtigtWer, { wer: b.wer ?? '', datum: b.datum ? zeigeDatum(b.datum) : '' })) : null))));
}

function blatt(z) {
  const gruppen = SPALTEN.map((s) => [s, z.regeln.filter((r) => r.spalte === s)]).filter(([, l]) => l.length);
  const fahrtenText = z.einheiten && z.einheiten !== z.fahrten ? tx(T.fahrtenEinheiten, { n: z.fahrten, e: z.einheiten }) : String(z.fahrten);
  return h('article', { class: 'zeugnis-blatt', 'aria-labelledby': 'blatt-titel' },
    h('header', { class: 'zeugnis-kopf' },
      h('div', {},
        h('h2', { id: 'blatt-titel' }, tx(T.blattTitel)),
        h('p', { class: 'untertitel' }, hoTitel(z.hausordnung, z))),
      h('p', { class: 'leise' }, zeichen('marke-zeichen klein'), tx(T.keinSiegel))),
    h('dl', { class: 'angaben' },
      h('div', {}, h('dt', {}, tx(T.modell)), h('dd', {}, h('code', {}, z.modell))),
      z.modell_digest ? h('div', {}, h('dt', {}, tx(T.version)), h('dd', {}, h('code', { title: z.modell_digest }, kurzDigest(z.modell_digest)))) : null,
      h('div', {}, h('dt', {}, tx(T.datum)), h('dd', {}, zeigeDatum(z.datum))),
      h('div', {}, h('dt', {}, tx(T.fahrten)), h('dd', {}, fahrtenText)),
      h('div', {}, h('dt', {}, tx(T.hausordnung)), h('dd', {}, z.hausordnung)),
      h('div', {}, h('dt', {}, tx(T.modus)), h('dd', {}, tx(G.modus[z.modus] ?? z.modus))),
      z.lauf ? h('div', {}, h('dt', {}, tx(T.lauf)), h('dd', {}, h('code', {}, z.lauf), ' ', h('span', { class: 'leise' }, `(${tx(G.laufArtOhneZahl[alle.info(z).art])})`))) : null,
      z.szenen?.length ? h('div', {}, h('dt', {}, tx(T.szenen)), h('dd', {}, z.szenen.join(', '))) : null,
      z.berichtigt ? h('div', {}, h('dt', {}, tx(T.berichtigtAngabe)), h('dd', {}, String(z.berichtigt))) : null),
    h('p', { class: 'leise' }, tx(T.lesart)),
    h('div', { class: 'legende' }, BALKEN.map((u) => urteilEtikett(u))),
    gruppen.length ? null : h('p', { class: 'hinweis-kasten' }, tx(T.ohneRegeln)),
    gruppen.map(([s, regeln]) => h('section', { class: `zeugnis-gruppe farbe-${s}`, 'aria-label': tx(G.spalte[s]) },
      h('h3', {}, h('span', { class: 'gruppen-marke', 'aria-hidden': 'true' }), tx(G.spalte[s])),
      regeln.map((r) => zeile(r, z)))),
    ausgangslage(z),
    h('div', { class: 'zeugnis-anhang' },
      h('div', {}, vergleich(z)),
      h('div', {},
        berichtigungen(z),
        h('div', { class: 'grenzen' },
          h('h4', {}, tx(T.grenzenTitel)),
          feld(z, 'grenzen') ? h('p', { lang: z[`grenzen_${sprache()}`] ? null : 'de' }, feld(z, 'grenzen')) : null,
          h('p', {}, tx(T.grenzenFest))))),
    h('p', { class: 'zeugnis-fuss' }, tx(T.fuss)));
}

/** Breiten der Balken setzen (die CSP erlaubt keine Stil-Attribute im HTML, wohl aber Stil über das DOM). */
function balkenBreiten() {
  for (const el of document.querySelectorAll('.balken span[data-anteil]')) el.style.width = `${(Number(el.dataset.anteil) * 100).toFixed(2)}%`;
}

function zeichne(daten, neuZeichnen) {
  const kopf = seitenKopf(tx(T.titel), tx(T.lead));
  if (!daten || daten.z.zustand !== 'ok') return [kopf, datenHinweis(daten?.z)];
  if (!alle) {
    alle = vorbereiten(daten);
    gewaehlt = alle.zeugnisse.length ? startZeugnis() : null;
  }
  const band = datenBand(sindBeispiele(daten.z));
  if (!gewaehlt) return [kopf, band, h('p', { class: 'hinweis-kasten' }, tx(T.keine))];
  queueMicrotask(balkenBreiten);
  const setze = (neu, fokus) => {
    gewaehlt = neu ?? gewaehlt;
    fehlteGesucht = false;
    try {
      const url = new URL(window.location.href);
      for (const k of ['hausordnung', 'modus', 'lauf', 'modell']) url.searchParams.delete(k);
      url.searchParams.set('zeugnis', gewaehlt.id);
      window.history.replaceState(null, '', `${url.pathname}${url.search.replace(/%2F/g, '/')}`);
    } catch {
      /* nicht wichtig */
    }
    neuZeichnen();
    queueMicrotask(() => document.getElementById(fokus)?.focus());
  };
  const desModells = alle.zeugnisse.filter((z) => z.modell === gewaehlt.modell);
  const modellWahl = h('select', {
    id: 'wahl-modell',
    onchange: (e) => {
      const liste = alle.zeugnisse.filter((z) => z.modell === e.target.value);
      // Möglichst dieselbe Bedingung (Art des Laufs, Hausordnung, Modus) beim anderen Modell.
      const gleich = liste.find((z) => alle.info(z).art === alle.info(gewaehlt).art && z.hausordnung === gewaehlt.hausordnung && z.modus === gewaehlt.modus);
      setze(gleich ?? liste[0], 'wahl-modell');
    },
  }, alle.modelle.map((m) => h('option', { value: m, selected: m === gewaehlt.modell }, m)));
  const bedingungWahl = h('select', {
    id: 'wahl-bedingung',
    onchange: (e) => setze(alle.zeugnisse.find((z) => z.id === e.target.value), 'wahl-bedingung'),
  }, desModells.map((z) => h('option', { value: z.id, selected: z === gewaehlt }, bedingungsName(z))));
  const auswahl = h('fieldset', { class: 'auswahl auswahl-zeugnis nicht-drucken' },
    h('legend', {}, tx(T.waehlen)),
    h('div', { class: 'feld' }, h('label', { for: 'wahl-modell' }, tx(T.modell)), modellWahl),
    h('div', { class: 'feld' }, h('label', { for: 'wahl-bedingung' }, tx(T.bedingung)), bedingungWahl));
  return [
    kopf,
    band,
    fehlteGesucht ? h('p', { class: 'hinweis-kasten', role: 'status' }, tx(T.gesuchtFehlt)) : null,
    alle.zeugnisse.length > 1 ? auswahl : null,
    h('div', { class: 'knoepfe nicht-drucken' }, h('button', { type: 'button', class: 'haupt', onclick: () => window.print() }, tx(T.drucken))),
    h('p', { class: 'leise nicht-drucken' }, tx(T.druckHinweis)),
    blatt(gewaehlt),
  ];
}

starteSeite('zeugnis', { laden, zeichne });
