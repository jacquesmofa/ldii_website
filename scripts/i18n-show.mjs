#!/usr/bin/env node
/**
 * Prints units for a translator.
 *   node scripts/i18n-show.mjs part2 [from] [count]   English units of part2 (from = position, default 0; count default all)
 *   node scripts/i18n-show.mjs glossary-of fr         the French glossary already done (English → French), to stay consistent
 * Each line: id <tab> where it appears <tab> English text (line breaks shown as \n).
 */
import fs from 'node:fs';
import path from 'node:path';
import { translationsDir } from './i18n-core.mjs';

const work = path.join(translationsDir, 'work');
const source = JSON.parse(fs.readFileSync(path.join(work, 'source.json'), 'utf8'));
const byId = new Map(source.map((u) => [u.id, u]));
const [name, a, b] = process.argv.slice(2);
const flat = (s) => s.replace(/\n/g, '\\n');
if (name === 'glossary-of') {
  const dir = path.join(work, a);
  const tr = {};
  for (const f of fs.readdirSync(dir).filter((f) => /^glossary(-\d+)?\.json$/.test(f))) Object.assign(tr, JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  for (const [id, t] of Object.entries(tr)) console.log(`${flat(byId.get(id).en)}  =>  ${flat(t)}`);
} else {
  const ids = name === 'glossary' ? JSON.parse(fs.readFileSync(path.join(work, 'glossary.json'), 'utf8')) : JSON.parse(fs.readFileSync(path.join(work, 'parts.json'), 'utf8'))[Number(name.replace('part', '')) - 1];
  const from = Number(a || 0);
  const list = ids.slice(from, b ? from + Number(b) : undefined);
  for (const id of list) {
    const u = byId.get(id);
    console.log(`${id}\t${u.file} › ${u.key}\t${JSON.stringify(u.en)}`);
  }
  console.log(`(${list.length} of ${ids.length} units, positions ${from}–${from + list.length - 1})`);
}
