#!/usr/bin/env node
/**
 * Builds the site once per language (src/content/languages.json) into one out/ folder:
 *   out/            English
 *   out/fr/, out/ar/ …  every other language (index.html + the pages social-pages.mjs writes)
 *   out/assets/     shared by all languages: files that are the same in every language keep the
 *                   same name, so a visitor who switches language only downloads that language's texts.
 *
 *   node scripts/build-languages.mjs            all languages
 *   node scripts/build-languages.mjs en fr ar   only these (quick checks; English is always built first)
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { LANGUAGES, root } from './i18n-core.mjs';

const wanted = process.argv.slice(2);
const list = LANGUAGES.filter((l) => l.code === 'en' || !wanted.length || wanted.includes(l.code));
const out = path.join(root, 'out');
const vite = path.join(root, 'node_modules/vite/bin/vite.js');

const started = Date.now();
for (const l of list) {
  const outDir = l.code === 'en' ? 'out' : `out/${l.code}`;
  const t = Date.now();
  execFileSync(process.execPath, [vite, 'build', '--logLevel', 'warn'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, LANG_CODE: l.code, OUT_DIR: outDir },
  });
  if (l.code !== 'en') {
    // Move this language's program files next to the shared ones (same name = same content).
    const from = path.join(root, outDir, 'assets');
    const to = path.join(out, 'assets');
    for (const f of fs.readdirSync(from)) {
      const target = path.join(to, f);
      if (!fs.existsSync(target)) fs.renameSync(path.join(from, f), target);
    }
    fs.rmSync(from, { recursive: true, force: true });
  }
  console.log(`  ${l.code.padEnd(4)} built in ${((Date.now() - t) / 1000).toFixed(1)}s`);
}
// Server rule for the other languages' addresses (public/.htaccess has the placeholder).
const ht = path.join(out, '.htaccess');
if (fs.existsSync(ht)) {
  const codes = LANGUAGES.filter((l) => l.code !== 'en').map((l) => l.code).join('|');
  fs.writeFileSync(ht, fs.readFileSync(ht, 'utf8').replace('__LANG_CODES__', codes));
}
console.log(`build-languages: ${list.length} languages in ${((Date.now() - started) / 1000).toFixed(0)}s`);
