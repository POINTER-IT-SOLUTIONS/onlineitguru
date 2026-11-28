import { Metadata } from 'next';
import React, { cache } from 'react';

export interface SeoResponseData {
  page?: {
    id: number;
    path: string;
    object: string;
    objectId: string;
    title: string;
    description: string;
    canonicalUrl: string;
    robotIndex: string;
    robotFollow: string;
    changeFrequency: string;
    priority: number;
    schema: string | null;
    focusKeyword: string;
    tagsHtml: string;
  };
  metaTags?: Array<{
    id: number;
    seoMetaTagId: number;
    name: string;
    content: string;
  }>;
  settings?: {
    site_title: string;
    robot_index: string;
    robot_follow: string;
    twitter_username: string;
  };
  metadata?: {
    title?: string;
    description?: string;
    keywords?: string;
    canonicalUrl?: string;
    robots?: {
      index?: boolean;
      follow?: boolean;
      raw?: string;
    };
    alternates?: {
      canonical?: string;
    };
    twitter?: {
      title?: string;
      description?: string;
      site?: string;
      creator?: string;
    };
    verification?: {
      google?: string;
    };
    openGraph?: {
      title?: string;
      description?: string;
      url?: string;
      type?: string | null;
      images?: Array<{
        url: string;
        width?: number;
        height?: number;
        alt?: string;
      }>;
    };
    jsonLd?: Array<any>;
    otherMeta?: Record<string, string>;
  };
}

export const getSeoByPath = cache(async (path: string): Promise<SeoResponseData | null> => {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) {
    return null;
  }
  try {
    const res = await fetch(`${apiUrl}/public/seo?path=${encodeURIComponent(path)}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(1500)
    });
    if (!res.ok) return null;
    const payload = await res.json();
    return payload?.data || null;
  } catch (error: any) {
    if (error.name === 'AbortError' || error.name === 'TimeoutError') {
      console.warn(`[SEO] Request timed out for path: ${path}`);
    } else {
      console.warn(`[SEO] Unable to fetch SEO for path ${path}: ${error?.message || 'Network error'}`);
    }
    return null;
  }
});

export const fetchSeoWithFallback = cache(async (paths: string[]): Promise<SeoResponseData | null> => {
  try {
    const results = await Promise.all(paths.map(p => getSeoByPath(p)));
    for (const seo of results) {
      if (seo?.metadata) {
        return seo;
      }
    }
  } catch {
    // Ignore error and allow fallback metadata construction
  }
  return null;
});

export function stripHtml(html?: string): string {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

export function getExcerpt(content?: string, length = 160): string {
  const text = stripHtml(content);
  if (text.length <= length) return text;
  return text.substring(0, length) + "...";
}

interface FallbackConfig {
  title?: string;
  description?: string;
  canonicalUrl?: string;
  keywords?: string;
}

export function constructMetadata(seo: SeoResponseData | null, fallback: FallbackConfig): Metadata {
  const meta = seo?.metadata;

  let rawTitle = meta?.title || fallback.title || "OnlineITGuru";
  let title = rawTitle.replace(/(\|\s*Online\s*IT\s*Guru\s*)+/gi, '').trim();
  title = title ? `${title} | OnlineITGuru` : "OnlineITGuru";

  const description = meta?.description || fallback.description || "Explore professional training programs, courses, and certifications.";
  const keywords = meta?.keywords || fallback.keywords || "";
  const canonical = meta?.alternates?.canonical || meta?.canonicalUrl || fallback.canonicalUrl;

  const robots = meta?.robots ? {
    index: meta.robots.index ?? true,
    follow: meta.robots.follow ?? true,
  } : {
    index: true,
    follow: true,
  };

  return {
    title,
    description,
    keywords,
    robots,
    alternates: canonical ? { canonical } : undefined,
    twitter: meta?.twitter ? {
      card: "summary_large_image",
      title: meta.twitter.title || title,
      description: meta.twitter.description || description,
      site: meta.twitter.site,
      creator: meta.twitter.creator,
    } : {
      card: "summary_large_image",
      title,
      description,
      site: "@onlineitguru",
    },
    openGraph: meta?.openGraph ? {
      title: meta.openGraph.title || title,
      description: meta.openGraph.description || description,
      url: meta.openGraph.url || canonical,
      type: (meta.openGraph.type as any) || "website",
      images: meta.openGraph.images?.length
        ? meta.openGraph.images
        : [{ url: "/og-image.png", width: 1200, height: 630, alt: "OnlineITGuru" }],
    } : {
      title,
      description,
      url: canonical,
      type: "website",
      images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "OnlineITGuru" }],
    },
    verification: meta?.verification ? {
      google: meta.verification.google,
    } : undefined,
  };
}

export const fetchResourceDetailServer = cache(async (type: string, slug: string): Promise<any> => {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) return null;
  const cleanSlug = slug.replace(/\.html$/i, '');
  const altSlug = slug.endsWith('.html') ? cleanSlug : `${slug}.html`;
  const tags = [type, `${type}-${slug}`, `${type}-${cleanSlug}`, 'resource-detail'];

  try {
    const res = await fetch(`${apiUrl}/public/${type}/${slug}`, {
      next: { revalidate: 0, tags },
      signal: AbortSignal.timeout(5000)
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.data) return data.data;
    }

    // Try alternate slug with or without .html
    const altRes = await fetch(`${apiUrl}/public/${type}/${altSlug}`, {
      next: { revalidate: 0, tags },
      signal: AbortSignal.timeout(5000)
    });
    if (altRes.ok) {
      const data = await altRes.json();
      if (data?.data) return data.data;
    }

    const searchRes = await fetch(`${apiUrl}/public/${type}?search=${encodeURIComponent(cleanSlug)}`, {
      next: { revalidate: 0, tags },
      signal: AbortSignal.timeout(5000)
    });
    if (searchRes.ok) {
      const data = await searchRes.json();
      const items = data?.data?.items || [];
      return items.find((item: any) => item.slug === slug || item.slug === altSlug || item.slug.replace(/\.html$/i, '') === cleanSlug) || items[0] || null;
    }
  } catch (error) {
    console.error(`[SEO] Failed to fetch resource server-side (${type}/${slug}):`, error);
  }
  return null;
});

export const fetchCategoryDetailServer = cache(async (slug: string): Promise<any> => {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) return null;
  try {
    const res = await fetch(`${apiUrl}/public/categories/${slug}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(1500)
    });
    if (res.ok) {
      const data = await res.json();
      return data?.data || null;
    }
    const listRes = await fetch(`${apiUrl}/public/categories`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(1500)
    });
    if (listRes.ok) {
      const data = await listRes.json();
      const list = data?.data || [];
      return list.find((c: any) => c.slug === slug) || null;
    }
  } catch (error) {
    console.error(`[SEO] Failed to fetch category server-side (${slug}):`, error);
  }
  return null;
});

export const fetchPublicPagesServer = cache(async (): Promise<any[]> => {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) return [];
  try {
    const res = await fetch(`${apiUrl}/public/pages`, {
      next: { revalidate: 60, tags: ['public-pages'] },
      signal: AbortSignal.timeout(1500)
    });
    if (res.ok) {
      const data = await res.json();
      return data?.data || [];
    }
  } catch (error) {
    console.error(`[SEO] Failed to fetch public pages server-side:`, error);
  }
  return [];
});

export function JsonLd({ jsonLd }: { jsonLd?: Array<any> }) {
  if (!jsonLd || jsonLd.length === 0) return null;
  return (
    <>
      {jsonLd.map((item, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(item) }}
        />
      ))}
    </>
  );
}
