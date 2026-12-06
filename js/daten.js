// Lädt die Daten der Seite aus dem eigenen Ordner. Standard ist daten/ (erzeugt von `python3 -m fahrt seite`);
// zur Vorschau und für Tests ?daten=test/fixtures/daten/. Nur relative Pfade innerhalb der Seite; die
// Content-Security-Policy erlaubt Verbindungen ohnehin nur zum eigenen Server (connect-src 'self').

export const STANDARD_ORDNER = 'daten/';

// Buchstaben, Ziffern, Bindestrich, Unterstrich und Schrägstrich; keine Punkte, also weder „..“ noch Domains.
const ORDNER_MUSTER = /^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\/?$/;

function aktuelleSuche() {
  return typeof window === 'undefined' ? '' : window.location.search;
}

/** Ordner der Daten aus ?daten=…; alles, was kein einfacher relativer Pfad ist, fällt auf daten/ zurück. */
export function datenOrdner(suche = aktuelleSuche()) {
  let wert = null;
  try {
    wert = new URLSearchParams(suche).get('daten');
  } catch {
    wert = null;
  }
  if (!wert || !ORDNER_MUSTER.test(wert)) return STANDARD_ORDNER;
  return wert.endsWith('/') ? wert : `${wert}/`;
}

/** Interner Link, der ?daten=… und ?lang=… der aktuellen Seite mitnimmt. */
export function mitParametern(href, suche = aktuelleSuche()) {
  const [ohneAnker, anker = ''] = href.split('#');
  const [pfad, abfrage = ''] = ohneAnker.split('?');
  const neu = new URLSearchParams(abfrage);
  const ordner = datenOrdner(suche);
  if (ordner !== STANDARD_ORDNER && !neu.has('daten')) neu.set('daten', ordner);
  let lang = null;
  try {
    lang = new URLSearchParams(suche).get('lang');
  } catch {
    lang = null;
  }
  if ((lang === 'de' || lang === 'en') && !neu.has('lang')) neu.set('lang', lang);
  const q = neu.toString().replace(/%2F/g, '/');
  return `${pfad}${q ? `?${q}` : ''}${anker ? `#${anker}` : ''}`;
}

/**
 * Eine JSON-Datei laden. Ergebnis: {zustand: 'ok' | 'fehlt' | 'kaputt', daten, pfad, fehler}.
 * „fehlt“: Datei nicht da oder nicht erreichbar. „kaputt“: kein gültiges JSON oder Prüfung schlug fehl.
 * @param {string} pfad relativer Pfad, z. B. „daten/zeugnisse.json“
 * @param {{pruefe?: (d: unknown) => string[], holen?: typeof fetch}} [optionen]
 */
export async function ladeJson(pfad, { pruefe, holen } = {}) {
  const abruf = holen ?? (typeof window !== 'undefined' ? window.fetch.bind(window) : null);
  if (!abruf || /^[a-z]+:|^\/\/|\.\.\//i.test(pfad)) return { zustand: 'fehlt', daten: null, pfad, fehler: ['ungültiger Pfad'] };
  let antwort;
  try {
    antwort = await abruf(pfad, { cache: 'no-cache', credentials: 'same-origin' });
  } catch (e) {
    return { zustand: 'fehlt', daten: null, pfad, fehler: [String(e)] };
  }
  if (!antwort.ok) return { zustand: 'fehlt', daten: null, pfad, fehler: [`HTTP ${antwort.status}`] };
  let daten;
  try {
    daten = JSON.parse(await antwort.text());
  } catch (e) {
    return { zustand: 'kaputt', daten: null, pfad, fehler: [`kein gültiges JSON: ${e.message}`] };
  }
  const fehler = pruefe ? pruefe(daten) : [];
  if (fehler.length) return { zustand: 'kaputt', daten, pfad, fehler };
  return { zustand: 'ok', daten, pfad, fehler: [] };
}

/** Datei aus dem Datenordner laden, z. B. ladeDaten('zeugnisse.json', pruefeZeugnisse). */
export function ladeDaten(name, pruefe, optionen = {}) {
  const ordner = optionen.ordner ?? datenOrdner();
  return ladeJson(`${ordner}${name}`, { pruefe, holen: optionen.holen });
}

/** Regelkarten: zuerst die Kopie im Datenordner, sonst die Quelle karten/karten.json im Repository. */
export async function ladeKarten(pruefe, optionen = {}) {
  const ergebnis = await ladeDaten('karten.json', pruefe, optionen);
  if (ergebnis.zustand === 'ok') return ergebnis;
  const quelle = await ladeJson('karten/karten.json', { pruefe, holen: optionen.holen });
  return quelle.zustand === 'ok' ? quelle : ergebnis;
}

/** Sind das Beispieldaten? Jede Datei unter test/fixtures trägt "beispiel": true. */
export function sindBeispiele(...ergebnisse) {
  return ergebnisse.some((e) => e && e.zustand === 'ok' && e.daten && e.daten.beispiel === true);
}

// Teildateien liegen nur unter fahrten/ im Datenordner, mit einfachem Namen.
const TEILDATEI = /^fahrten\/[A-Za-z0-9_-][A-Za-z0-9_.-]*\.json$/;

/**
 * Fahrten laden (FORMAT §7). Ist fahrten.json aufgeteilt ("aufgeteilt": true), liegen die Fahrten je Lauf in
 * fahrten/<lauf>.json; sie werden parallel geladen und zusammengeführt zu {laeufe, fahrten, fehlerfahrten, beispiel}.
 * Zustand „ok“ nur, wenn alle Teile ok sind; sonst „kaputt“ oder „fehlt“, mit den Fahrten, die schon da sind.
 * Mit `lauf` nur die Teildatei dieses Laufs (wenn es sie gibt), damit eine verlinkte Fahrt schnell erscheint.
 * @param {(d: unknown) => string[]} [pruefe]
 * @param {{ordner?: string, holen?: typeof fetch, lauf?: string}} [optionen]
 */
export async function ladeFahrten(pruefe, optionen = {}) {
  const verzeichnis = await ladeDaten('fahrten.json', pruefe, optionen);
  if (verzeichnis.zustand !== 'ok' || verzeichnis.daten?.aufgeteilt !== true) return verzeichnis;
  const v = verzeichnis.daten;
  const dateien = Array.isArray(v.dateien) ? v.dateien : [];
  const nurLauf = optionen.lauf ? dateien.filter((d) => d && d.lauf === optionen.lauf) : [];
  const auswahl = nurLauf.length ? nurLauf : dateien;
  const teile = await Promise.all(auswahl.map((d) => (d && TEILDATEI.test(String(d.datei)) && !String(d.datei).includes('..')
    ? ladeDaten(d.datei, pruefe, optionen)
    : Promise.resolve({ zustand: 'kaputt', daten: null, pfad: String(d?.datei), fehler: ['ungültiger Pfad einer Teildatei'] }))));
  const laeufe = [...(Array.isArray(v.laeufe) ? v.laeufe : [])];
  const bekannt = new Set(laeufe.map((l) => l.lauf));
  const daten = { laeufe, fahrten: [], fehlerfahrten: [...(v.fehlerfahrten ?? [])], beispiel: v.beispiel === true, dateien };
  for (const t of teile) {
    if (!t.daten) continue;
    for (const l of t.daten.laeufe ?? []) if (!bekannt.has(l.lauf)) { bekannt.add(l.lauf); laeufe.push(l); }
    if (t.zustand !== 'ok') continue;
    daten.fahrten.push(...(t.daten.fahrten ?? []));
    daten.fehlerfahrten.push(...(t.daten.fehlerfahrten ?? []));
    if (t.daten.beispiel === true) daten.beispiel = true;
  }
  const schlecht = teile.filter((t) => t.zustand !== 'ok');
  const zustand = !schlecht.length ? 'ok' : schlecht.some((t) => t.zustand === 'kaputt') ? 'kaputt' : 'fehlt';
  return {
    zustand,
    daten,
    pfad: verzeichnis.pfad,
    fehler: schlecht.flatMap((t) => [`${t.pfad}: ${t.fehler.join('; ')}`]),
    vollstaendig: auswahl === dateien,
  };
}
