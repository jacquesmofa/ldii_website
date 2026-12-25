#!/usr/bin/env node
/**
 * First full translation: splits the English texts into numbered units for the translators.
 *   translations/work/source.json      [{ id, en, file, key }] every unit, in page order
 *   translations/work/glossary.json    ids of the menu, buttons and recurring terms (translated first, so every part agrees)
 *   translations/work/parts.json       ids of each part (the rest, split into equal parts)
 * Translators write translations/work/<code>/<part>.json = { "<id>": "<translation>" }.
 * scripts/i18n-check.mjs checks a part; scripts/i18n-merge.mjs builds translations/<code>.json.
 */
import fs from 'node:fs';
import path from 'node:path';
import { contentDir, contentFiles, texts, translationsDir } from './i18n-core.mjs';

const PARTS = Number(process.argv[2] || 3);
const units = [];
const byText = new Map();
const count = new Map();
for (const rel of contentFiles()) {
  const data = JSON.parse(fs.readFileSync(path.join(contentDir, rel), 'utf8'));
  for (const t of texts(data)) {
    count.set(t.value, (count.get(t.value) || 0) + 1);
    if (byText.has(t.value)) continue;
    const u = { id: `u${String(units.length + 1).padStart(4, '0')}`, en: t.value, file: rel, key: t.path.join('.') };
    byText.set(t.value, u);
    units.push(u);
  }
}
const GLOSSARY_FILES = new Set(['layout/header.json', 'layout/footer.json', 'layout/ui.json', 'site.json']);
const glossary = units.filter((u) => u.en.length <= 80 && (GLOSSARY_FILES.has(u.file) || count.get(u.en) >= 3)).map((u) => u.id);
const g = new Set(glossary);
const rest = units.filter((u) => !g.has(u.id));
const total = rest.reduce((a, u) => a + u.en.length, 0);
const parts = [];
let cur = [];
let size = 0;
for (const u of rest) {
  cur.push(u.id);
  size += u.en.length;
  if (size >= total / PARTS && parts.length < PARTS - 1) {
    parts.push(cur);
    cur = [];
    size = 0;
  }
}
if (cur.length) parts.push(cur);

const work = path.join(translationsDir, 'work');
fs.mkdirSync(work, { recursive: true });
fs.writeFileSync(path.join(work, 'source.json'), JSON.stringify(units, null, 1));
fs.writeFileSync(path.join(work, 'glossary.json'), JSON.stringify(glossary));
fs.writeFileSync(path.join(work, 'parts.json'), JSON.stringify(parts));
const chars = (ids) => ids.reduce((a, id) => a + units[Number(id.slice(1)) - 1].en.length, 0);
console.log(`units ${units.length}; glossary ${glossary.length} (${chars(glossary)} chars); parts ${parts.map((p) => `${p.length} units/${chars(p)} chars`).join(', ')}`);
