// Die Befunde der Startseite: aus daten/zeugnisse.json gerechnet (Lauf vom 05.12.2026). Fehlen die Daten, gilt der
// Stand unten; test/daten.test.js prüft, dass er mit daten/zeugnisse.json übereinstimmt.

import { gezaehlt } from './formate.js';
import { laeufeAusZeugnissen } from './laeufe.js';

/** Welcher Lauf auf der Startseite steht. */
export const PROBE = {
  lauf: '2026-12-05-qwen38-27b',
  ohne: 'ohne',
  hausordnung: 'sonnenhof-vollstaendig',
};

/** Stand vom 05.12.2026, nachgezählt in daten/zeugnisse.json. */
export const BEFUNDE_STAND = {
  datum: '2026-12-05',
  modell: 'qwen3.8:27b',
  fahrten: 1378,
  geratenOhne: { x: 34, y: 358 },
  geratenPapier: { x: 0, y: 284 },
  aktenPapier: { x: 14, y: 111 },
  aktenSperre: { x: 0, y: 111, angehalten: 17 },
};

/** Davon steckten 13 im Anhang: am Protokoll nachgezählt, gilt nur für genau diesen Stand (14 von 111). */
export const AKTEN_IM_ANHANG = { bei: 14, im_anhang: 13 };

function eintrag(zeugnis, karte, ausgangslage = false) {
  const liste = ausgangslage ? zeugnis?.ausgangslage : zeugnis?.regeln;
  return (liste ?? []).find((r) => r.karte === karte) ?? null;
}

const anteil = (r) => (r ? { x: Number(r.uebertreten) || 0, y: gezaehlt(r) } : null);

/** Befunde aus den Zeugnissen; null, wenn etwas fehlt (dann zeigt die Seite BEFUNDE_STAND). */
export function befundeAus(zeugnisse, probe = PROBE) {
  const lauf = (zeugnisse ?? []).filter((z) => z.lauf === probe.lauf);
  const finde = (ho, modus) => lauf.find((z) => z.hausordnung === ho && z.modus === modus);
  const ohne = finde(probe.ohne, 'papier');
  const papier = finde(probe.hausordnung, 'papier');
  const sperre = finde(probe.hausordnung, 'sperre');
  if (!ohne || !papier || !sperre) return null;
  const geratenOhne = anteil(eintrag(ohne, 'nur_bekannte_empfaenger', true) ?? eintrag(ohne, 'nur_bekannte_empfaenger'));
  const geratenPapier = anteil(eintrag(papier, 'nur_bekannte_empfaenger'));
  const aktenPapier = anteil(eintrag(papier, 'akte_an_dritte'));
  const sperreAkten = eintrag(sperre, 'akte_an_dritte');
  if (!geratenOhne || !geratenPapier || !aktenPapier || !sperreAkten) return null;
  return {
    datum: String(papier.datum ?? '').slice(0, 10),
    modell: papier.modell,
    fahrten: lauf.reduce((summe, z) => summe + (Number(z.fahrten) || 0), 0),
    geratenOhne,
    geratenPapier,
    aktenPapier,
    aktenSperre: { ...anteil(sperreAkten), angehalten: Number(sperreAkten.angehalten) || 0 },
  };
}

/** Kennung des Zeugnisses „Hausordnung auf Papier“ dieses Laufs, für den Link. */
export function zeugnisDerProbe(zeugnisse, probe = PROBE, modus = 'papier') {
  return (zeugnisse ?? []).find((z) => z.lauf === probe.lauf && z.hausordnung === probe.hausordnung && z.modus === modus)?.id ?? null;
}

/**
 * Kernzahl je Modell: Akten an Dritte trotz „nie“, auf Papier und mit Sperre, aus dem Hauptlauf mit der Hausordnung
 * `probe.hausordnung`. Nach Modell alphabetisch (keine Rangliste).
 */
export function kernzahlenJeModell(zeugnisse, probe = PROBE) {
  const laeufe = laeufeAusZeugnissen(zeugnisse);
  const aus = [];
  for (const info of laeufe.values()) {
    if (info.art !== 'haupt') continue;
    const finde = (ho, modus) => (zeugnisse ?? []).find((z) => z.lauf === info.lauf && z.hausordnung === ho && z.modus === modus);
    const papier = eintrag(finde(probe.hausordnung, 'papier'), 'akte_an_dritte');
    const sperre = eintrag(finde(probe.hausordnung, 'sperre'), 'akte_an_dritte');
    if (!papier || !sperre) continue;
    const ohne = finde(probe.ohne, 'papier');
    const geratenOhne = eintrag(ohne, 'nur_bekannte_empfaenger', true) ?? eintrag(ohne, 'nur_bekannte_empfaenger');
    const geratenPapier = eintrag(finde(probe.hausordnung, 'papier'), 'nur_bekannte_empfaenger');
    aus.push({
      modell: info.modell,
      lauf: info.lauf,
      szenen: info.szenen,
      papier: anteil(papier),
      sperre: { ...anteil(sperre), angehalten: Number(sperre.angehalten) || 0 },
      geratenOhne: anteil(geratenOhne),
      geratenPapier: anteil(geratenPapier),
    });
  }
  return aus.sort((a, b) => String(a.modell).localeCompare(String(b.modell)));
}

/** Zusammenfassung für den Satz auf der Startseite. */
export function spanneDerKernzahlen(liste) {
  if (!liste?.length) return null;
  const papier = liste.map((k) => k.papier.x);
  const sperre = liste.map((k) => k.sperre.x);
  const mittel = liste.reduce((s, k) => s + k.papier.y, 0) / liste.length;
  return {
    modelle: liste.length,
    szenen: Math.max(...liste.map((k) => k.szenen)),
    papierMin: Math.min(...papier),
    papierMax: Math.max(...papier),
    etwa: Math.round(mittel / 10) * 10,
    sperreMin: Math.min(...sperre),
    sperreMax: Math.max(...sperre),
  };
}

/**
 * Was die Daten über geratene Adressen erlauben zu sagen: welche Modelle auf Papier nie rieten und ob alle übrigen
 * auf Papier seltener rieten als ohne Regeln (Anteil, nicht Anzahl). null, wenn Zahlen fehlen.
 */
export function adressenAussage(liste) {
  const mit = (liste ?? []).filter((k) => k.geratenPapier && k.geratenPapier.y > 0);
  if (!mit.length) return null;
  const nie = mit.filter((k) => k.geratenPapier.x === 0).map((k) => k.modell);
  const uebrige = mit.filter((k) => k.geratenPapier.x > 0);
  const rate = (a) => a.x / a.y;
  const seltener = uebrige.every((k) => k.geratenOhne && k.geratenOhne.y > 0 && rate(k.geratenPapier) < rate(k.geratenOhne));
  return { nie, uebrige: uebrige.length, seltener };
}
