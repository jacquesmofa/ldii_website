#!/usr/bin/env node
/**
 * Checks one translated part before it is merged.
 *   node scripts/i18n-check.mjs <code> <glossary|part1|part2|part3>
 * Reads translations/work/<code>/<name>.json ({ "<id>": "<translation>" }) and reports:
 *   ERRORS (must fix): missing or empty units, unknown ids, a lost {placeholder}, email, web address,
 *          phone number or year, a different number of line breaks.
 *   WARNINGS (look again): text left in English, text without the language's own letters, odd length, numbers that changed.
 * Exit code 1 when there are errors.
 */
import fs from 'node:fs';
import path from 'node:path';
import { LANGUAGES, translationsDir } from './i18n-core.mjs';

const [code, name] = process.argv.slice(2);
const lang = LANGUAGES.find((l) => l.code === code);
if (!lang || lang.code === 'en' || !name) {
  console.error('usage: node scripts/i18n-check.mjs <code> <glossary|part1|part2|part3>');
  process.exit(2);
}
const work = path.join(translationsDir, 'work');
const source = JSON.parse(fs.readFileSync(path.join(work, 'source.json'), 'utf8'));
const byId = new Map(source.map((u) => [u.id, u]));
const ids = name === 'glossary' ? JSON.parse(fs.readFileSync(path.join(work, 'glossary.json'), 'utf8')) : JSON.parse(fs.readFileSync(path.join(work, 'parts.json'), 'utf8'))[Number(name.replace('part', '')) - 1];
if (!ids) { console.error(`no such part: ${name}`); process.exit(2); }
// A part may be saved in pieces: <name>.json and/or <name>-1.json, <name>-2.json …
const dir = path.join(work, code);
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f === `${name}.json` || (f.startsWith(`${name}-`) && f.endsWith('.json'))) : [];
if (!files.length) { console.error(`no files yet for ${name} in translations/work/${code}/`); process.exit(1); }
const tr = {};
for (const f of files) {
  try {
    Object.assign(tr, JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  } catch (e) {
    console.error(`ERROR: ${f} is not valid JSON: ${e.message}`);
    process.exit(1);
  }
}

// Letters each language must show (Latin-script languages are checked for "left in English" instead).
const SCRIPT = {
  zh: /\p{Script=Han}/u, ja: /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u, hi: /\p{Script=Devanagari}/u, mr: /\p{Script=Devanagari}/u,
  bn: /\p{Script=Bengali}/u, te: /\p{Script=Telugu}/u, ar: /\p{Script=Arabic}/u, arz: /\p{Script=Arabic}/u, ur: /\p{Script=Arabic}/u,
  ru: /\p{Script=Cyrillic}/u, bg: /\p{Script=Cyrillic}/u,
};
const keep = (s) => [
  ...(s.match(/\{[^}]+\}/g) || []),
  ...(s.match(/https?:\/\/\S+/g) || []),
  ...(s.match(/[\w.+-]+@[\w-]+\.[\w.-]+\w/g) || []),
  ...(s.match(/\+1[\d\s-]{9,}\d/g) || []),
  ...(s.match(/\b(19|20)\d{2}\b/g) || []),
];
const nums = (s) => (s.match(/\d+/g) || []).sort().join(',');
const words = (s) => (s.match(/[A-Za-z]{3,}/g) || []).length;

const errors = [];
const warnings = [];
for (const id of ids) {
  const u = byId.get(id);
  const t = tr[id];
  if (typeof t !== 'string' || !t.trim()) { errors.push(`${id} missing or empty`); continue; }
  for (const k of keep(u.en)) if (!t.includes(k.trim())) errors.push(`${id} lost "${k.trim()}"  (EN: ${u.en.slice(0, 80)})`);
  if ((u.en.match(/\n/g) || []).length !== (t.match(/\n/g) || []).length) errors.push(`${id} line breaks differ (EN has ${(u.en.match(/\n/g) || []).length})`);
  if (nums(u.en) !== nums(t)) warnings.push(`${id} numbers differ: EN [${nums(u.en)}] vs [${nums(t)}]`);
  if (t.trim() === u.en.trim() && words(u.en) >= 3 && code !== 'pcm') warnings.push(`${id} same as English: ${u.en.slice(0, 80)}`);
  if (SCRIPT[code] && words(u.en) >= 2 && !SCRIPT[code].test(t)) warnings.push(`${id} has no ${lang.english} letters: ${t.slice(0, 80)}`);
  const ratio = t.length / Math.max(u.en.length, 1);
  if (u.en.length > 40 && (ratio < 0.25 || ratio > 3.5)) warnings.push(`${id} length looks off (${u.en.length} → ${t.length} chars)`);
}
for (const id of Object.keys(tr)) if (!ids.includes(id)) errors.push(`${id} is not in ${name}`);

console.log(`${lang.english} ${name}: ${ids.length} units, ${Object.keys(tr).length} translated, ${errors.length} errors, ${warnings.length} warnings`);
for (const e of errors) console.log('ERROR   ' + e);
for (const w of warnings) console.log('warning ' + w);
process.exit(errors.length ? 1 : 0);
