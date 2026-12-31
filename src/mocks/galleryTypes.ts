/**
 * ============================================================================
 * GALLERY TYPES & HELPER
 * src/mocks/galleryTypes.ts
 * ============================================================================
 *
 * Types of the gallery albums, and the picture sizing helper.
 * Photos live in this repository: public/media/photos/ and public/media/ldii/ (x.webp + x-sm.webp).
 * ============================================================================
 */

// ============================================================
// INTERFACES (Type definitions - do not modify)
// ============================================================
export interface GalleryImage {
  url: string;      // /media/photos/x.webp, or a full address
  title: string;    // Description for screen readers and Google
  width: number;    // Width ratio for masonry grid layout
  height: number;   // Height ratio for masonry grid layout
  caption?: string; // Shown on the photo (Diplomatic Engagements: "Kenyan Diplomatic Engagement")
  group?: string;   // The part of the album it belongs to: an id of the album's `groups`
  focus?: string;   // Which part stays visible in the equal tiles of the gallery page, e.g. "50% 57%"
}

export interface GalleryVideo {
  title: string;      // Video caption
  thumbnail: string; // Video thumbnail URL 
  src?: string;      // The video file (/media/video/x.mp4). Without it only the thumbnail shows.
}

export interface GalleryEvent {
  slug: string;        // URL-friendly name (e.g. "my-event-2025")
  title: string;       // Full event name displayed on the page
  shortTitle?: string; // Optional short name for the gallery filter tabs
  year: string;        // Year (e.g. "2025")
  date: string;        // Full date (e.g. "September 8–10, 2025")
  location: string;    // City, Country
  description: string;
  story?: string[];   // Optional story paragraphs shown above the photos
  groups?: { id: string; name: string }[]; // Parts of the album, in order (one per country)
  images: GalleryImage[];  // Array of all photos for this event
  videos: GalleryVideo[];  // Array of videos (empty array [] if none)
}
/** Same photo at a sensible size and format for the screen (smaller, faster, same look). */
const SITE_BASE = __BASE_PATH__.replace(/\/+$/, '');
export const sized = (url: string, width: number): string => {
  if (/res\.cloudinary\.com\/[^/]+\/image\/upload\/(?![a-z]{1,2}_)/.test(url))
    return url.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
  if (/^\/media\//.test(url)) {
    // Repo photos (public/media/…) work under the site's base path too (the GitHub Pages copy lives at /ldii_website/).
    // Repo gallery photos come in two sizes: x.webp (1600px) and x-sm.webp (640px).
    const file = width <= 900 && /^\/media\/(?:ldii|photos)\/.+\.webp$/.test(url) ? url.replace(/\.webp$/, '-sm.webp') : url;
    return SITE_BASE + file;
  }
  return url;
};
