const dns = require('dns');
if (typeof dns.setDefaultResultOrder === 'function') {
  try {
    dns.setDefaultResultOrder('ipv4first');
  } catch (_) {}
}

// In-memory cache for scraped photos: cleanUrl -> { photoUrl, expiresAt }
const photoCache = new Map();
// In-flight promises to prevent parallel scraping of the same URL
const inFlightRequests = new Map();

const CACHE_HIT_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours for successful photos
const CACHE_MISS_TTL_MS = 2 * 60 * 60 * 1000;  // 2 hours for null/private photos

async function extractLinkedinPhoto(url) {
  if (!url || typeof url !== 'string') return null;
  let cleanUrl = url.trim();
  if (!cleanUrl) return null;
  if (!cleanUrl.startsWith('http://') && !cleanUrl.startsWith('https://')) {
    cleanUrl = 'https://' + cleanUrl;
  }

  if (!cleanUrl.includes('linkedin.com')) {
    return null;
  }

  // Check cache first (instant response)
  const cached = photoCache.get(cleanUrl);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.photoUrl;
  }

  // Deduplicate in-flight requests for the same URL
  if (inFlightRequests.has(cleanUrl)) {
    return inFlightRequests.get(cleanUrl);
  }

  const scrapePromise = (async () => {
    try {
      const response = await fetch(cleanUrl, {
        headers: {
          'User-Agent': 'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5'
        },
        redirect: 'follow',
        signal: AbortSignal.timeout(6000)
      });

      if (!response.ok && response.status !== 200) {
        photoCache.set(cleanUrl, { photoUrl: null, expiresAt: Date.now() + CACHE_MISS_TTL_MS });
        return null;
      }

      const html = await response.text();
      const match = html.match(/property=["']og:image["']\s+content=["']([^"']+)["']/i) ||
                    html.match(/content=["']([^"']+)["']\s+property=["']og:image["']/i) ||
                    html.match(/<meta\s+name=["']image["']\s+content=["']([^"']+)["']/i);

      if (match && match[1]) {
        const imgUrl = match[1].replace(/&amp;/g, '&');
        // Filter out default LinkedIn placeholder / ghost person images
        if (imgUrl.includes('ghost-person') || imgUrl.includes('default-avatar') || imgUrl.includes('static.licdn.com/aero-v1')) {
          photoCache.set(cleanUrl, { photoUrl: null, expiresAt: Date.now() + CACHE_MISS_TTL_MS });
          return null;
        }

        let finalUrl = imgUrl;

        // Persist image to AWS S3 permanently so it never expires or returns 403
        try {
          const imgRes = await fetch(imgUrl, { signal: AbortSignal.timeout(5000) });
          if (imgRes.ok) {
            const contentType = imgRes.headers.get('content-type') || 'image/jpeg';
            const arrayBuffer = await imgRes.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            const { uploadBufferToS3 } = require('./s3');
            const s3Url = await uploadBufferToS3(buffer, contentType, 'avatars');
            if (s3Url) {
              finalUrl = s3Url;
            }
          }
        } catch (s3Err) {
          console.warn('[extractLinkedinPhoto] S3 upload skipped, fallback to direct URL:', s3Err.message);
        }

        photoCache.set(cleanUrl, { photoUrl: finalUrl, expiresAt: Date.now() + CACHE_HIT_TTL_MS });
        return finalUrl;
      }

      photoCache.set(cleanUrl, { photoUrl: null, expiresAt: Date.now() + CACHE_MISS_TTL_MS });
      return null;
    } catch (err) {
      console.error('[extractLinkedinPhoto] Failed to extract LinkedIn photo:', err.message);
      // Cache failure briefly to prevent tight retry loops
      photoCache.set(cleanUrl, { photoUrl: null, expiresAt: Date.now() + 5 * 60 * 1000 });
      return null;
    } finally {
      inFlightRequests.delete(cleanUrl);
    }
  })();

  inFlightRequests.set(cleanUrl, scrapePromise);
  return scrapePromise;
}

module.exports = {
  extractLinkedinPhoto
};
