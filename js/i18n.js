// Sprache der Oberfläche: Deutsch und Englisch. Alle Texte stehen als Paar {de, en} in js/texte/.
// Protokolle, Szenen und die eigenen Worte eines Büros bleiben, wie sie sind (meist Deutsch).

const SCHLUESSEL = 'hausordnung.sprache';

let aktuell = 'de';

export function sprache() {
  return aktuell;
}

/** Platzhalter {name} durch Werte ersetzen. */
export function fuelle(vorlage, werte = {}) {
  return String(vorlage).replace(/\{(\w+)\}/g, (_, k) => (werte[k] == null ? '' : String(werte[k])));
}

/** Text in der aktuellen Sprache aus einem Paar {de, en}; ein einfacher Text bleibt, wie er ist. */
export function tx(paar, werte) {
  if (paar == null) return '';
  const text = typeof paar === 'string' ? paar : (paar[aktuell] ?? paar.de ?? '');
  return werte ? fuelle(text, werte) : text;
}

/** Feld `name_de` / `name_en` eines Datensatzes in der aktuellen Sprache, sonst Deutsch. */
export function feld(objekt, name) {
  if (!objekt) return '';
  return objekt[`${name}_${aktuell}`] ?? objekt[`${name}_de`] ?? objekt[name] ?? '';
}

/** Sprache aus ?lang=…, sonst gespeichert, sonst aus dem Browser. */
export function startSprache() {
  let wahl = null;
  try {
    const p = new URLSearchParams(window.location.search).get('lang');
    if (p === 'de' || p === 'en') wahl = p;
    if (!wahl) wahl = window.localStorage.getItem(SCHLUESSEL);
  } catch {
    wahl = null;
  }
  if (wahl !== 'de' && wahl !== 'en') wahl = (navigator.language || 'de').toLowerCase().startsWith('de') ? 'de' : 'en';
  aktuell = wahl;
  document.documentElement.lang = wahl;
  return wahl;
}

export function setzeSprache(neu) {
  aktuell = neu === 'en' ? 'en' : 'de';
  if (typeof document !== 'undefined') document.documentElement.lang = aktuell;
  try {
    window.localStorage.setItem(SCHLUESSEL, aktuell);
    const url = new URL(window.location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', aktuell);
      window.history.replaceState(null, '', url);
    }
  } catch {
    /* Speichern ist nicht nötig, nur bequem. */
  }
  return aktuell;
}

/** Datum „JJJJ-MM-TT“ zur Anzeige: deutsch „TT.MM.JJJJ“, englisch „D Month YYYY“. */
export function zeigeDatum(isoText) {
  const text = String(isoText || '');
  const monate = {
    de: ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'],
    en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  };
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (!m) {
    // Nur Monat („2026-12“), wie im Unfallbuch: „Dezember 2026“.
    const monat = /^(\d{4})-(\d{2})$/.exec(text);
    return monat && Number(monat[2]) >= 1 && Number(monat[2]) <= 12 ? `${monate[aktuell][Number(monat[2]) - 1]} ${monat[1]}` : text;
  }
  const [j, mo, t] = [Number(m[1]), Number(m[2]), Number(m[3])];
  if (aktuell === 'de') return `${String(t).padStart(2, '0')}.${String(mo).padStart(2, '0')}.${j}`;
  return `${t} ${monate.en[mo - 1]} ${j}`;
}

/** Heutiges Datum als „JJJJ-MM-TT“ in der Ortszeit des Geräts. */
export function heuteIso(jetzt = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${jetzt.getFullYear()}-${p(jetzt.getMonth() + 1)}-${p(jetzt.getDate())}`;
}
