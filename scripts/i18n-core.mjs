/**
 * Shared rules for the 22 languages (used by the build, the translation robot and the checks).
 *
 *   src/content/**.json             English master: what editors change
 *   src/content/languages.json      the language list
 *   translations/<code>.json        one file per language: { "<English text>": "<translation>" }
 *
 * A language file is a phrase book keyed by the English text, so the same English sentence is
 * translated once and reads the same everywhere (menu, page, footer, filters). At build time every
 * content file is copied and each text the visitor reads is swapped for its translation. Addresses,
 * links, emails, phone numbers, icons, ids and dates are never translated. A text with no
 * translation yet shows in English (never a blank).
 */
import fs from 'node:fs';
import path from 'node:path';

export const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
export const contentDir = path.join(root, 'src/content');
export const translationsDir = path.join(root, 'translations');

export const LANGUAGES = JSON.parse(fs.readFileSync(path.join(contentDir, 'languages.json'), 'utf8')).languages;
export const OTHER_LANGS = LANGUAGES.filter((l) => l.code !== 'en');

/** Content files whose texts are translated (relative to src/content). */
export function contentFiles() {
  const out = [];
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      const full = path.join(dir, name);
      if (fs.statSync(full).isDirectory()) walk(full);
      else if (name.endsWith('.json') && name !== 'languages.json') out.push(path.relative(contentDir, full));
    }
  };
  walk(contentDir);
  return out.sort();
}

// Fields that hold addresses, codes or machine values, never words for the visitor.
const MACHINE_KEYS = new Set([
  'id', 'slug', 'path', 'href', 'url', 'src', 'image', 'image2', 'img', 'thumbnail', 'logo', 'website', 'icon', 'sourceIcon',
  'linkUrl', 'emailLink', 'emailLink2', 'phoneLink', 'phoneHref', 'mapUrl', 'embedUrl', 'backgroundImage',
  'playbackId', 'locale', 'date', 'endDate', 'startDate', 'year', 'email', 'emailInfo', 'phone', 'fax', 'poster', 'video',
]);

const LETTERS = /\p{L}{2}/u;

/** True when this text is read by visitors and should be translated. */
export function isTranslatable(key, value) {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (!v || !LETTERS.test(v)) return false;
  if (/^(https?:|mailto:|tel:|\/|#|www\.|ri-|data:)/i.test(v)) return false;
  if (/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(v)) return false; // email
  if (/^\+?[\d\s().-]{7,}$/.test(v)) return false; // phone
  if (/^\d{4}-\d{2}(-\d{2})?([T ][\d:.]+Z?)?$/.test(v)) return false; // ISO date
  if (v === value && /^[a-z0-9_]+(?:[-_][a-z0-9]+)*$/.test(v)) return false; // id / slug / sentinel such as "all" (a word with spaces around it is text: " collections")
  if (/^[A-Z0-9]{2,5}$/.test(v)) return false; // short codes: PDF, LDII, IGAD (names stay)
  if (/\.(jpe?g|png|webp|gif|svg|pdf|mp4|m3u8)(\?|$)/i.test(v)) return false;
  if (MACHINE_KEYS.has(key)) return false;
  return true;
}

/** Every translatable text in a parsed JSON value: [{ path: [...keys], key, value }]. */
export function texts(node, at = [], key = '') {
  if (typeof node === 'string') return isTranslatable(key, node) ? [{ path: at, key, value: node }] : [];
  if (Array.isArray(node)) return node.flatMap((v, i) => texts(v, [...at, i], key));
  if (node && typeof node === 'object') return Object.entries(node).flatMap(([k, v]) => texts(v, [...at, k], k));
  return [];
}

/** A copy of `node` with each translatable text replaced from the phrase book (English when missing). */
export function translate(node, book, key = '') {
  if (typeof node === 'string') {
    if (!isTranslatable(key, node)) return node;
    const t = book[node];
    return typeof t === 'string' && t.trim() ? t : node;
  }
  if (Array.isArray(node)) return node.map((v) => translate(v, book, key));
  if (node && typeof node === 'object') return Object.fromEntries(Object.entries(node).map(([k, v]) => [k, translate(v, book, k)]));
  return node;
}

/** All unique English texts across the content files, in first-seen order. */
export function englishTexts() {
  const seen = new Map();
  for (const rel of contentFiles()) {
    const data = JSON.parse(fs.readFileSync(path.join(contentDir, rel), 'utf8'));
    for (const t of texts(data)) if (!seen.has(t.value)) seen.set(t.value, rel);
  }
  return seen; // text -> first file it appears in
}

export const bookPath = (code) => path.join(translationsDir, `${code}.json`);
export function readBook(code) {
  const p = bookPath(code);
  return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : {};
}
