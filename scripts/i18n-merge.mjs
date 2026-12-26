#!/usr/bin/env node
/**
 * Builds translations/<code>.json (the phrase book the site uses) from the translators' parts in
 * translations/work/<code>/. Spaces at the start or end of a text are copied from English (texts that
 * sit next to a link or a bold word need them). Existing entries for texts no longer in the parts are kept.
 *   node scripts/i18n-merge.mjs            every language that has parts
 *   node scripts/i18n-merge.mjs fr ar      only these
 */
import fs from 'node:fs';
import path from 'node:path';
import { OTHER_LANGS, bookPath, englishTexts, readBook, translationsDir } from './i18n-core.mjs';

const work = path.join(translationsDir, 'work');
const source = JSON.parse(fs.readFileSync(path.join(work, 'source.json'), 'utf8'));
const wanted = process.argv.slice(2);
for (const l of OTHER_LANGS) {
  if (wanted.length && !wanted.includes(l.code)) continue;
  const dir = path.join(work, l.code);
  if (!fs.existsSync(dir)) continue;
  const tr = {};
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) Object.assign(tr, JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  const book = readBook(l.code);
  let n = 0;
  for (const u of source) {
    const t = tr[u.id];
    if (typeof t !== 'string' || !t.trim()) continue;
    const lead = u.en.match(/^\s*/)[0];
    const tail = u.en.match(/\s*$/)[0];
    book[u.en] = lead + t.trim() + tail;
    n++;
  }
  // Small additions translated after the parts were cut (translations/work/extras.json: { english: { code: text } }).
  const extrasFile = path.join(work, 'extras.json');
  if (fs.existsSync(extrasFile)) for (const [en, byLang] of Object.entries(JSON.parse(fs.readFileSync(extrasFile, 'utf8')))) if (byLang[l.code]) book[en] = byLang[l.code];
  // Same order as the English pages, so a person correcting a translation finds things in page order.
  const order = new Map([...englishTexts().keys()].map((t, i) => [t, i]));
  const sorted = Object.fromEntries(Object.entries(book).sort((a, b) => (order.get(a[0]) ?? 1e9) - (order.get(b[0]) ?? 1e9)));
  fs.writeFileSync(bookPath(l.code), JSON.stringify(sorted, null, 1) + '\n');
  console.log(`${l.code.padEnd(4)} ${n}/${source.length} texts`);
}
