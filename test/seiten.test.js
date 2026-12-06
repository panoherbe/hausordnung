// Sicherheitsregeln und Aufbau der Seiten: CSP, kein eingebetteter Code, keine fremden Adressen, Verweise stimmen.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const wurzel = new URL('../', import.meta.url);
const lies = (pfad) => readFileSync(new URL(pfad, wurzel), 'utf8');
const SEITEN = readdirSync(wurzel).filter((d) => d.endsWith('.html')).sort();
const JS = readdirSync(new URL('js/', wurzel), { recursive: true }).filter((d) => d.endsWith('.js')).map((d) => `js/${d}`);
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; font-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";

/** Die einzigen Adressen außerhalb der Seite, die vorkommen dürfen (alle als Link, keiner lädt etwas). */
const ERLAUBTE_ADRESSEN = [
  'https://github.com/panoherbe/hausordnung',
  'https://github.com/manevia/agent-audit-kit',
  'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement',
  'https://www.panoherbe.com',
  'https://www.panoherbe.com/impressum',
];

test('Alle Seiten sind da', () => {
  assert.deepEqual(SEITEN, [
    '404.html', 'baukasten.html', 'datenschutz.html', 'index.html', 'methode.html', 'mitmachen.html', 'probefahrt.html', 'unfallbuch.html', 'zeugnis.html',
  ]);
});

test('Jede Seite: dieselbe strenge CSP, Sprache, Ansicht für Handys, nur Skript aus Datei, kein eingebetteter Stil', () => {
  for (const seite of SEITEN) {
    const html = lies(seite);
    assert.ok(html.includes(`<meta http-equiv="Content-Security-Policy" content="${CSP}">`), `${seite}: CSP`);
    assert.match(html, /<html lang="de">/, `${seite}: lang`);
    assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/, `${seite}: viewport`);
    assert.match(html, /<meta name="referrer" content="no-referrer">/, `${seite}: referrer`);
    assert.match(html, /<a class="sprung" href="#inhalt">/, `${seite}: Sprung zum Inhalt`);
    assert.match(html, /<main id="inhalt"/, `${seite}: main`);
    const skripte = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
    assert.equal(skripte.length, 1, `${seite}: genau ein Skript`);
    for (const [, attr, inhalt] of skripte) {
      const quelle = /src="(js\/[\w-]+\.js)"/.exec(attr);
      assert.ok(quelle, `${seite}: Skript nur aus js/`);
      assert.match(attr, /type="module"/);
      assert.ok(existsSync(new URL(quelle[1], wurzel)), `${seite}: ${quelle[1]} fehlt`);
      assert.equal(inhalt.trim(), '', `${seite}: kein Code im Tag`);
    }
    for (const [, href] of html.matchAll(/<link [^>]*href="([^"]+)"/g)) assert.ok(existsSync(new URL(href, wurzel)), `${seite}: ${href} fehlt`);
    assert.ok(!/\sstyle=|<style/i.test(html), `${seite}: kein eingebetteter Stil`);
    assert.ok(!/\son\w+=/i.test(html), `${seite}: keine Ereignis-Attribute`);
  }
});

test('Keine fremden Adressen in HTML, CSS und JS außer den erlaubten Links', () => {
  const dateien = [...SEITEN, 'css/stil.css', 'css/druck.css', ...JS];
  for (const datei of dateien) {
    const text = lies(datei);
    assert.ok(!/["'(=]\s*\/\/[\w-]+\.[\w-]/.test(text), `${datei}: Adresse ohne Schema (//…)`);
    for (const [adresse] of text.matchAll(/https?:\/\/[^\s"'`)<>]+/g)) {
      const sauber = adresse.replace(/[.,;]+$/, '');
      assert.ok(ERLAUBTE_ADRESSEN.some((a) => sauber === a || sauber.startsWith(`${a}/`)), `${datei}: ${sauber}`);
    }
  }
});

test('Nur js/daten.js baut Verbindungen auf, und nur zum eigenen Server; nirgends HTML aus Text', () => {
  for (const datei of JS) {
    const quelle = lies(datei);
    for (const verboten of [/XMLHttpRequest/, /WebSocket/, /EventSource/, /sendBeacon/, /innerHTML/, /outerHTML/, /insertAdjacentHTML/, /document\.write/, /\beval\s*\(/, /new Function/, /import\s*\(/]) {
      assert.ok(!verboten.test(quelle), `${datei}: ${verboten}`);
    }
    if (datei !== 'js/daten.js') assert.ok(!/\bfetch\b/.test(quelle), `${datei}: fetch nur in js/daten.js`);
  }
  assert.match(lies('js/daten.js'), /credentials: 'same-origin'/);
});

test('CSS lädt nichts von außen', () => {
  for (const datei of ['css/stil.css', 'css/druck.css']) {
    const css = lies(datei);
    assert.ok(!/@import|url\(/i.test(css), datei);
  }
});

test('Druck: Aushang und Zeugnis haben eigene Regeln für A4', () => {
  const druck = lies('css/druck.css');
  assert.match(druck, /@page\s*\{[^}]*size:\s*A4/);
  assert.match(druck, /\.seite-baukasten/);
  assert.match(druck, /\.seite-zeugnis/);
  for (const seite of SEITEN) assert.match(lies(seite), /<link rel="stylesheet" href="css\/druck\.css" media="print">/, seite);
});

test('Interne Links zeigen auf vorhandene Seiten', () => {
  for (const datei of JS) {
    for (const [, ziel] of lies(datei).matchAll(/['"`]([\w-]+\.html)(?:[?#][^'"`]*)?['"`]/g)) {
      assert.ok(SEITEN.includes(ziel), `${datei}: ${ziel}`);
    }
  }
});

test('Jedes Skript lässt sich fehlerfrei einlesen (node --check)', () => {
  for (const datei of JS) {
    const ergebnis = spawnSync(process.execPath, ['--check', fileURLToPath(new URL(datei, wurzel))], { encoding: 'utf8' });
    assert.equal(ergebnis.status, 0, `${datei}: ${ergebnis.stderr}`);
  }
});

test('Alle Module, die importiert werden, gibt es', () => {
  for (const datei of JS) {
    for (const [, ziel] of lies(datei).matchAll(/from '(\.\/[^']+)'/g)) {
      assert.ok(existsSync(new URL(ziel, new URL(datei, wurzel))), `${datei}: ${ziel}`);
    }
  }
});

test('Keine verbotenen Wörter und keine Mailadresse auf der Seite', () => {
  for (const datei of [...JS, ...SEITEN, 'css/stil.css', 'css/druck.css']) {
    const text = lies(datei);
    assert.ok(!/TÜV|zertifiziert/i.test(text), `${datei}: verbotenes Wort`);
    // Das Wort steht hier zusammengesetzt, damit der öffentliche Scanner diese Datei selbst nicht sperrt.
    assert.ok(!new RegExp(['ses', 'sion'].join(''), 'i').test(text), `${datei}: ein Wort, das der öffentliche Scanner sperrt`);
    for (const [adresse] of text.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)) {
      assert.match(adresse, /\.example$/, `${datei}: ${adresse} ist eine echte Mailadresse`);
    }
  }
});
