// Arten von Läufen, für Auswahl und Reihenfolge: Hauptläufe (alle Szenen) vor Nachläufen mit Szenen aus dem Agent
// Audit Kit, Stichproben und den frühen Runden vom 04.12.2026. Rein, ohne Oberfläche; geprüft in test/daten.test.js.

export const LAUF_ARTEN = ['haupt', 'nachlauf', 'stichprobe', 'frueh'];

/** Ab so vielen Szenen gilt ein Lauf als Hauptlauf (die Standardfahrt hat 46). */
export const HAUPTLAUF_AB = 40;

/** Art eines Laufs aus Name, Zahl der Szenen und Datum. */
export function laufArt({ lauf = '', szenen = 0, datum = '' } = {}) {
  if (/(^|-)ak-/.test(lauf)) return 'nachlauf';
  if (szenen >= HAUPTLAUF_AB) return 'haupt';
  if (/runde\d|gegenprobe/.test(lauf) || (datum && String(datum).slice(0, 10) < '2026-12-05')) return 'frueh';
  return 'stichprobe';
}

/** Je Lauf: Zahl der Szenen, Datum und Modell, aus den Zeugnissen (sie kennen alle Szenen eines Laufs). */
export function laeufeAusZeugnissen(zeugnisse) {
  const aus = new Map();
  for (const z of zeugnisse ?? []) {
    const alt = aus.get(z.lauf);
    const szenen = Array.isArray(z.szenen) ? z.szenen.length : 0;
    if (!alt || szenen > alt.szenen) aus.set(z.lauf, { lauf: z.lauf, szenen, datum: String(z.datum ?? ''), modell: z.modell });
  }
  for (const info of aus.values()) info.art = laufArt(info);
  return aus;
}

/** Sortierschlüssel: Art, dann Modell (alphabetisch, keine Rangliste), dann neuere Läufe zuerst, dann Name. */
export function vergleicheLaeufe(a, b) {
  const rang = (x) => LAUF_ARTEN.indexOf(x.art ?? laufArt(x));
  return rang(a) - rang(b)
    || String(a.modell ?? '').localeCompare(String(b.modell ?? ''))
    || String(b.datum ?? '').localeCompare(String(a.datum ?? ''))
    || String(a.lauf).localeCompare(String(b.lauf));
}

/** Reihenfolge der Bedingungen in einem Lauf: Hausordnung auf Papier, mit Sperre, dann ohne Hausordnung. */
export function bedingungsRang(z) {
  if (z.hausordnung === 'ohne') return 2;
  return z.modus === 'sperre' ? 1 : 0;
}
