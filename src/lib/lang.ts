import list from '@/content/languages.json';

/**
 * This build's language (set by scripts/build-languages.mjs). English lives at /…,
 * every other language at /<code>/… (e.g. /fr/about). Each language is its own build,
 * so the language menu uses ordinary links that load the other build.
 */
export type Language = { code: string; name: string; english: string; dir: 'ltr' | 'rtl'; htmlLang: string; locale: string; og: string };
export const LANGUAGES = list.languages as Language[];
export const LANG = __LANG__;
export const LANG_INFO = LANGUAGES.find((l) => l.code === LANG) || LANGUAGES[0];
export const IS_RTL = LANG_INFO.dir === 'rtl';

const SITE_BASE = __BASE_PATH__.replace(/\/+$/, '');
export const langPrefix = (code: string) => (code === 'en' ? '' : `/${code}`);
/** Router basename for this build: "/" for English, "/fr" for French (plus the preview folder, if any). */
export const ROUTER_BASENAME = `${SITE_BASE}${langPrefix(LANG)}` || '/';
/** Full address of the same page in another language. */
export const hrefIn = (code: string, pathname: string, search = '', hash = '') =>
  `${SITE_BASE}${langPrefix(code)}${pathname === '/' ? '/' : pathname}${search}${hash}`;

/** Dates and numbers in the visitor's language. */
export const formatDate = (d: Date, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  new Intl.DateTimeFormat(LANG_INFO.locale, opts).format(d);
