/**
 * High-performance Universal LinkedIn Photo Extractor client helper.
 * Features:
 * - Client-side in-memory cache (0ms lookup)
 * - Browser sessionStorage persistence across route navigation
 * - In-flight request deduplication to prevent duplicate requests
 * - Dual backend fallback:
 *   1. Express production backend: POST /api/v1/public/extract-linkedin-photo
 *   2. Next.js local development endpoint: /api/extract-linkedin-photo
 */

const clientMemoryCache = new Map<string, string | null>();
const clientInFlight = new Map<string, Promise<string | null>>();

export async function extractLinkedinPhotoClient(url?: string | null): Promise<string | null> {
  if (!url || typeof url !== 'string' || !url.includes('linkedin.com/in/')) {
    return null;
  }

  const cleanUrl = url.trim();

  // 1. Check in-memory client cache (0ms instant response)
  if (clientMemoryCache.has(cleanUrl)) {
    return clientMemoryCache.get(cleanUrl) || null;
  }

  // 2. Check browser sessionStorage if running in browser
  if (typeof window !== 'undefined' && window.sessionStorage) {
    try {
      const stored = window.sessionStorage.getItem(`lip_${cleanUrl}`);
      if (stored !== null) {
        const parsed = stored === '__NONE__' ? null : stored;
        clientMemoryCache.set(cleanUrl, parsed);
        return parsed;
      }
    } catch {}
  }

  // 3. Deduplicate in-flight network requests
  if (clientInFlight.has(cleanUrl)) {
    return clientInFlight.get(cleanUrl) || null;
  }

  const fetchPromise = (async () => {
    let resultPhoto: string | null = null;

    // Try Express backend POST endpoint first
    try {
      const res = await fetch('/api/v1/public/extract-linkedin-photo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: cleanUrl })
      });
      if (res.ok) {
        const d = await res.json();
        const photo = d.data?.photoUrl || d.photoUrl;
        if (d.success && photo) {
          resultPhoto = photo;
        }
      }
    } catch {}

    // Fallback to Next.js route handler if not found
    if (!resultPhoto) {
      try {
        const res2 = await fetch(`/api/extract-linkedin-photo?url=${encodeURIComponent(cleanUrl)}`);
        if (res2.ok) {
          const d2 = await res2.json();
          const photo2 = d2.data?.photoUrl || d2.photoUrl;
          if (d2.success && photo2) {
            resultPhoto = photo2;
          }
        }
      } catch {}
    }

    // Cache the result in memory and sessionStorage
    clientMemoryCache.set(cleanUrl, resultPhoto);
    if (typeof window !== 'undefined' && window.sessionStorage) {
      try {
        window.sessionStorage.setItem(`lip_${cleanUrl}`, resultPhoto || '__NONE__');
      } catch {}
    }

    return resultPhoto;
  })().finally(() => {
    clientInFlight.delete(cleanUrl);
  });

  clientInFlight.set(cleanUrl, fetchPromise);
  return fetchPromise;
}
