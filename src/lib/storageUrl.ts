/**
 * Supabase Storage image-transform helpers.
 * Uses the render/image endpoint so images are resized on-the-fly,
 * reducing bandwidth and improving LCP on the book catalog pages.
 *
 * Supabase image transform API:
 *   https://[project].supabase.co/storage/v1/render/image/public/<bucket>/<file>?width=N&quality=N
 */

const BASE = import.meta.env.VITE_SUPABASE_URL as string;

/**
 * Returns an optimised URL for a book cover stored in the `book-covers` bucket.
 *
 * @param pathOrUrl  Either a bare filename ("my-book.jpg") or a full Supabase
 *                   public URL — the function handles both.
 * @param width      Desired render width in px (default 280 for cards, use 520 for detail).
 * @param quality    JPEG/WebP quality 1-100 (default 80).
 */
export function bookCoverUrl(pathOrUrl: string, width = 280, quality = 80): string {
  if (!pathOrUrl) return '';

  // External URLs (Open Library, etc.) — pass through directly, no transform needed
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    // Only apply Supabase image transform for our own Storage URLs
    if (pathOrUrl.includes(BASE) && pathOrUrl.includes('/book-covers/')) {
      const filename = pathOrUrl.split('/book-covers/').pop()!;
      return `${BASE}/storage/v1/render/image/public/book-covers/${filename}?width=${width}&quality=${quality}`;
    }
    return pathOrUrl;
  }

  // Bare filename in our book-covers bucket
  return `${BASE}/storage/v1/render/image/public/book-covers/${pathOrUrl}?width=${width}&quality=${quality}`;
}

/**
 * Returns an optimised URL for a profile picture stored in the `profile-pictures` bucket.
 *
 * @param pathOrUrl  Either a bare path ("uuid/avatar.jpg") or a full Supabase public URL.
 * @param width      Desired render width in px (default 80 for avatars).
 * @param quality    JPEG/WebP quality 1-100 (default 80).
 */
export function profilePicUrl(pathOrUrl: string, width = 80, quality = 80): string {
  if (!pathOrUrl) return '';

  // External URLs — pass through directly
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    if (pathOrUrl.includes(BASE) && pathOrUrl.includes('/profile-pictures/')) {
      const filename = pathOrUrl.split('/profile-pictures/').pop()!;
      return `${BASE}/storage/v1/render/image/public/profile-pictures/${filename}?width=${width}&quality=${quality}`;
    }
    return pathOrUrl;
  }

  // Bare path in our profile-pictures bucket
  return `${BASE}/storage/v1/render/image/public/profile-pictures/${pathOrUrl}?width=${width}&quality=${quality}`;
}
