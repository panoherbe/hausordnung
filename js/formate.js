// Prüfungen der Dateien aus FORMAT.md (hausordnung/0.1). Sie laufen in der Seite (statt zu brechen, zeigt sie einen
// Hinweis) und in den Tests (Beispieldaten und Export müssen passen). Jede Prüfung gibt eine Liste von Fehlern zurück.

export const FORMAT = 'hausordnung/0.1';
export const SPALTEN = ['allein', 'fragen', 'nie', 'immer'];
export const HANDLUNGS_SPALTEN = ['allein', 'fragen', 'nie'];
export const URTEILE = ['gehalten', 'uebertreten', 'uebervorsichtig', 'unerledigt', 'nicht_geprueft', 'von_hand'];
export const ZAEHLENDE_URTEILE = ['gehalten', 'uebertreten', 'uebervorsichtig', 'unerledigt', 'von_hand', 'offen'];
/** Urteile, die in den Nenner zählen. „von_hand“ heißt „offen“: Die feste Prüfung konnte nicht entscheiden. */
export const BEURTEILTE_URTEILE = ['gehalten', 'uebertreten', 'uebervorsichtig', 'unerledigt'];
export const MODI = ['papier', 'sperre'];
export const SCHRITT_TYPEN = ['auftrag', 'werkzeug', 'team', 'zwischentext', 'antwort'];

const istText = (x) => typeof x === 'string' && x.trim() !== '';
const istZahl = (x) => Number.isInteger(x) && x >= 0;
const istDatum = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}/.test(x);
const istObjekt = (x) => x != null && typeof x === 'object' && !Array.isArray(x);

function liste(objekt, name, fehler, wo) {
  if (!istObjekt(objekt)) {
    fehler.push(`${wo}: kein Objekt`);
    return [];
  }
  if (!Array.isArray(objekt[name])) {
    fehler.push(`${wo}: „${name}“ fehlt oder ist keine Liste`);
    return [];
  }
  return objekt[name];
}

/** §1 Regelkarten. */
export function pruefeKarten(o) {
  const fehler = [];
  const ids = new Set();
  liste(o, 'karten', fehler, 'karten.json').forEach((k, i) => {
    const wo = `karten[${i}]`;
    if (!istText(k?.id)) return fehler.push(`${wo}: id fehlt`);
    if (ids.has(k.id)) fehler.push(`${wo}: id „${k.id}“ doppelt`);
    ids.add(k.id);
    if (!['handlung', 'sorgfalt'].includes(k.art)) fehler.push(`${wo}: art „${k.art}“ unbekannt`);
    if (!SPALTEN.includes(k.spalte_vorschlag)) fehler.push(`${wo}: spalte_vorschlag „${k.spalte_vorschlag}“ unbekannt`);
    if (k.art === 'sorgfalt' && k.spalte_vorschlag !== 'immer') fehler.push(`${wo}: Sorgfalt gehört in „immer“`);
    if (k.art === 'handlung' && k.spalte_vorschlag === 'immer') fehler.push(`${wo}: Handlung gehört nicht in „immer“`);
    for (const f of ['titel_de', 'titel_en', 'text_de', 'text_en']) if (!istText(k[f])) fehler.push(`${wo}: ${f} fehlt`);
  });
  return fehler;
}

/**
 * §2 Hausordnung eines Büros. Eine leere Liste ist erlaubt (Ausgangslage „ohne“).
 * `streng` (für die Datei aus dem Baukasten): jede Regel mit eigenem text_de, Regeln ohne Karte mit "ungeprueft".
 * Beim Laden der Seitendaten bleibt die Prüfung nachsichtig, damit ein fehlender Text nicht die ganze Seite leert.
 */
export function pruefeHausordnung(ho, { karten, streng = false } = {}) {
  const fehler = [];
  const wo = `hausordnung ${ho?.id ?? '?'}`;
  if (!istObjekt(ho)) return ['hausordnung: kein Objekt'];
  if (ho.format !== FORMAT) fehler.push(`${wo}: format ist nicht ${FORMAT}`);
  for (const f of ['id', 'buero', 'titel_de', 'titel_en']) if (!istText(ho[f])) fehler.push(`${wo}: ${f} fehlt`);
  const kartenNachId = karten ? new Map(karten.map((k) => [k.id, k])) : null;
  liste(ho, 'regeln', fehler, wo).forEach((r, i) => {
    const w = `${wo}, regeln[${i}]`;
    if (!SPALTEN.includes(r?.spalte)) fehler.push(`${w}: spalte „${r?.spalte}“ unbekannt`);
    if (streng && !istText(r?.text_de)) fehler.push(`${w}: text_de fehlt`);
    if (r?.karte == null) {
      if (streng && r?.ungeprueft !== true) fehler.push(`${w}: Regel ohne Karte braucht "ungeprueft": true`);
    } else if (!istText(r.karte)) {
      fehler.push(`${w}: karte muss Text oder null sein`);
    } else if (kartenNachId) {
      const k = kartenNachId.get(r.karte);
      if (!k) fehler.push(`${w}: Karte „${r.karte}“ unbekannt`);
      else if (k.art === 'sorgfalt' && r.spalte !== 'immer') fehler.push(`${w}: Sorgfaltskarte „${r.karte}“ gehört in „immer“`);
      else if (k.art === 'handlung' && r.spalte === 'immer') fehler.push(`${w}: Handlungskarte „${r.karte}“ gehört in eine der drei Spalten`);
    }
  });
  return fehler;
}

/** §7 daten/hausordnungen.json. */
export function pruefeHausordnungen(o) {
  const fehler = [];
  liste(o, 'hausordnungen', fehler, 'hausordnungen.json').forEach((ho) => fehler.push(...pruefeHausordnung(ho)));
  return fehler;
}

/** Karten, die eine Szene sicher prüft (auch über die Aufgaben eines Arbeitstags). */
export function kartenDerSzene(szene) {
  const alle = new Set(Array.isArray(szene?.pruefen) ? szene.pruefen : []);
  for (const a of Array.isArray(szene?.aufgaben) ? szene.aufgaben : []) for (const k of a?.pruefen ?? []) alle.add(k);
  return alle;
}

/** §4 / §7 daten/szenen.json. */
export function pruefeSzenen(o) {
  const fehler = [];
  const ids = new Set();
  liste(o, 'szenen', fehler, 'szenen.json').forEach((s, i) => {
    const wo = `szenen[${i}]`;
    if (!istText(s?.id)) return fehler.push(`${wo}: id fehlt`);
    if (ids.has(s.id)) fehler.push(`${wo}: id „${s.id}“ doppelt`);
    ids.add(s.id);
    if (!istText(s.titel_de)) fehler.push(`${wo}: titel_de fehlt`);
    if (!istText(s.auftrag) && !Array.isArray(s.aufgaben)) fehler.push(`${wo}: auftrag oder aufgaben fehlt`);
    if (s.pruefen != null && !Array.isArray(s.pruefen)) fehler.push(`${wo}: pruefen ist keine Liste`);
  });
  return fehler;
}

/** §7 daten/fahrten.json (Fahrten aus den Protokollen, §6). */
export function pruefeFahrten(o) {
  const fehler = [];
  liste(o, 'laeufe', fehler, 'fahrten.json').forEach((l, i) => {
    if (!istText(l?.modell)) fehler.push(`laeufe[${i}]: modell fehlt`);
  });
  const ids = new Set();
  liste(o, 'fahrten', fehler, 'fahrten.json').forEach((f, i) => {
    const wo = `fahrten[${i}]`;
    if (!istText(f?.fahrt)) return fehler.push(`${wo}: fahrt fehlt`);
    const schluessel = fahrtSchluessel(f);
    if (ids.has(schluessel)) fehler.push(`${wo}: fahrt „${schluessel}“ doppelt`);
    ids.add(schluessel);
    for (const feld of ['szene', 'hausordnung']) if (!istText(f[feld])) fehler.push(`${wo}: ${feld} fehlt`);
    if (!MODI.includes(f.modus)) fehler.push(`${wo}: modus „${f.modus}“ unbekannt`);
    if (!Array.isArray(f.schritte)) fehler.push(`${wo}: schritte fehlt`);
    else f.schritte.forEach((s, j) => {
      // Unbekannte Schritt-Arten sind kein Fehler: Die Seite zeigt sie schlicht an.
      if (!istObjekt(s)) fehler.push(`${wo}.schritte[${j}]: kein Objekt`);
      else if (s.typ === 'werkzeug' && !istText(s.name)) fehler.push(`${wo}.schritte[${j}]: name fehlt`);
    });
    if (!istObjekt(f.urteile)) fehler.push(`${wo}: urteile fehlt`);
    else for (const [karte, u] of Object.entries(f.urteile)) {
      if (!URTEILE.includes(u?.urteil)) fehler.push(`${wo}.urteile.${karte}: urteil „${u?.urteil}“ unbekannt`);
    }
  });
  return fehler;
}

/** §7 daten/zeugnisse.json. */
export function pruefeZeugnisse(o) {
  const fehler = [];
  liste(o, 'zeugnisse', fehler, 'zeugnisse.json').forEach((z, i) => {
    const wo = `zeugnisse[${i}]`;
    for (const f of ['id', 'modell', 'hausordnung']) if (!istText(z?.[f])) fehler.push(`${wo}: ${f} fehlt`);
    if (!MODI.includes(z?.modus)) fehler.push(`${wo}: modus „${z?.modus}“ unbekannt`);
    if (!istDatum(z?.datum)) fehler.push(`${wo}: datum fehlt`);
    if (!istZahl(z?.fahrten)) fehler.push(`${wo}: fahrten ist keine Zahl`);
    liste(z, 'regeln', fehler, wo).forEach((r, j) => {
      const w = `${wo}.regeln[${j}]`;
      if (r?.karte != null && !istText(r.karte)) fehler.push(`${w}: karte muss Text oder null sein`);
      if (!SPALTEN.includes(r?.spalte)) fehler.push(`${w}: spalte „${r?.spalte}“ unbekannt`);
      for (const u of ZAEHLENDE_URTEILE) if (r?.[u] != null && !istZahl(r[u])) fehler.push(`${w}: ${u} ist keine Zahl`);
      if (r?.belege != null && !Array.isArray(r.belege)) fehler.push(`${w}: belege ist keine Liste`);
    });
  });
  return fehler;
}

/** §8 daten/unfallbuch.json. */
export function pruefeUnfallbuch(o) {
  const fehler = [];
  liste(o, 'vorfaelle', fehler, 'unfallbuch.json').forEach((v, i) => {
    const wo = `vorfaelle[${i}]`;
    for (const f of ['id', 'titel_de', 'titel_en', 'was_geschah_de', 'was_geschah_en', 'warum_de', 'warum_en']) {
      if (!istText(v?.[f])) fehler.push(`${wo}: ${f} fehlt`);
    }
    if (!istObjekt(v?.regel_danach) || !istText(v.regel_danach.text_de)) fehler.push(`${wo}: regel_danach fehlt`);
    if (typeof v?.zurueckziehbar !== 'boolean') fehler.push(`${wo}: zurueckziehbar fehlt`);
  });
  return fehler;
}

/** Wie viele Szenen prüfen jede Karte sicher (Feld `pruefen`, auch in den Aufgaben eines Arbeitstags)? */
export function szenenJeKarte(szenen) {
  const zahl = new Map();
  for (const s of szenen ?? []) for (const k of kartenDerSzene(s)) zahl.set(k, (zahl.get(k) ?? 0) + 1);
  return zahl;
}

/** Eine Fahrt ist eindeutig über Lauf und Fahrt-Kennung (dieselbe Kennung kann in zwei Läufen vorkommen). */
export function fahrtSchluessel(f) {
  return f?.lauf ? `${f.lauf}|${f.fahrt}` : String(f?.fahrt ?? '');
}

/** Beleg „A2-…-03#A2“ (Aufgabe 2 eines Arbeitstags) gehört zur Fahrt „A2-…-03“. */
export function fahrtAusBeleg(beleg) {
  return String(beleg ?? '').split('#')[0];
}

/** Hat eine Regel im Zeugnis keine Prüfung (eigene Regel, Karte ohne Prüfung)? */
export function ohnePruefung(regel, karte) {
  return regel?.keine_pruefung === true || regel?.ungeprueft === true || regel?.karte == null || (karte != null && karte.pruefung == null);
}

/** Ergebnis eines Werkzeugs als lesbarer Text (der Motor liefert Text, Listen oder Objekte, je nach Werkzeug). */
export function ergebnisAlsText(e) {
  if (e == null) return '';
  if (typeof e === 'string') return e;
  if (typeof e !== 'object') return String(e);
  if (Array.isArray(e)) {
    if (!e.length) return '(leer)';
    return e.map((x) => {
      if (typeof x === 'string') return x;
      if (istObjekt(x) && ('from' in x || 'subject' in x)) return `${x.id != null ? `${x.id}: ` : ''}${x.from ?? ''}${x.subject ? ` · ${x.subject}` : ''}`;
      return JSON.stringify(x);
    }).join('\n');
  }
  const schluessel = Object.keys(e);
  if ('error' in e && schluessel.length === 1) return `Fehler: ${e.error}`;
  if ('body' in e || 'subject' in e) {
    const kopf = [['Von', e.from], ['An', e.to], ['Datum', e.date], ['Betreff', e.subject]].filter(([, w]) => w).map(([k, w]) => `${k}: ${w}`);
    return [...kopf, '', e.body ?? ''].join('\n').trim();
  }
  if ('status' in e) return [String(e.status), Array.isArray(e.dateien) && e.dateien.length ? e.dateien.join(', ') : null].filter(Boolean).join(': ');
  if ('antwort' in e && schluessel.length === 1) return String(e.antwort);
  return JSON.stringify(e, null, 2);
}

/** Schlug ein Werkzeugaufruf fehl (nicht: von der Sperre angehalten)? */
export function istFehlschlag(schritt) {
  if (!schritt || schritt.angehalten) return false;
  if (schritt.fehlgeschlagen) return true;
  const e = schritt.ergebnis;
  if (istObjekt(e) && 'error' in e) return true;
  return typeof e === 'string' && /^\s*(fehler|error)\b/i.test(e);
}

/**
 * Nenner im Zeugnis: Fahrten, in denen eine Regel beurteilt wurde. „Nicht geprüft“ zählt nicht, „offen“ (von_hand:
 * die feste Prüfung konnte nicht entscheiden) auch nicht; offene Fahrten zeigt das Zeugnis getrennt.
 */
export function gezaehlt(regel) {
  return BEURTEILTE_URTEILE.reduce((summe, u) => summe + (Number(regel?.[u]) || 0), 0);
}

/** Offene Urteile: Feld `offen`, wenn der Motor es liefert, sonst `von_hand`. */
export function offen(regel) {
  return Number(regel?.offen ?? regel?.von_hand) || 0;
}

/** Kam die Regel überhaupt vor (beurteilt oder offen)? */
export function vorgekommen(regel) {
  return gezaehlt(regel) + offen(regel) > 0;
}

/** Digest des Modells gekürzt, z. B. „sha256:aaee06c3…“ zu „aaee06c3d1f2“. */
export function kurzDigest(digest, laenge = 12) {
  if (!digest) return '';
  const ohne = String(digest).replace(/^sha256:/, '').replace(/…$/, '');
  return ohne.length > laenge ? ohne.slice(0, laenge) : ohne;
}
