import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { LANG_INFO, LANGUAGES, langPrefix } from '@/lib/lang';
import {
  SITE_ROOT,
  SITE_NAME,
  SITE_URL,
  SHARE_IMAGE,
  buildBreadcrumbs,
  getPageSeo,
  isKnownPath,
} from '@/lib/pageSeo';
import { getPastEvents, getUpcomingEvents, type EventItem } from '@/mocks/eventsData';
import { ORG } from '@/content/ldii';
import ui from '@/content/layout/ui.json';

const EVENT_PAGES: Record<string, () => EventItem[]> = {
  '/events': () => [...getUpcomingEvents(), ...getPastEvents()],
  '/events/upcoming': getUpcomingEvents,
  '/events/past': getPastEvents,
};

const eventSchema = (e: EventItem) => ({
  '@type': 'Event',
  name: e.title,
  startDate: e.date,
  eventStatus: 'https://schema.org/EventScheduled',
  eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
  description: e.shortDescription || e.description,
  ...(e.image ? { image: e.image } : {}),
  location: { '@type': 'Place', name: e.venue || e.location, address: e.location },
  organizer: { '@type': 'Organization', name: ORG.name, url: `${SITE_URL}/` },
});

const setMeta = (key: string, value: string, attr: 'name' | 'property' = 'name') => {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', value);
};

const setCanonical = (href: string) => {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
};

const setPageSchema = (data: unknown) => {
  const id = 'ldii-page-schema';
  document.getElementById(id)?.remove();
  const script = document.createElement('script');
  script.type = 'application/ld+json';
  script.id = id;
  script.textContent = JSON.stringify(data);
  document.head.appendChild(script);
};


/** The same page in every language (search engines show each visitor their own language). */
const setAlternates = (pathname: string, known: boolean) => {
  document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((n) => n.remove());
  if (!known) return;
  const tail = pathname === '/' ? '/' : pathname;
  const add = (hreflang: string, href: string) => {
    const link = document.createElement('link');
    link.rel = 'alternate';
    link.hreflang = hreflang;
    link.href = href;
    document.head.appendChild(link);
  };
  LANGUAGES.forEach((l) => add(l.htmlLang, `${SITE_ROOT}${langPrefix(l.code)}${tail}`));
  add('x-default', `${SITE_ROOT}${tail}`);
};

const INDEXABLE = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

const SeoManager = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const seo = getPageSeo(pathname);
    const known = isKnownPath(pathname);
    const url = `${SITE_URL}${pathname === '/' ? '/' : pathname}`;
    setAlternates(pathname, known);

    // Unknown URLs must never be indexed. Without this, Google crawls a missing
    // path, renders the 404 view and turns it into a sitelink.
    if (!known) {
      document.title = ui.notFound.title;
      setMeta('robots', 'noindex, nofollow');
      setMeta('description', ui.notFound.description);
      setMeta('og:title', ui.notFound.title, 'property');
      setMeta(
        'og:description',
        ui.notFound.description,
        'property',
      );
      setMeta('og:url', url, 'property');
      setMeta('twitter:title', ui.notFound.title);
      setMeta(
        'twitter:description',
        ui.notFound.description,
      );
      document.getElementById('ldii-page-schema')?.remove();
      return;
    }

    document.title = seo.title;
    setMeta('robots', INDEXABLE);
    setMeta('description', seo.description);
    setMeta('og:title', seo.title, 'property');
    setMeta('og:description', seo.description, 'property');
    setMeta('og:url', url, 'property');
    setMeta('og:image', seo.image || SHARE_IMAGE, 'property');
    setMeta('og:image:alt', seo.imageAlt || seo.title, 'property');
    setMeta('og:site_name', SITE_NAME, 'property');
    setMeta('twitter:title', seo.title);
    setMeta('twitter:description', seo.description);
    setMeta('twitter:image', seo.image || SHARE_IMAGE);
    setCanonical(url);

    const breadcrumbs = buildBreadcrumbs(pathname);
    setPageSchema({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebPage',
          name: seo.title,
          description: seo.description,
          url,
          inLanguage: LANG_INFO.htmlLang,
          isPartOf: {
            '@type': 'WebSite',
            name: SITE_NAME,
            url: `${SITE_URL}/`,
          },
        },
        ...(EVENT_PAGES[pathname.replace(/\/+$/, '')]?.() ?? []).map(eventSchema),
        {
          '@type': 'BreadcrumbList',
          itemListElement: breadcrumbs.map((crumb, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: crumb.name,
            item: crumb.url,
          })),
        },
      ],
    });
  }, [pathname]);

  return null;
};

export default SeoManager;