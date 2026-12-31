import { useState, useEffect, useCallback, useRef } from 'react';
import { IS_RTL } from '@/lib/lang';
import { sized } from '../../../../mocks/galleryTypes';
import type { GalleryImage } from '../../../../mocks/galleryData';
import ui from '@/content/layout/ui.json';

interface LightboxProps {
  /** The event's title, shown under the photo. */
  title?: string;
  images: GalleryImage[];
  currentIndex: number;
  onClose: () => void;
  onNavigate: (index: number) => void;
}

/**
 * ============================================================================
 * LIGHTBOX — Fullscreen photo viewer with keyboard navigation
 * src/pages/events/gallery/components/Lightbox.tsx
 * ============================================================================
 *
 * Features:
 *   • Click anywhere outside the image to close
 *   • Arrow keys (← →) to navigate between photos
 *   • Escape key to close
 *   • Prev/Next arrow buttons on screen
 *   • Counter showing current position
 *   • Loading spinner while image loads
 *   • Swipe left or right with a finger, or pull with the mouse
 *   • The photo's caption when it has one, otherwise the event's title, and a counter
 *
 * You don't need to edit this file. The gallery page controls it via props.
 * ============================================================================
 */
export default function Lightbox({
  images,
  currentIndex,
  onClose,
  onNavigate,
  title,
}: LightboxProps) {
  const [loaded, setLoaded] = useState(false);

  // Navigate to the previous image (with wrap‑around)
  const handlePrev = useCallback(() => {
    setLoaded(false);
    const newIndex = currentIndex > 0 ? currentIndex - 1 : images.length - 1;
    onNavigate(newIndex);
  }, [currentIndex, images.length, onNavigate]);

  // Navigate to the next image (with wrap‑around)
  const handleNext = useCallback(() => {
    setLoaded(false);
    const newIndex = currentIndex < images.length - 1 ? currentIndex + 1 : 0;
    onNavigate(newIndex);
  }, [currentIndex, images.length, onNavigate]);

  // Keyboard shortcuts & body scroll lock
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'Escape':
          onClose();
          break;
        case 'ArrowLeft':
          handlePrev();
          break;
        case 'ArrowRight':
          handleNext();
          break;
        default:
          break;
      }
    };

    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKey);
    };
  }, [onClose, handlePrev, handleNext]);

  // Swipe: the photo follows the finger, and past 50 pixels the next one comes in.
  const start = useRef<{ x: number; y: number } | null>(null);
  const [pull, setPull] = useState(0);
  const swiped = useRef(false); // the click that ends a swipe must not close the viewer
  const release = () => {
    if (!start.current) return;
    start.current = null;
    swiped.current = Math.abs(pull) > 5;
    if (Math.abs(pull) > 50) (pull < 0 !== IS_RTL ? handleNext : handlePrev)();
    setPull(0);
  };

  // The photos on each side are loaded in advance, so a swipe shows them at once.
  useEffect(() => {
    [1, -1].forEach((by) => {
      const near = images[(currentIndex + by + images.length) % images.length];
      if (near) new Image().src = sized(near.url, 1800);
    });
  }, [currentIndex, images]);

  const image = images[currentIndex];

  // Guard against an invalid index – render nothing instead of crashing
  if (!image) {
    console.warn('Lightbox: image not found for index', currentIndex);
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={image.caption || title || image.title}
      className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center select-none"
      style={{ touchAction: 'pan-y pinch-zoom' }}
      onClick={() => {
        if (!swiped.current) onClose();
        swiped.current = false;
      }}
      onPointerDown={(e) => {
        if (e.isPrimary && !(e.target as HTMLElement).closest('button')) start.current = { x: e.clientX, y: e.clientY };
      }}
      onPointerMove={(e) => {
        if (!start.current || !e.isPrimary) return;
        const by = e.clientX - start.current.x;
        if (Math.abs(by) > Math.abs(e.clientY - start.current.y)) setPull(by);
      }}
      onPointerUp={release}
      onPointerLeave={release}
      onPointerCancel={() => {
        start.current = null;
        setPull(0);
      }}
    >
      {/* Close button */}
      <button
        onClick={onClose}
        className="absolute top-5 end-5 w-11 h-11 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors cursor-pointer z-10"
        aria-label={ui.gallery.close}
      >
        <i className="ri-close-line w-6 h-6 flex items-center justify-center text-xl"></i>
      </button>

      {/* Counter */}
      <div className="absolute top-5 start-5 text-white/70 text-sm font-medium z-10">
        {currentIndex + 1} / {images.length}
      </div>

      {/* Prev button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          handlePrev();
        }}
        className="absolute start-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors cursor-pointer z-10"
        aria-label={ui.gallery.previous}
      >
        <i className="ri-arrow-left-s-line w-7 h-7 flex items-center justify-center text-2xl"></i>
      </button>

      {/* Next button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          handleNext();
        }}
        className="absolute end-4 top-1/2 -translate-y-1/2 w-12 h-12 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center text-white transition-colors cursor-pointer z-10"
        aria-label={ui.gallery.next}
      >
        <i className="ri-arrow-right-s-line w-7 h-7 flex items-center justify-center text-2xl"></i>
      </button>

      {/* Image container */}
      <div
        className="max-w-6xl w-full mx-4 flex flex-col items-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="relative w-full flex items-center justify-center"
          style={{ maxHeight: '80vh' }}
        >
          {/* Loading spinner */}
          {!loaded && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-10 h-10 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
            </div>
          )}

          {/* Image */}
          <img
            src={sized(image.url, 1800)}
            draggable={false}
            style={{ transform: pull ? `translateX(${pull}px)` : undefined }}
            alt={image.title}
            onLoad={() => setLoaded(true)}
            className={`max-h-[80vh] max-w-full object-contain rounded-lg transition-opacity duration-300 ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>

        {/* A label per photo only when it says something the title does not (the country). */}
        <p className="mt-4 text-center text-white/60 text-sm">
          {(image.caption || title) && <span className="text-white font-semibold">{image.caption || title} · </span>}
          {currentIndex + 1} / {images.length}
        </p>
      </div>
    </div>
  );
}