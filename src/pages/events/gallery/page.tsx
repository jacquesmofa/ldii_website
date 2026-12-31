import { Link } from 'react-router-dom';
import { sized } from '../../../mocks/galleryTypes';
import { galleryEvents } from '../../../mocks/galleryData';
import type { GalleryEvent, GalleryImage } from '../../../mocks/galleryData';
import copy from '../../../content/pages/gallery.json';
// Text, images and links: src/content/pages/gallery.json. Albums and photos: src/content/gallery.json.

/**
 * GALLERY PAGE: every album is a row of equal tiles in full lines (4 or 8 photos, or as many full lines as an album in parts needs), so the page
 * reads as one regular grid whatever the shape of the photos. A tile, the title or "View All"
 * opens the album at /events/gallery/<slug>, where all its photos stand in masonry at their own shape.
 */
const albums = galleryEvents.filter((e) => e.images.length > 0);
const total = albums.reduce((n, e) => n + e.images.length, 0);

/** The first photos of the album; an album in parts (one per country) shows one photo of each part. */
const preview = (e: GalleryEvent): GalleryImage[] => {
  const first = (e.groups || []).map((g) => e.images.find((i) => i.group === g.id)).filter((i): i is GalleryImage => Boolean(i));
  const photos = [...first, ...e.images.filter((i) => !first.includes(i))];
  const lines = first.length > 4 ? Math.ceil(first.length / 4) : photos.length >= 8 ? 2 : 1;
  return photos.slice(0, lines * 4);
};

const GalleryPage = () => (
  <div className="min-h-screen bg-white">
    <section className="relative h-[45vh] md:h-[50vh] min-h-[300px] overflow-hidden">
      <img src={copy.hero.image} alt={copy.hero.imageAlt} className="w-full h-full object-cover object-center" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0A1E3D]/80 via-[#0A1E3D]/70 to-[#0A1E3D]/80"></div>
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center px-6 max-w-4xl">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold text-white mb-4">{copy.hero.heading}</h1>
          <p className="text-lg md:text-xl text-white/90 font-light max-w-2xl mx-auto">{copy.hero.text}</p>
          <p className="mt-5 inline-flex items-center gap-2 px-5 py-2 bg-white/10 backdrop-blur-sm rounded-[3px] border border-white/20 text-white/90 text-sm">
            <i className="ri-image-line w-4 h-4 flex items-center justify-center" aria-hidden="true"></i>
            <span>{total}{copy.hero.label}{albums.length}{copy.hero.label2}</span>
          </p>
        </div>
      </div>
    </section>

    <nav className="py-4 bg-white border-b border-gray-200" aria-label={copy.hero.ariaLabel}>
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex items-center gap-2 overflow-x-auto md:flex-wrap md:justify-center pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {albums.map((e) => (
            <Link key={e.slug} to={`/events/gallery/${e.slug}`} className="px-5 py-2.5 rounded-[3px] text-sm font-semibold transition-colors whitespace-nowrap flex-shrink-0 bg-white text-gray-700 border border-gray-200 hover:border-green-600 hover:text-green-700">
              {e.shortTitle || e.title}
            </Link>
          ))}
        </div>
      </div>
    </nav>

    {albums.map((e, row) => {
      const to = `/events/gallery/${e.slug}`;
      const photos = preview(e);
      const more = e.images.length - photos.length;
      return (
        <section key={e.slug} id={`section-${e.slug}`} className={`py-14 md:py-16 ${row % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold text-[#0A1E3D] mb-1">
                  <Link to={to} className="hover:text-green-700 transition-colors">{e.shortTitle || e.title}</Link>
                </h2>
                <p className="text-gray-600 text-sm">{e.images.length}{copy.album.photos}</p>
              </div>
              <Link to={to} className="self-start sm:self-auto px-6 py-2.5 bg-[#0A1E3D] text-white rounded-[3px] text-sm font-semibold hover:bg-[#152c52] transition-colors flex items-center gap-2 whitespace-nowrap">
                {copy.album.button}{e.images.length}{copy.album.button2}
                <i className="ri-arrow-right-line w-4 h-4 flex items-center justify-center rtl:rotate-180" aria-hidden="true"></i>
              </Link>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
              {photos.map((p, i) => (
                <Link key={p.url} to={p.group ? `${to}#${p.group}` : to} aria-label={p.caption || p.title} className="group relative block aspect-[4/3] overflow-hidden rounded-lg bg-gray-100">
                  <img
                    src={sized(p.url, 900)}
                    alt=""
                    loading={row === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    style={{ objectPosition: p.focus || (p.height > p.width ? '50% 22%' : '50% 40%') }}
                  />
                  {p.caption && !(more > 0 && i === photos.length - 1 && i >= (e.groups?.length ?? 0)) && (
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A1E3D] via-[#0A1E3D]/75 to-transparent px-3 pb-2.5 pt-10 text-[13px] md:text-sm font-semibold leading-snug text-white">{p.caption}</span>
                  )}
                  {more > 0 && i === photos.length - 1 && i >= (e.groups?.length ?? 0) && (
                    <span className="absolute inset-0 flex items-center justify-center bg-[#0A1E3D]/60 text-2xl md:text-3xl font-bold text-white" aria-hidden="true">+{more}</span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        </section>
      );
    })}
  </div>
);

export default GalleryPage;
