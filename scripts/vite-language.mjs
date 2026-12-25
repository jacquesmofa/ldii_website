/**
 * Vite plugin for the language builds. With LANG=fr, every file in src/content is served to the app
 * with its visitor texts swapped for the French phrase book (translations/fr.json), the page gets
 * <html lang="fr-CA" dir="ltr">, and only the fonts French needs are loaded. Components never change.
 */
import fs from 'node:fs';
import path from 'node:path';
import { LANGUAGES, contentDir, readBook, translate } from './i18n-core.mjs';

export const LANG = process.env.LANG_CODE || 'en';
const info = LANGUAGES.find((l) => l.code === LANG);
if (!info) throw new Error(`Unknown LANG_CODE "${LANG}" (see src/content/languages.json)`);

const FONTS = {
  zh: ['noto-sans-sc/400.css', 'noto-sans-sc/500.css', 'noto-sans-sc/700.css'],
  ja: ['noto-sans-jp/400.css', 'noto-sans-jp/500.css', 'noto-sans-jp/700.css'],
  hi: ['noto-sans-devanagari/400.css', 'noto-sans-devanagari/500.css', 'noto-sans-devanagari/600.css', 'noto-serif-devanagari/600.css', 'noto-serif-devanagari/700.css'],
  mr: ['noto-sans-devanagari/400.css', 'noto-sans-devanagari/500.css', 'noto-sans-devanagari/600.css', 'noto-serif-devanagari/600.css', 'noto-serif-devanagari/700.css'],
  bn: ['noto-sans-bengali/400.css', 'noto-sans-bengali/500.css', 'noto-sans-bengali/600.css', 'noto-sans-bengali/700.css'],
  te: ['noto-sans-telugu/400.css', 'noto-sans-telugu/500.css', 'noto-sans-telugu/600.css', 'noto-sans-telugu/700.css'],
  ar: ['noto-naskh-arabic/400.css', 'noto-naskh-arabic/500.css', 'noto-naskh-arabic/600.css', 'noto-naskh-arabic/700.css'],
};
FONTS.ha = ['noto-sans/400.css', 'noto-sans/500.css', 'noto-sans/600.css', 'noto-serif/600.css', 'noto-serif/700.css'];
FONTS.arz = FONTS.ar;
FONTS.ur = FONTS.ar;

const VIRTUAL = 'virtual:lang-fonts';
const contentRoot = path.resolve(contentDir) + path.sep;

export function languagePlugin() {
  const book = LANG === 'en' ? null : readBook(LANG);
  return {
    name: 'ldii-language',
    enforce: 'pre',
    resolveId(id) {
      if (id === VIRTUAL) return '\0' + VIRTUAL;
    },
    load(id) {
      if (id === '\0' + VIRTUAL) return (FONTS[LANG] || []).map((f) => `import '@fontsource/${f}';`).join('\n') || 'export {}';
      if (!book) return;
      const file = id.split('?')[0];
      if (!file.endsWith('.json') || !path.resolve(file).startsWith(contentRoot) || file.endsWith('languages.json')) return;
      return JSON.stringify(translate(JSON.parse(fs.readFileSync(file, 'utf8')), book));
    },
    transformIndexHtml(html) {
      return html.replace(/<html[^>]*>/i, `<html lang="${info.htmlLang}" dir="${info.dir}">`);
    },
  };
}
