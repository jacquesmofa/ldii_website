#!/usr/bin/env node
/**
 * Translation robot: keeps the 21 phrase books (translations/<code>.json) in step with the English site.
 *
 * Each phrase book maps an English text to its translation. When an editor changes or adds English text,
 * that text has no translation yet: the robot translates it into every language and adds it. Translations
 * that exist are never overwritten, so a person who corrects a translation in translations/<code>.json
 * keeps their correction. Texts that are no longer on the site are removed from the books.
 * Until a text is translated, the site shows it in English (never a blank).
 *
 * Translation service, first one available:
 *   AZURE_TRANSLATOR_KEY (+ AZURE_TRANSLATOR_REGION)   Microsoft Translator (free tier 2M characters/month, needs an Azure account)
 *   GOOGLE_TRANSLATE_KEY                               Google Cloud Translation
 *   otherwise MyMemory (mymemory.translated.net): no account, no key; about 50,000 characters a day with a contact
 *   email (MYMEMORY_EMAIL). An everyday edit (a paragraph) is about 500 characters × 21 languages.
 *   Languages with "mt": "none" in languages.json (Nigerian Pidgin) have no machine translation: new texts wait for a person.
 *
 *   node scripts/translate-sync.mjs           translate what is missing, remove what is gone
 *   node scripts/translate-sync.mjs --check   only report (exit 1 when something waits)
 *   node scripts/translate-sync.mjs --sample  test the service with one sentence per language (nothing saved)
 */
import fs from 'node:fs';
import path from 'node:path';
import { OTHER_LANGS, bookPath, englishTexts, readBook, translationsDir } from './i18n-core.mjs';

const args = new Set(process.argv.slice(2));
const EMAIL = process.env.MYMEMORY_EMAIL || 'admin@ldiinitiatives.org';
const svc = (l) => l.mt || l.code;

// Parts inside a text that must survive translation untouched: {placeholders}, links, emails, phone numbers, numbers.
const PROTECT = /\{[^}]+\}|https?:\/\/\S+|[\w.+-]+@[\w-]+\.[\w.-]+\w|\+1[\d\s-]{9,}\d|\b\d[\d\s,.:/–-]*\d\b/g;
const mask = (s) => { const kept = []; const text = s.replace(PROTECT, (m) => { kept.push(m); return `[[${kept.length - 1}]]`; }); return { text, kept }; };
const unmask = (s, kept) => s.replace(/\[\[\s*(\d+)\s*\]\]/g, (_, i) => kept[+i] ?? '');
const keepSpaces = (src, t) => src.match(/^\s*/)[0] + t.trim() + src.match(/\s*$/)[0];

// MyMemory takes about 500 bytes per request: long paragraphs go sentence by sentence.
const pieces = (s) => {
  if (Buffer.byteLength(s) <= 480) return [s];
  const parts = s.match(/[^.!?\n]+[.!?]*\s*|\n/g) || [s];
  const out = []; let cur = '';
  for (const p of parts) { if (cur && Buffer.byteLength(cur + p) > 480) { out.push(cur); cur = ''; } cur += p; }
  if (cur) out.push(cur);
  return out;
};
async function myMemory(text, to) {
  const out = [];
  for (const piece of pieces(text)) {
    if (!piece.trim()) { out.push(piece); continue; }
    const lead = piece.match(/^\s*/)[0], tail = piece.match(/\s*$/)[0];
    const r = await fetch(`https://api.mymemory.translated.net/get?${new URLSearchParams({ q: piece.trim(), langpair: `en|${to}`, de: EMAIL, mt: '1' })}`);
    const j = r.ok ? await r.json() : null;
    const t = j?.responseData?.translatedText;
    if (!j || +j.responseStatus !== 200 || !t || /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID LANGUAGE/i.test(t)) throw new Error(`MyMemory (${to}): ${j?.responseDetails || t || r.status}`);
    out.push(lead + t + tail);
    await new Promise((ok) => setTimeout(ok, 150)); // be gentle with the free service
  }
  return out.join('');
}
async function translate(texts, to) {
  const azure = process.env.AZURE_TRANSLATOR_KEY, google = process.env.GOOGLE_TRANSLATE_KEY;
  const batch = texts.map(mask);
  let res;
  if (azure) {
    const r = await fetch(`https://api.cognitive.microsofttranslator.com/translate?api-version=3.0&from=en&to=${to}&textType=plain`, {
      method: 'POST',
      headers: { 'Ocp-Apim-Subscription-Key': azure, 'Ocp-Apim-Subscription-Region': process.env.AZURE_TRANSLATOR_REGION || 'global', 'Content-Type': 'application/json' },
      body: JSON.stringify(batch.map((b) => ({ Text: b.text }))),
    });
    if (!r.ok) throw new Error(`Microsoft Translator (${to}): ${r.status} ${await r.text()}`);
    res = (await r.json()).map((x) => x.translations[0].text);
  } else if (google) {
    const r = await fetch(`https://translation.googleapis.com/language/translate/v2?key=${google}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: batch.map((b) => b.text), source: 'en', target: to, format: 'text' }),
    });
    if (!r.ok) throw new Error(`Google Translate (${to}): ${r.status} ${await r.text()}`);
    res = (await r.json()).data.translations.map((x) => x.translatedText);
  } else {
    res = [];
    for (const b of batch) res.push(await myMemory(b.text, to));
  }
  return res.map((t, i) => keepSpaces(texts[i], unmask(t, batch[i].kept)));
}

if (args.has('--sample')) {
  for (const l of OTHER_LANGS) {
    if (svc(l) === 'none') { console.log(l.code, '(no machine translation: a person translates)'); continue; }
    try { console.log(l.code, (await translate(['LDII connects communities in Canada with partners across the Global South.'], svc(l)))[0]); }
    catch (e) { console.log(l.code, 'FAILED', e.message.slice(0, 160)); }
  }
  process.exit(0);
}

const english = [...englishTexts().keys()];
const englishSet = new Set(english);
const machinePath = path.join(translationsDir, 'machine.json'); // texts filled in by the robot, for a person to review one day
const machine = fs.existsSync(machinePath) ? JSON.parse(fs.readFileSync(machinePath, 'utf8')) : {};
let waiting = 0, done = 0, removed = 0;
const failed = [];
for (const l of OTHER_LANGS) {
  const book = readBook(l.code);
  for (const k of Object.keys(book)) if (!englishSet.has(k)) { delete book[k]; removed++; }
  const todo = english.filter((t) => typeof book[t] !== 'string' || !book[t].trim());
  waiting += todo.length;
  const mine = new Set((machine[l.code] || []).filter((t) => englishSet.has(t)));
  if (todo.length && !args.has('--check') && !process.env.TRANSLATE_OFF && svc(l) !== 'none') {
    // In small batches, so whatever was translated is kept if the service stops (daily limit): the rest waits for the next run.
    for (let i = 0; i < todo.length; i += 10) {
      const part = todo.slice(i, i + 10);
      try {
        const res = await translate(part, svc(l));
        part.forEach((t, j) => { book[t] = res[j]; mine.add(t); });
        done += part.length;
      } catch (e) {
        failed.push(`${l.code}: ${e.message.slice(0, 200)}`);
        break;
      }
    }
  } else if (todo.length) {
    console.log(`${l.code}: ${todo.length} text(s) waiting for translation, e.g. ${todo.slice(0, 2).map((t) => JSON.stringify(t.slice(0, 50))).join(', ')}`);
  }
  machine[l.code] = [...mine];
  if (!args.has('--check')) {
    const order = new Map(english.map((t, i) => [t, i]));
    const sorted = Object.fromEntries(Object.entries(book).sort((a, b) => order.get(a[0]) - order.get(b[0])));
    fs.mkdirSync(translationsDir, { recursive: true });
    fs.writeFileSync(bookPath(l.code), JSON.stringify(sorted, null, 1) + '\n');
  }
}
if (!args.has('--check')) fs.writeFileSync(machinePath, JSON.stringify(machine, null, 1) + '\n');
if (failed.length) console.error('Translation stopped for:\n' + failed.join('\n') + '\n(The rest is translated on the next run.)');
console.log(`Translated ${done} text(s); ${waiting - done} waiting; ${removed} old text(s) removed.`);
if (args.has('--check') && waiting) process.exit(1);
