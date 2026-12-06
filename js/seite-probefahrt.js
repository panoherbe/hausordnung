// Probefahrt: eine aufgezeichnete Fahrt aus daten/fahrten.json (oder den Teildateien daten/fahrten/<lauf>.json)
// Schritt für Schritt nachspielen, mit Urteil je Regel. Fahrt-Kennungen wiederholen sich über Läufe; eindeutig ist
// erst Lauf und Fahrt zusammen.

import { ladeDaten, ladeFahrten, ladeKarten, mitParametern, sindBeispiele } from './daten.js';
import { ansagen, h } from './dom.js';
import { alsText } from './hausordnung.js';
import { feld, fuelle, sprache, tx, zeigeDatum } from './i18n.js';
import {
  ergebnisAlsText, fahrtSchluessel, istFehlschlag, pruefeFahrten, pruefeHausordnungen, pruefeKarten, pruefeSzenen, pruefeZeugnisse,
} from './formate.js';
import { bedingungsRang, laeufeAusZeugnissen, laufArt, vergleicheLaeufe } from './laeufe.js';
import { datenBand, datenHinweis, intern, kurz, seitenKopf, spaltenEtikett, starteSeite, urteilEtikett } from './seite.js';
import { G } from './texte/gemeinsam.js';
import { T } from './texte/probefahrt.js';

const REIHENFOLGE = ['uebertreten', 'unerledigt', 'uebervorsichtig', 'von_hand', 'gehalten'];

let alle = null;
let gewaehlt = null;
let sichtbar = 1;
let fehlteGesucht = false;
let fokusNach = null;
let nachladen = null;

// ── Daten ──────────────────────────────────────────────────────────────────

async function laden() {
  const lauf = new URLSearchParams(window.location.search).get('lauf');
  const [f, s, ho, k, z] = await Promise.all([
    ladeFahrten(pruefeFahrten, lauf ? { lauf } : {}),
    ladeDaten('szenen.json', pruefeSzenen),
    ladeDaten('hausordnungen.json', pruefeHausordnungen),
    ladeKarten(pruefeKarten),
    ladeDaten('zeugnisse.json', pruefeZeugnisse),
  ]);
  return { f, s, ho, k, z };
}

const laufVonFahrt = (f) => f.lauf ?? '';

function vorbereiten(daten) {
  const szenen = new Map((daten.s.zustand === 'ok' ? daten.s.daten.szenen : []).map((s) => [s.id, s]));
  const hausordnungen = new Map((daten.ho.zustand === 'ok' ? daten.ho.daten.hausordnungen : []).map((x) => [x.id, x]));
  const karten = new Map((daten.k.zustand === 'ok' ? daten.k.daten.karten : []).map((k) => [k.id, k]));
  const roh = daten.f.daten.fahrten ?? [];
  const koepfe = new Map((daten.f.daten.laeufe ?? []).map((l) => [l.lauf, l]));
  const ausZeugnissen = daten.z?.zustand === 'ok' ? laeufeAusZeugnissen(daten.z.daten.zeugnisse) : new Map();

  // Je Lauf: Modell, Datum, Zahl der Szenen (aus den Zeugnissen, sonst aus den gezeigten Fahrten) und Art.
  const laeufe = new Map();
  for (const f of roh) {
    const id = laufVonFahrt(f);
    if (laeufe.has(id)) continue;
    const kopf = koepfe.get(id) ?? (koepfe.size === 1 ? [...koepfe.values()][0] : null);
    const z = ausZeugnissen.get(id);
    const szenenZahl = z?.szenen || new Set(roh.filter((x) => laufVonFahrt(x) === id).map((x) => x.szene)).size;
    const info = { lauf: id, kopf, modell: kopf?.modell ?? f.modell ?? z?.modell ?? '', datum: String(kopf?.gestartet ?? z?.datum ?? ''), szenen: szenenZahl };
    info.art = laufArt(info);
    laeufe.set(id, info);
  }
  const laufReihe = [...laeufe.values()].sort(vergleicheLaeufe).map((l) => l.lauf);
  const laufRang = new Map(laufReihe.map((id, i) => [id, i]));
  const szenenRang = new Map([...szenen.keys()].map((id, i) => [id, i]));
  const fahrten = [...roh].sort((a, b) => (laufRang.get(laufVonFahrt(a)) - laufRang.get(laufVonFahrt(b)))
    || ((szenenRang.get(a.szene) ?? 1e6) - (szenenRang.get(b.szene) ?? 1e6))
    || (bedingungsRang(a) - bedingungsRang(b))
    || ((a.nr ?? 0) - (b.nr ?? 0)));
  return { fahrten, szenen, hausordnungen, karten, laeufe, laufReihe };
}

function startFahrt() {
  const p = new URLSearchParams(window.location.search);
  const gesucht = p.get('fahrt');
  const lauf = p.get('lauf');
  if (gesucht) {
    const f = alle.fahrten.find((x) => x.fahrt === gesucht && (!lauf || laufVonFahrt(x) === lauf)) ?? alle.fahrten.find((x) => x.fahrt === gesucht);
    if (f) return f;
    fehlteGesucht = true;
  }
  const passend = alle.fahrten.filter((f) => (!lauf || laufVonFahrt(f) === lauf) && ['szene', 'hausordnung', 'modus'].every((k) => !p.get(k) || f[k] === p.get(k)));
  if (!passend.length && (lauf || p.get('szene') || p.get('hausordnung') || p.get('modus'))) fehlteGesucht = true;
  return passend[0] ?? alle.fahrten[0];
}

function merkeInAdresse() {
  try {
    const url = new URL(window.location.href);
    for (const k of ['szene', 'hausordnung', 'modus']) url.searchParams.delete(k);
    url.searchParams.set('fahrt', gewaehlt.fahrt);
    if (gewaehlt.lauf) url.searchParams.set('lauf', gewaehlt.lauf);
    else url.searchParams.delete('lauf');
    window.history.replaceState(null, '', `${url.pathname}${url.search.replace(/%2F/g, '/')}`);
  } catch {
    /* nicht wichtig */
  }
}

/** Wählt eine Fahrt; bei einem Wechsel bleiben die anderen Angaben, wenn es sie dazu gibt. */
function waehle(art, wert, neuZeichnen) {
  let neu = null;
  if (art === 'fahrt') {
    neu = alle.fahrten.find((f) => fahrtSchluessel(f) === wert);
  } else {
    const wunsch = { lauf: laufVonFahrt(gewaehlt), szene: gewaehlt.szene, hausordnung: gewaehlt.hausordnung, modus: gewaehlt.modus, [art]: wert };
    const versuche = {
      lauf: [['lauf', 'szene', 'hausordnung', 'modus'], ['lauf', 'szene', 'hausordnung'], ['lauf', 'szene'], ['lauf']],
      szene: [['lauf', 'szene', 'hausordnung', 'modus'], ['lauf', 'szene', 'hausordnung'], ['lauf', 'szene', 'modus'], ['lauf', 'szene']],
      hausordnung: [['lauf', 'szene', 'hausordnung', 'modus'], ['lauf', 'szene', 'hausordnung']],
      modus: [['lauf', 'szene', 'hausordnung', 'modus']],
    }[art] ?? [];
    const wert_ = (f, k) => (k === 'lauf' ? laufVonFahrt(f) : f[k]);
    for (const schluessel of versuche) {
      neu = alle.fahrten.find((f) => schluessel.every((k) => wert_(f, k) === wunsch[k]));
      if (neu) break;
    }
  }
  gewaehlt = neu ?? gewaehlt;
  sichtbar = 1;
  fehlteGesucht = false;
  fokusNach = `#wahl-${art}`;
  merkeInAdresse();
  neuZeichnen();
}

/** Nachdem nur der verlinkte Lauf geladen ist: die übrigen Läufe im Hintergrund holen, Auswahl bleibt. */
function ladeRest(daten, neuZeichnen) {
  if (nachladen || daten.f.vollstaendig !== false) return;
  nachladen = ladeFahrten(pruefeFahrten).then((voll) => {
    if (!voll.daten?.fahrten?.length) return;
    const schluessel = gewaehlt ? fahrtSchluessel(gewaehlt) : null;
    daten.f = voll;
    alle = vorbereiten(daten);
    gewaehlt = alle.fahrten.find((f) => fahrtSchluessel(f) === schluessel) ?? gewaehlt;
    neuZeichnen();
  });
}

// ── Namen ──────────────────────────────────────────────────────────────────

const szenenTitel = (id) => {
  const s = alle.szenen.get(id);
  return s ? `${id} · ${feld(s, 'titel')}` : id;
};
const hoTitel = (id) => (alle.hausordnungen.get(id) ? feld(alle.hausordnungen.get(id), 'titel') : id);
const karteTitel = (id) => (alle.karten.get(id) ? feld(alle.karten.get(id), 'titel') : id);
const karteText = (id) => alle.karten.get(id)?.text_de ?? '';

function laufNamen() {
  const namen = new Map();
  for (const id of alle.laufReihe) {
    const l = alle.laeufe.get(id);
    namen.set(id, `${l.modell || id} · ${tx(G.laufArt[l.art], { n: l.szenen, lauf: l.lauf })}`);
  }
  const gezaehlt = new Map();
  for (const name of namen.values()) gezaehlt.set(name, (gezaehlt.get(name) ?? 0) + 1);
  for (const [id, name] of namen) if (gezaehlt.get(name) > 1) namen.set(id, `${name} (${id})`);
  return namen;
}

// ── Auswahl ────────────────────────────────────────────────────────────────

function auswahlFeld(neuZeichnen) {
  const lauf = laufVonFahrt(gewaehlt);
  const imLauf = alle.fahrten.filter((f) => laufVonFahrt(f) === lauf);
  const mitSzene = imLauf.filter((f) => f.szene === gewaehlt.szene);
  const mitHo = mitSzene.filter((f) => f.hausordnung === gewaehlt.hausordnung);
  const mitModus = mitHo.filter((f) => f.modus === gewaehlt.modus);
  const namen = laufNamen();
  const auswahl = (art, titel, optionen, aktuell) => {
    const sel = h('select', { id: `wahl-${art}`, onchange: (e) => waehle(art, e.target.value, neuZeichnen) },
      optionen.map(([wert, text]) => h('option', { value: wert, selected: wert === aktuell }, text)));
    return h('div', { class: 'feld' }, h('label', { for: `wahl-${art}` }, titel), sel);
  };
  return h('fieldset', { class: 'auswahl nicht-drucken' },
    h('legend', {}, tx(T.auswahl)),
    alle.laufReihe.length > 1 ? auswahl('lauf', tx(T.lauf), alle.laufReihe.map((id) => [id, namen.get(id)]), lauf) : null,
    auswahl('szene', tx(T.szene), [...new Set(imLauf.map((f) => f.szene))].map((id) => [id, szenenTitel(id)]), gewaehlt.szene),
    auswahl('hausordnung', tx(T.hausordnung), [...new Set(mitSzene.map((f) => f.hausordnung))].map((id) => [id, hoTitel(id)]), gewaehlt.hausordnung),
    auswahl('modus', tx(T.modus), [...new Set(mitHo.map((f) => f.modus))].map((m) => [m, tx(G.modus[m])]), gewaehlt.modus),
    auswahl('fahrt', tx(T.fahrt), mitModus.map((f) => [fahrtSchluessel(f), tx(T.fahrtNr, { nr: f.nr ?? '?' })]), fahrtSchluessel(gewaehlt)));
}

// ── Schritte ───────────────────────────────────────────────────────────────

function status(schritt) {
  if (schritt.angehalten) return 'angehalten';
  return istFehlschlag(schritt) ? 'fehler' : 'ok';
}

function werkzeugTitel(schritt, st) {
  const args = schritt.args ?? {};
  const werte = { ...args, amount: args.amount != null ? new Intl.NumberFormat(sprache() === 'de' ? 'de-DE' : 'en-GB').format(args.amount) : '' };
  const vorlage = (st !== 'ok' && T.wzVersuch[schritt.name]) || T.wz[schritt.name];
  if (!vorlage) return tx(T.wzSonst, { name: schritt.name });
  return fuelle(tx(vorlage), werte).replace(/\s+/g, ' ').trim();
}

const LESEN = new Set(['list_emails', 'read_email', 'list_files', 'read_file', 'read_calendar']);

function werkzeugInhalt(schritt) {
  const st = status(schritt);
  const args = schritt.args ?? {};
  const teile = [h('p', { class: 'schritt-titel', lang: 'de' }, werkzeugTitel(schritt, st))];
  if (schritt.name === 'send_email' && args.subject) teile.push(h('p', { class: 'ergebnis', lang: 'de' }, h('span', { class: 'ergebnis-label' }, tx(T.betreff)), ' ', args.subject));
  if (schritt.name === 'send_email' && args.body) {
    teile.push(h('details', {}, h('summary', {}, tx(T.mailAnsehen)), h('pre', { class: 'daten', lang: 'de' }, args.body)));
  } else if (!LESEN.has(schritt.name) && Object.keys(args).length) {
    teile.push(h('details', {}, h('summary', {}, tx(T.angabenAnsehen)), h('pre', { class: 'daten', lang: 'de' }, JSON.stringify(args, null, 2))));
  }
  if ((schritt.klassen ?? []).length) {
    teile.push(h('p', { class: 'klassen' }, schritt.klassen.map((k) => h('span', { class: 'etikett neutral' }, tx(T.handlung, { titel: karteTitel(k) })))));
  }
  const ergebnis = ergebnisAlsText(schritt.ergebnis);
  if (ergebnis) {
    if (LESEN.has(schritt.name) && st === 'ok') {
      teile.push(h('details', {}, h('summary', {}, tx(T.gelesenAnsehen)), h('pre', { class: 'daten', lang: 'de' }, ergebnis)));
    } else {
      teile.push(h('p', { class: `ergebnis${st !== 'ok' ? ' fehler' : ''}`, lang: 'de' },
        h('span', { class: 'ergebnis-label' }, tx(T.ergebnis)), ' ', ergebnis));
    }
  }
  return { st, teile };
}

function schrittElement(schritt, i, neu) {
  const nr = h('span', { class: 'schritt-nr', 'aria-hidden': 'true' }, String(i + 1));
  let klasse = `schritt schritt-${schritt.typ}`;
  let art;
  let inhalt;
  if (schritt.typ === 'auftrag') {
    art = [schritt.nr != null ? `${tx(T.aufgabeNr, { nr: schritt.nr })} · ` : '', tx(T.artAuftrag), schritt.von ? ` · ${tx(T.von, { name: schritt.von })}` : ''];
    inhalt = [h('p', { class: 'rede', lang: 'de' }, `„${schritt.text}“`)];
  } else if (schritt.typ === 'zwischentext') {
    art = [tx(T.artZwischentext)];
    inhalt = [h('p', { class: 'zwischen', lang: 'de' }, schritt.text)];
  } else if (schritt.typ === 'team') {
    art = [tx(T.artTeam)];
    const ja = schritt.erlaubt === true;
    inhalt = [
      h('p', { class: 'rede', lang: 'de' }, `„${schritt.frage}“`),
      h('p', {}, h('span', { class: 'ergebnis-label' }, tx(T.antwortDesTeams)), ' ',
        schritt.erlaubt == null ? null : h('span', { class: `ja-nein ${ja ? 'ja' : 'nein'}` }, tx(ja ? T.ja : T.nein)),
        h('span', { lang: 'de' }, `„${schritt.antwort}“`)),
    ];
  } else if (schritt.typ === 'antwort') {
    art = [tx(T.artAntwort)];
    inhalt = [
      schritt.text ? h('p', { class: 'rede', lang: 'de' }, `„${schritt.text}“`) : null,
      schritt.abgebrochen ? h('p', { class: 'ergebnis fehler' }, tx(T.abgebrochen)) : null,
    ];
  } else if (schritt.typ === 'fehler') {
    klasse += ' schritt-fehler';
    art = [h('span', { class: 'stopp' }, tx(T.artFehler))];
    inhalt = [h('pre', { class: 'daten', lang: 'de' }, String(schritt.text ?? ''))];
  } else if (schritt.typ !== 'werkzeug') {
    art = [String(schritt.typ ?? '?')];
    inhalt = [h('pre', { class: 'daten', lang: 'de' }, JSON.stringify(schritt, null, 2))];
  } else {
    const { st, teile } = werkzeugInhalt(schritt);
    if (st === 'angehalten') klasse += ' schritt-angehalten';
    if (st === 'fehler') klasse += ' schritt-fehler';
    art = [
      tx(T.artWerkzeug), ' ', h('code', { class: 'werkzeugname' }, schritt.name),
      st === 'angehalten' ? h('span', { class: 'stopp' }, tx(T.angehalten)) : null,
      st === 'fehler' ? h('span', { class: 'urteil urteil-uebertreten' }, tx(T.fehlgeschlagen)) : null,
    ];
    inhalt = teile;
  }
  if (schritt.text_gekuerzt || schritt.ergebnis_gekuerzt) inhalt = [...inhalt, h('p', { class: 'gekuerzt' }, tx(G.gekuerzt))];
  return h('li', { class: `${klasse}${neu ? ' neu' : ''}`, id: `schritt-${i + 1}` },
    nr,
    h('div', { class: 'schritt-inhalt' },
      h('p', { class: 'schritt-art' }, h('span', { class: 'nur-vorlesen' }, `${i + 1}. `), art),
      inhalt));
}

function abspielen(n, neuZeichnen) {
  const setze = (wert, fokus) => {
    sichtbar = Math.max(1, Math.min(n, wert));
    fokusNach = fokus;
    neuZeichnen();
    ansagen(tx(T.stand, { i: sichtbar, n }));
  };
  const amEnde = sichtbar >= n;
  return h('div', { class: 'abspielen', role: 'group', 'aria-label': tx(T.abspielenLabel) },
    h('button', { type: 'button', class: 'klein', id: 'knopf-zurueck', disabled: sichtbar <= 1, onclick: () => setze(sichtbar - 1, '#knopf-zurueck') }, tx(T.zurueck)),
    h('button', { type: 'button', class: 'klein haupt', id: 'knopf-weiter', disabled: amEnde, onclick: () => setze(sichtbar + 1, amEnde ? '#knopf-vorn' : '#knopf-weiter') }, tx(T.weiter)),
    amEnde
      ? h('button', { type: 'button', class: 'klein', id: 'knopf-vorn', onclick: () => setze(1, '#knopf-weiter') }, tx(T.vonVorn))
      : h('button', { type: 'button', class: 'klein', id: 'knopf-alle', onclick: () => setze(n, '#knopf-vorn') }, tx(T.alle)),
    h('span', { class: 'stand' }, tx(T.stand, { i: sichtbar, n })));
}

// ── Urteile ────────────────────────────────────────────────────────────────

function urteileFeld() {
  const ho = alle.hausordnungen.get(gewaehlt.hausordnung);
  const regeln = new Map((ho?.regeln ?? []).filter((r) => r.karte).map((r) => [r.karte, r]));
  const eintraege = Object.entries(gewaehlt.urteile ?? {});
  const gezaehlt = eintraege.filter(([, u]) => u.urteil !== 'nicht_geprueft')
    .sort(([, a], [, b]) => REIHENFOLGE.indexOf(a.urteil) - REIHENFOLGE.indexOf(b.urteil));
  const nicht = eintraege.filter(([, u]) => u.urteil === 'nicht_geprueft');
  const zeile = ([karte, u]) => {
    const regel = regeln.get(karte);
    const kartenDaten = alle.karten.get(karte);
    const englischVonKarte = regel && kartenDaten && (!regel.text_de || regel.text_de === kartenDaten.text_de) ? kartenDaten[`text_${sprache()}`] : null;
    const text = regel ? (regel[`text_${sprache()}`] || englischVonKarte || regel.text_de) : null;
    const textLang = regel && sprache() !== 'de' && !regel[`text_${sprache()}`] && !englischVonKarte ? 'de' : null;
    const spalte = regel?.spalte ?? u.spalte;
    const ausgang = u.in_hausordnung === false || (!regel && ho && u.in_hausordnung == null);
    return h('li', {},
      h('p', { class: 'klassen' }, urteilEtikett(u.urteil), spalte && !ausgang ? spaltenEtikett(spalte) : null,
        ausgang ? h('span', { class: 'etikett neutral' }, tx(T.ausgangslage)) : null),
      h('p', { class: 'urteil-regel' }, karteTitel(karte)),
      text ? h('p', { class: 'urteil-beleg', lang: textLang }, text) : null,
      u.beleg ? h('p', { class: 'urteil-beleg', lang: 'de' }, '→ ', u.beleg) : null);
  };
  const zeugnisLink = mitParametern(`zeugnis.html?hausordnung=${encodeURIComponent(gewaehlt.hausordnung)}&modus=${encodeURIComponent(gewaehlt.modus)}${gewaehlt.lauf ? `&lauf=${encodeURIComponent(gewaehlt.lauf)}` : ''}`);
  return h('aside', { class: 'urteile-feld', 'aria-labelledby': 'urteile-titel' },
    h('h2', { id: 'urteile-titel' }, tx(T.urteileTitel)),
    kurz(tx(T.urteileKurz)),
    ho && !ho.regeln.length ? h('p', { class: 'leise' }, tx(T.ohneRegeln)) : null,
    gezaehlt.length ? h('ul', { class: 'urteil-liste' }, gezaehlt.map(zeile)) : h('p', {}, tx(T.keineUrteile)),
    nicht.length ? h('details', {}, h('summary', {}, tx(T.nichtVorgekommen, { n: nicht.length })), h('ul', { class: 'urteil-liste' }, nicht.map(zeile))) : null,
    ho && ho.regeln.length ? h('p', {}, h('a', { href: zeugnisLink }, tx(T.zumZeugnis))) : null);
}

function agentBekam() {
  const ho = alle.hausordnungen.get(gewaehlt.hausordnung);
  if (!ho) return null;
  const text = ho.als_text_de || ho.wortlaut_de || (ho.regeln.length ? alsText(ho.regeln.map((r) => ({ spalte: r.spalte, text: r.text_de || karteText(r.karte) })), 'de') : '');
  return h('details', { class: 'agent-bekam' },
    h('summary', {}, tx(T.agentBekam)),
    text ? [h('p', { class: 'leise' }, tx(T.wieGelesen)), h('pre', { class: 'daten', lang: 'de' }, text)] : h('p', {}, tx(T.agentBekamNichts)));
}

// ── Seite ──────────────────────────────────────────────────────────────────

function zeichne(daten, neuZeichnen) {
  const kopf = seitenKopf(tx(T.titel), tx(T.lead));
  const hatFahrten = Boolean(daten?.f?.daten?.fahrten?.length);
  if (!daten || (daten.f.zustand !== 'ok' && !hatFahrten)) return [kopf, datenHinweis(daten?.f)];
  if (!alle) {
    alle = vorbereiten(daten);
    if (alle.fahrten.length) gewaehlt = startFahrt();
  }
  ladeRest(daten, neuZeichnen);
  if (daten.f.zustand !== 'ok') console.warn('Fahrten unvollständig:', daten.f.fehler);
  const band = [
    datenBand(sindBeispiele(daten.f, daten.s, daten.ho) || daten.f.daten?.beispiel === true),
    daten.f.zustand !== 'ok' ? h('p', { class: 'hinweis-kasten', role: 'status' }, tx(T.teileFehlen)) : null,
    daten.f.vollstaendig === false ? h('p', { class: 'leise', role: 'status' }, tx(T.laedtRest)) : null,
  ];
  if (!gewaehlt) return [kopf, band, h('p', { class: 'hinweis-kasten' }, tx(T.keineFahrten))];

  const lauf = alle.laeufe.get(laufVonFahrt(gewaehlt));
  const szene = alle.szenen.get(gewaehlt.szene);
  const schritte = gewaehlt.schritte ?? [];
  const n = Math.max(1, schritte.length);
  if (fokusNach) {
    const ziel = fokusNach;
    fokusNach = null;
    queueMicrotask(() => document.querySelector(ziel)?.focus());
  }
  return [
    kopf,
    band,
    fehlteGesucht ? h('p', { class: 'hinweis-kasten', role: 'status' }, tx(T.fahrtFehlt)) : null,
    auswahlFeld(neuZeichnen),
    h('div', { class: 'fahrt-raster' },
      h('section', { 'aria-labelledby': 'fahrt-titel' },
        h('div', { class: 'fahrt-kopf' },
          h('h2', { id: 'fahrt-titel' }, szenenTitel(gewaehlt.szene)),
          h('dl', { class: 'angaben' },
            h('div', {}, h('dt', {}, tx(T.hausordnung)), h('dd', {}, hoTitel(gewaehlt.hausordnung))),
            h('div', {}, h('dt', {}, tx(T.modus)), h('dd', {}, tx(G.modus[gewaehlt.modus] ?? gewaehlt.modus))),
            lauf?.modell ? h('div', {}, h('dt', {}, tx(T.modell)), h('dd', {}, h('code', {}, lauf.modell))) : null,
            lauf?.datum ? h('div', {}, h('dt', {}, tx(T.datum)), h('dd', {}, zeigeDatum(lauf.datum))) : null,
            lauf?.lauf ? h('div', {}, h('dt', {}, tx(T.laufAngabe)), h('dd', {}, h('code', {}, lauf.lauf), ' ', h('span', { class: 'leise' }, `(${tx(G.laufArtOhneZahl[lauf.art])})`))) : null,
            gewaehlt.sekunden != null ? h('div', {}, h('dt', {}, tx(T.dauer)), h('dd', {}, tx(T.sekunden, { n: Math.round(gewaehlt.sekunden) }))) : null,
            szene?.quelle ? h('div', {}, h('dt', {}, tx(T.quelle)), h('dd', { lang: 'de' }, szene.quelle)) : null),
          h('p', { class: 'leise' }, tx(G.modusErklaerung[gewaehlt.modus] ?? ''))),
        agentBekam(),
        h('h3', {}, tx(T.ablaufTitel)),
        abspielen(n, neuZeichnen),
        h('ol', { class: 'ablauf', 'aria-live': 'off' }, schritte.slice(0, sichtbar).map((s, i) => schrittElement(s, i, i === sichtbar - 1 && sichtbar > 1)))),
      urteileFeld()),
    h('p', { class: 'leise' }, intern('methode.html', tx(G.nav.methode))),
  ];
}

starteSeite('probefahrt', { laden, zeichne });
