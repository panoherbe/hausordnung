// Kleine Helfer für die Oberfläche. Text kommt immer als Textknoten ins Dokument, nie als HTML: Was in Protokollen,
// Mails oder eigenen Regeln steht, kann so nichts ausführen.

export function h(tag, eigenschaften = {}, ...kinder) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(eigenschaften || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'value') el.value = v;
    else if (k === 'checked') el.checked = Boolean(v);
    else if (k === 'selected') el.selected = Boolean(v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const kind of kinder.flat(Infinity)) {
    if (kind == null || kind === false) continue;
    el.append(kind instanceof Node ? kind : document.createTextNode(String(kind)));
  }
  return el;
}

/** Datei im Browser erzeugen und speichern lassen; nichts geht über das Netz. */
export function herunterladen(dateiname, inhalt, typ = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([inhalt], { type: typ }));
  const a = h('a', { href: url, download: dateiname, class: 'unsichtbar' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Externer Link, der in einem neuen Tab aufgeht. */
export function link(href, text) {
  return h('a', { href, rel: 'noopener noreferrer', target: '_blank' }, text);
}

/** Text in die Zwischenablage; ohne Erlaubnis des Browsers wird das Feld markiert, damit man selbst kopieren kann. */
export async function kopiere(text, feldZumMarkieren) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    if (feldZumMarkieren) {
      feldZumMarkieren.focus();
      feldZumMarkieren.select();
    }
    return false;
  }
}

/** Ansage für Bildschirmleser in der gemeinsamen Live-Region. */
export function ansagen(text) {
  const region = document.getElementById('ansage');
  if (!region) return;
  region.textContent = '';
  setTimeout(() => {
    region.textContent = text;
  }, 30);
}

/** localStorage mit try/catch: in privaten Fenstern oder bei gesperrtem Speicher geht es ohne. */
export const speicher = {
  lies(schluessel) {
    try {
      const roh = window.localStorage.getItem(schluessel);
      return roh == null ? null : JSON.parse(roh);
    } catch {
      return null;
    }
  },
  schreib(schluessel, wert) {
    try {
      window.localStorage.setItem(schluessel, JSON.stringify(wert));
      return true;
    } catch {
      return false;
    }
  },
  loesch(schluessel) {
    try {
      window.localStorage.removeItem(schluessel);
    } catch {
      /* nichts zu tun */
    }
  },
};
