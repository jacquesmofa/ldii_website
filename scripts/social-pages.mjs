#!/usr/bin/env node
/**
 * Share previews for every page (studio tool, same file in every client repo).
 *
 * Social apps (Facebook, WhatsApp, LinkedIn, X, iMessage, Slack, Teams...) never run
 * the website's JavaScript: they only read the first HTML file. A React site therefore
 * shows the home-page preview for every link. This script runs right after `vite build`
 * and writes one small HTML file per page (e.g. out/about.html) whose <head> carries
 * that page's own title, description, link and picture. The .htaccess serves
 * /about -> about.html, and the React app then starts exactly as before.
 *
 * Source of truth: src/content/seo.json
 *   site:  name, url (no trailing slash), image, imageAlt, locale, localeAlternate?, twitter?
 *   pages: [{ path, title, description, image?, imageAlt?, noindex? }]
 * It also writes sitemap.xml and makes sure robots.txt points at it.
 *
 * Usage: node scripts/social-pages.mjs [outDir]   (default: the folder vite built into)
 */
import fs from 'node:fs';
import path from 'node:path';
import { LANGUAGES, readBook, translate } from './i18n-core.mjs';

const root = process.cwd();
const outDir = path.resolve(root, process.argv[2] || (fs.existsSync(path.join(root, 'dist/index.html')) && !fs.existsSync(path.join(root, 'out/index.html')) ? 'dist' : 'out'));
const readJson = (f) => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
const seoEn = readJson('src/content/seo.json');
const galleryEn = (() => { try { return readJson('src/content/gallery.json'); } catch { return { albums: [] }; } })();
if (!seoEn.site?.url || !seoEn.site?.name) throw new Error('seo.json: site.url and site.name are required');
const siteUrl = seoEn.site.url.replace(/\/+$/, '');
// Languages that were built (out/<code>/index.html exists; English is out/index.html).
const built = LANGUAGES.filter((l) => fs.existsSync(path.join(outDir, l.code === 'en' ? '' : l.code, 'index.html')));
const prefix = (code) => (code === 'en' ? '' : `/${code}`);

/** seo.json for one language: translated titles and descriptions, plus a page per gallery album. */
function seoFor(lang) {
  const book = lang === 'en' ? {} : readBook(lang);
  const seo = translate(seoEn, book);
  const gallery = translate(galleryEn, book);
  for (const album of gallery.albums || []) {
    if (!album?.slug || !album?.title) continue;
    const p = `/events/gallery/${album.slug}`;
    if (seo.pages.some((x) => x.path === p)) continue;
    const first = album.images?.find((i) => i?.url)?.url;
    const short = (text, max) => (text.length <= max ? text : text.slice(0, max - 1).replace(/\s+\S*$/, '') + '…');
    seo.pages.push({
      path: p,
      title: short(`${album.shortTitle || album.title} | LDII`, 65),
      description: short(album.description || album.title, 158),
      ...(first ? { image: first.replace('/image/upload/', '/image/upload/c_fill,g_auto,w_1200,h_630,q_auto,f_jpg/'), imageAlt: album.title } : {}),
    });
  }
  return seo;
}

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Editor uploads are saved as /media/uploads/x.jpg: share pictures must be full addresses.
// Photos of this repository have a 1200 x 630 copy for share previews: public/media/share/<same name>.jpg
const share = (u) => (u && /^\/media\/photos\/.+\.webp$/.test(u) ? u.replace('/media/photos/', '/media/share/').replace(/\.webp$/, '.jpg') : u);
const abs = (v) => { const u = share(v); return absolute(u); };
const absolute = (u) => (u && !/^https?:\/\//.test(u) ? `${siteUrl}/${u.replace(/^\/+/, '')}` : u);
const urlFor = (p, code = 'en') => `${siteUrl}${prefix(code)}${p === '/' ? '/' : '/' + p.replace(/^\/+|\/+$/g, '')}`;
const imgType = (u) => (/\.png($|\?)|f_png/.test(u) ? 'image/png' : /\.webp($|\?)|f_webp/.test(u) ? 'image/webp' : 'image/jpeg');

// Tags this script owns. Any copy already in index.html is removed so nothing is ever doubled.
const OWNED = [
  /<title>[\s\S]*?<\/title>\s*/gi,
  /<meta\s+(?:name|property)="(?:description|robots|googlebot|og:[^"]*|twitter:[^"]*|article:[^"]*)"[^>]*>\s*/gi,
  /<link\s+rel="canonical"[^>]*>\s*/gi,
  /<link\s+rel="alternate"\s+hreflang="[^"]*"[^>]*>\s*/gi,
  /<!--\s*(?:Open Graph|Twitter|X \/ Twitter|Share previews)[^>]*-->\s*/gi,
];
const shellFor = (code) => {
  let base = fs.readFileSync(path.join(outDir, code === 'en' ? '' : code, 'index.html'), 'utf8');
  for (const re of OWNED) base = base.replace(re, '');
  return base.replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, '\n\n');
};
// Pages that exist in every built language (so each can point to all its translations).
const pathsEverywhere = new Set(seoEn.pages.map((p) => p.path));

function headBlock(page, lang, site) {
  const title = page.title || site.name;
  const description = page.description || site.description || '';
  const url = urlFor(page.path, lang.code);
  const image = abs(page.image || site.image);
  const imageAlt = page.imageAlt || (page.image ? title : site.imageAlt) || title;
  const robots = page.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
  const alternates = page.noindex || !pathsEverywhere.has(page.path) && !page.path.startsWith('/events/gallery/') ? [] : [
    ...built.map((l) => `<link rel="alternate" hreflang="${l.htmlLang}" href="${esc(urlFor(page.path, l.code))}" />`),
    `<link rel="alternate" hreflang="x-default" href="${esc(urlFor(page.path))}" />`,
  ];
  const L = [
    `<!-- Share previews: generated from src/content/seo.json by scripts/social-pages.mjs -->`,
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    `<meta name="robots" content="${robots}" />`,
    page.noindex ? '' : `<link rel="canonical" href="${esc(url)}" />`,
    ...alternates,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${esc(site.name)}" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${esc(url)}" />`,
    `<meta property="og:locale" content="${esc(lang.og)}" />`,
    ...built.filter((l) => l.code !== lang.code).map((l) => `<meta property="og:locale:alternate" content="${esc(l.og)}" />`),
    ...(image ? [
      `<meta property="og:image" content="${esc(image)}" />`,
      `<meta property="og:image:secure_url" content="${esc(image)}" />`,
      `<meta property="og:image:type" content="${imgType(image)}" />`,
      `<meta property="og:image:width" content="${page.image ? page.imageWidth || 1200 : site.imageWidth || 1200}" />`,
      `<meta property="og:image:height" content="${page.image ? page.imageHeight || 630 : site.imageHeight || 630}" />`,
      `<meta property="og:image:alt" content="${esc(imageAlt)}" />`,
    ] : []),
    `<meta name="twitter:card" content="${image ? 'summary_large_image' : 'summary'}" />`,
    site.twitter ? `<meta name="twitter:site" content="${esc(site.twitter)}" />` : '',
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    ...(image ? [`<meta name="twitter:image" content="${esc(image)}" />`, `<meta name="twitter:image:alt" content="${esc(imageAlt)}" />`] : []),
  ].filter(Boolean);
  return L.map((l) => `    ${l}`).join('\n');
}

function render(base, block) {
  // Insert right after the viewport meta (or charset), so the head reads top-down.
  const anchor = base.match(/<meta[^>]+name="viewport"[^>]*>\s*\n/i) || base.match(/<meta[^>]+charset[^>]*>\s*\n/i);
  if (!anchor) return base.replace(/<head>/i, `<head>\n${block}\n`);
  const at = anchor.index + anchor[0].length;
  return base.slice(0, at) + block + '\n' + base.slice(at);
}

let written = 0;
const sitemapPages = []; // { path, image }, from English (every language has the same pages)
for (const lang of built) {
  const seo = seoFor(lang.code);
  const base = shellFor(lang.code);
  for (const page of seo.pages) {
    if (!page?.path || page.path.includes(':') || page.path.includes('*')) continue;
    const rel = page.path === '/' ? 'index.html' : `${page.path.replace(/^\/+|\/+$/g, '')}.html`;
    const file = path.join(outDir, lang.code === 'en' ? '' : lang.code, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, render(base, headBlock(page, lang, seo.site)));
    written++;
    if (lang.code === 'en' && !page.noindex) sitemapPages.push(page);
  }
}
// Pages not listed (e.g. a 404 address) fall back to <language>/index.html, which carries the home tags.

// sitemap.xml: every page in every language, each listing its translations.
const today = new Date().toISOString().slice(0, 10);
const entries = [];
for (const p of sitemapPages) {
  const img = abs(p.image || (p.path === '/' ? seoEn.site.image : ''));
  const alts = built.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.htmlLang}" href="${esc(urlFor(p.path, l.code))}" />`).join('\n')
    + `\n    <xhtml:link rel="alternate" hreflang="x-default" href="${esc(urlFor(p.path))}" />`;
  for (const l of built) {
    entries.push(`  <url>\n    <loc>${esc(urlFor(p.path, l.code))}</loc>\n    <lastmod>${today}</lastmod>\n    <priority>${p.path === '/' ? (l.code === 'en' ? '1.0' : '0.9') : '0.7'}</priority>\n${alts}${img ? `\n    <image:image><image:loc>${esc(img)}</image:loc></image:image>` : ''}\n  </url>`);
  }
}
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Generated from src/content/seo.json on every build (${built.length} languages). -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${entries.join('\n')}\n</urlset>\n`;
fs.writeFileSync(path.join(outDir, 'sitemap.xml'), sitemap);

// robots.txt: keep what the site had, make sure it names the right sitemap.
const robotsFile = path.join(outDir, 'robots.txt');
let robots = fs.existsSync(robotsFile) ? fs.readFileSync(robotsFile, 'utf8') : 'User-agent: *\nAllow: /\n';
robots = robots.replace(/^Sitemap:.*$/gim, '').replace(/\n{3,}/g, '\n\n').trimEnd();
fs.writeFileSync(robotsFile, `${robots}\n\nSitemap: ${siteUrl}/sitemap.xml\n`);

console.log(`social-pages: ${written} pages in ${built.length} languages with their own share preview, sitemap.xml with ${entries.length} addresses (${siteUrl})`);
