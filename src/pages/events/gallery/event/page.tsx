
import { sized } from '../../../../mocks/galleryTypes';
import { useEffect, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { galleryEvents } from '../../../../mocks/galleryData';
import MasonryGrid from '../components/MasonryGrid';
import Lightbox from '../components/Lightbox';
import copy from '../../../../content/pages/gallery-album.json';
// Text, images and links: src/content/pages/gallery-album.json (editable in the website editors).

export default function GalleryEventPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<'photos' | 'videos'>('photos');
  const { hash } = useLocation();

  // Another album (or a link to one country, …#kenya) opens at the right place.
  useEffect(() => {
    setLightboxIndex(null);
    setActiveTab('photos');
    const part = hash && document.getElementById(hash.slice(1));
    if (part) part.scrollIntoView({ block: 'start' });
  }, [slug, hash]);

  // Guard against an undefined slug (should never happen, but adds robustness)
  if (!slug) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center px-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-3">{copy.main.heading}</h2>
          <p className="text-gray-600 mb-8">{copy.main.text}</p>
          <button
            onClick={() => navigate('/events/gallery')}
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >{copy.main.button}</button>
        </div>
      </div>
    );
  }

  const event = galleryEvents.find((e) => e.slug === slug);

  if (!event) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center px-6">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <i className="ri-image-line w-10 h-10 flex items-center justify-center text-gray-400 text-3xl"></i>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-3">{copy.main.heading2}</h2>
          <p className="text-gray-600 mb-8">{copy.main.text2}</p>
          <button
            onClick={() => navigate('/events/gallery')}
            className="bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >{copy.main.button2}</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <section className="relative py-20 overflow-hidden">
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${sized((event.images.find((i) => i.width > i.height) ?? event.images[0])?.url ?? '', 1800)})` }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0A1E3D]/85 via-[#0A1E3D]/75 to-[#0A1E3D]/85"></div>
        <div className="relative z-10 max-w-5xl mx-auto px-6 lg:px-8 text-center">
          {event.year && (
            <div className="inline-block bg-[#3CCB7F]/20 text-[#3CCB7F] border border-[#3CCB7F]/30 px-4 py-1.5 rounded-[3px] text-sm font-semibold mb-5">
              {event.year}
            </div>
          )}
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-5 leading-tight">
            {event.title}
          </h1>
          <p className="text-lg text-white/85 max-w-3xl mx-auto mb-6 leading-relaxed">
            {event.description}
          </p>
          <div className="flex items-center justify-center gap-6 text-white/80 text-sm">
            {event.date && (
              <span className="flex items-center gap-1.5">
                <i className="ri-calendar-line w-4 h-4 flex items-center justify-center"></i>
                {event.date}
              </span>
            )}
            <span className="flex items-center gap-1.5">
              <i className="ri-map-pin-line w-4 h-4 flex items-center justify-center"></i>
              {event.location}
            </span>
            <span className="flex items-center gap-1.5">
              <i className="ri-image-line w-4 h-4 flex items-center justify-center"></i>
              {event.images.length}{copy.hero.label}</span>
          </div>
        </div>
      </section>

      {/* Story (when the album has one) */}
      {event.story && event.story.length > 0 && (
        <section className="py-14 bg-white border-b border-gray-200">
          <div className="max-w-3xl mx-auto px-6 lg:px-8">
            {event.story.map((para, i) => (
              <p key={i} className={`text-gray-700 leading-relaxed ${i === 0 ? 'text-xl text-gray-900 font-medium' : 'text-lg mt-5'}`}>{para}</p>
            ))}
          </div>
        </section>
      )}

      {/* Tab Switcher (only when the album has videos) */}
      {event.videos.length > 0 && (
      <section className="py-4 bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex items-center justify-center">
            <div className="inline-flex bg-gray-100 rounded-full p-1">
              <button
                onClick={() => setActiveTab('photos')}
                className={`px-6 py-2 rounded-[3px] font-semibold text-sm transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'photos'
                    ? 'bg-green-600 text-white shadow-md'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <i className="ri-image-line me-1.5"></i>{copy.tabSwitcherOnlyWhenThe.button}{event.images.length})
              </button>
              <button
                onClick={() => setActiveTab('videos')}
                className={`px-6 py-2 rounded-[3px] font-semibold text-sm transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'videos'
                    ? 'bg-green-600 text-white shadow-md'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <i className="ri-video-line me-1.5"></i>{copy.tabSwitcherOnlyWhenThe.button2}{event.videos.length})
              </button>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* Photos - Masonry */}
      {activeTab === 'photos' && (
        <section className="py-12 bg-white">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            {event.groups && event.groups.length > 0 ? (
              <>
                <nav aria-label={event.title} className="mb-12 flex flex-wrap justify-center gap-2">
                  {event.groups.map((g) => (
                    <a
                      key={g.id}
                      href={`#${g.id}`}
                      onClick={(e) => {
                        e.preventDefault();
                        document.getElementById(g.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="px-5 py-2.5 rounded-[3px] text-sm font-semibold whitespace-nowrap bg-white text-gray-700 border border-gray-200 hover:border-green-600 hover:text-green-700 transition-colors"
                    >
                      {g.name}
                    </a>
                  ))}
                </nav>
                {event.groups.map((g) => {
                  const photos = event.images.filter((i) => i.group === g.id);
                  return (
                    <section key={g.id} id={g.id} className="scroll-mt-28 mb-14 last:mb-0">
                      <h2 className="mb-6 pb-3 border-b border-gray-200 text-2xl md:text-3xl font-bold text-[#0A1E3D]">{g.name}</h2>
                      <MasonryGrid images={photos} onImageClick={(idx) => setLightboxIndex(event.images.indexOf(photos[idx]))} />
                    </section>
                  );
                })}
              </>
            ) : (
              <MasonryGrid images={event.images} onImageClick={(idx) => setLightboxIndex(idx)} />
            )}
          </div>
        </section>
      )}

      {/* Videos */}
      {activeTab === 'videos' && (
        <section className="py-12 bg-white">
          <div className="max-w-7xl mx-auto px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {event.videos.map((video, idx) => (
                <div
                  key={idx}
                  className="group relative overflow-hidden rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300"
                >
                  {video.src ? (
                    <video
                      controls
                      playsInline
                      preload="none"
                      poster={video.thumbnail}
                      className="w-full max-h-[70vh] bg-black object-contain"
                      aria-label={video.title}
                    >
                      <source src={video.src} type="video/mp4" />
                    </video>
                  ) : (
                    <div className="relative w-full h-64">
                      <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover object-top" loading="lazy" />
                    </div>
                  )}
                  <div className="p-5 bg-white">
                    <h4 className="text-lg font-semibold text-gray-900">{video.title}</h4>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Navigation between events */}
      <section className="py-12 bg-gray-50 border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex items-center justify-between">
            {(() => {
              const currentIdx = galleryEvents.findIndex((e) => e.slug === slug);
              const prev = currentIdx > 0 ? galleryEvents[currentIdx - 1] : null;
              const next =
                currentIdx < galleryEvents.length - 1 ? galleryEvents[currentIdx + 1] : null;
              return (
                <>
                  {prev ? (
                    <a
                      href={`/events/gallery/${prev.slug}`}
                      className="flex items-center gap-2 text-gray-600 hover:text-green-600 transition-colors cursor-pointer group"
                    >
                      <i className="ri-arrow-left-line w-5 h-5 flex items-center justify-center group-hover:-translate-x-1 transition-transform"></i>
                      <div className="text-start">
                        <div className="text-xs text-gray-500">{copy.navigationBetweenEvents.text}</div>
                        <div className="font-semibold text-sm">
                          {prev.title.length > 40 ? `${prev.title.slice(0, 40)}...` : prev.title}
                        </div>
                      </div>
                    </a>
                  ) : (
                    <div />
                  )}
                  <button
                    onClick={() => navigate('/events/gallery')}
                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-lg font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <i className="ri-grid-line w-4 h-4 flex items-center justify-center"></i>{copy.navigationBetweenEvents.button}</button>
                  {next ? (
                    <a
                      href={`/events/gallery/${next.slug}`}
                      className="flex items-center gap-2 text-gray-600 hover:text-green-600 transition-colors cursor-pointer group"
                    >
                      <div className="text-end">
                        <div className="text-xs text-gray-500">{copy.navigationBetweenEvents.text2}</div>
                        <div className="font-semibold text-sm">
                          {next.title.length > 40 ? `${next.title.slice(0, 40)}...` : next.title}
                        </div>
                      </div>
                      <i className="ri-arrow-right-line w-5 h-5 flex items-center justify-center group-hover:translate-x-1 transition-transform"></i>
                    </a>
                  ) : (
                    <div />
                  )}
                </>
              );
            })()}
          </div>
        </div>
      </section>

      {/* Media Request */}
      <section className="py-16 bg-white">
        <div className="max-w-3xl mx-auto px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-4">{copy.mediaRequest.heading}</h2>
          <p className="text-gray-600 mb-8">{copy.mediaRequest.text}</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/contact/media-inquiries#hero"
              className="bg-green-600 hover:bg-green-700 text-white px-7 py-3 rounded-lg font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >{copy.mediaRequest.link}</a>
            <a
              href="/events/press-releases#hero"
              className="bg-white text-green-600 border-2 border-green-600 px-7 py-3 rounded-lg font-semibold hover:bg-green-50 transition-colors cursor-pointer whitespace-nowrap"
            >{copy.mediaRequest.link2}</a>
          </div>
        </div>
      </section>

      {/* Lightbox */}
      {lightboxIndex !== null && (
        <Lightbox
          title={event.shortTitle || event.title}
          images={event.images}
          currentIndex={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onNavigate={(idx) => setLightboxIndex(idx)}
        />
      )}
    </div>
  );
}
