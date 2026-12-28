import { useState, useEffect, useCallback } from 'react';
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
 *   • The event's title and a counter (no label per photo)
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

  const image = images[currentIndex];

  // Guard against an invalid index – render nothing instead of crashing
  if (!image) {
    console.warn('Lightbox: image not found for index', currentIndex);
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center"
      onClick={onClose}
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
            alt={image.title}
            onLoad={() => setLoaded(true)}
            className={`max-h-[80vh] max-w-full object-contain rounded-lg transition-opacity duration-300 ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>

        {/* No label per photo: the event's title says what the pictures are about. */}
        <p className="mt-4 text-center text-white/60 text-sm">
          {title && <span className="text-white font-semibold">{title} · </span>}
          {currentIndex + 1} / {images.length}
        </p>
      </div>
    </div>
  );
}