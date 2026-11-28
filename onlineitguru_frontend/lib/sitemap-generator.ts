import { MetadataRoute } from "next";

async function fetchAllItems(apiUrl: string, path: string): Promise<any[]> {
    const limit = 50;
    let allItems: any[] = [];
    try {
        // Fetch first page
        const res = await fetch(`${apiUrl}${path}?page=1&limit=${limit}`, { next: { revalidate: 3600 } });
        if (!res.ok) {
            console.error(`Failed to fetch page 1 for ${path}: Status ${res.status}`);
            return [];
        }
        const payload = await res.json();
        const firstPageItems = payload?.data?.items || [];
        if (Array.isArray(firstPageItems)) {
            allItems = [...firstPageItems];
        }

        const totalPages = payload?.data?.pagination?.totalPages || 1;
        if (totalPages > 1) {
            const fetchPromises = [];
            const maxPages = Math.min(totalPages, 50); // Capped at 50 pages (5000 items)
            for (let page = 2; page <= maxPages; page++) {
                fetchPromises.push(
                    fetch(`${apiUrl}${path}?page=${page}&limit=${limit}`, { next: { revalidate: 3600 } })
                        .then(async (r) => {
                            if (r.ok) {
                                const p = await r.json();
                                return p?.data?.items || [];
                            }
                            return [];
                        })
                        .catch((err) => {
                            console.error(`Error fetching page ${page} for ${path}:`, err);
                            return [];
                        })
                );
            }
            const pagesResults = await Promise.all(fetchPromises);
            for (const items of pagesResults) {
                if (Array.isArray(items)) {
                    allItems = allItems.concat(items);
                }
            }
        }
    } catch (e) {
        console.error(`Failed to fetch items for sitemap at ${path}:`, e);
    }
    return allItems;
}

export async function getSitemapData(): Promise<MetadataRoute.Sitemap> {
    let baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://onlineitguru.com";
    if (baseUrl.includes("localhost") && process.env.NODE_ENV === "production") {
        baseUrl = "https://onlineitguru.com";
    }
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "https://onlineitguru.com/api/v1";

    // 1. Fetch dynamic courses
    let courseUrls: MetadataRoute.Sitemap = [];
    const courses = await fetchAllItems(apiUrl, "/public/courses");
    courseUrls = courses
        .filter((c: any) => (c.status || '').toLowerCase() === 'active' && c.slug)
        .map((course: any) => ({
            url: `${baseUrl}/${course.slug}`,
            lastModified: new Date(course.updatedAt || course.updated_at || course.createdAt || course.created_at || new Date()),
            changeFrequency: "daily" as const,
            priority: 0.8,
        }));

    // 2. Fetch dynamic categories
    let categoryUrls: MetadataRoute.Sitemap = [];
    try {
        const res = await fetch(`${apiUrl}/public/categories`, { next: { revalidate: 3600 } });
        if (res.ok) {
            const payload = await res.json();
            const categories = payload?.data || [];
            categoryUrls = categories
                .filter((c: any) => c.slug)
                .map((cat: any) => ({
                    url: `${baseUrl}/courses/${cat.slug}`,
                    lastModified: new Date(cat.updatedAt || cat.updated_at || cat.createdAt || cat.created_at || new Date()),
                    changeFrequency: "daily" as const,
                    priority: 0.7,
                }));
        }
    } catch (e) {
        console.error("Failed to fetch categories for sitemap:", e);
    }

    // 3. Fetch dynamic blogs
    let blogUrls: MetadataRoute.Sitemap = [];
    const blogs = await fetchAllItems(apiUrl, "/public/blogs");
    blogUrls = blogs
        .filter((post: any) => post.slug)
        .map((post: any) => ({
            url: `${baseUrl}/blog/${post.slug}`,
            lastModified: new Date(post.publishedAt || post.updatedAt || post.updated_at || post.createdAt || post.created_at || new Date()),
            changeFrequency: "daily" as const,
            priority: 0.6,
        }));

    // 4. Fetch dynamic tutorials
    let tutorialUrls: MetadataRoute.Sitemap = [];
    const tutorials = await fetchAllItems(apiUrl, "/public/tutorials");
    tutorialUrls = tutorials
        .filter((tut: any) => tut.slug)
        .map((tut: any) => ({
            url: `${baseUrl}/tutorials/${tut.slug}`,
            lastModified: new Date(tut.publishedAt || tut.updatedAt || tut.updated_at || tut.createdAt || tut.created_at || new Date()),
            changeFrequency: "daily" as const,
            priority: 0.6,
        }));

    // 5. Fetch dynamic interview questions
    let interviewUrls: MetadataRoute.Sitemap = [];
    const interviewQuestions = await fetchAllItems(apiUrl, "/public/interview-questions");
    interviewUrls = interviewQuestions
        .filter((q: any) => q.slug)
        .map((q: any) => ({
            url: `${baseUrl}/interview-questions/${q.slug}`,
            lastModified: new Date(q.publishedAt || q.updatedAt || q.updated_at || q.createdAt || q.created_at || new Date()),
            changeFrequency: "daily" as const,
            priority: 0.6,
        }));

    // 6. Base / Static URLs
    const staticUrls: MetadataRoute.Sitemap = [
        {
            url: baseUrl,
            lastModified: new Date(),
            changeFrequency: "daily" as const,
            priority: 1.0,
        },
        {
            url: `${baseUrl}/courses`,
            lastModified: new Date(),
            changeFrequency: "daily" as const,
            priority: 0.9,
        },
        {
            url: `${baseUrl}/blog`,
            lastModified: new Date(),
            changeFrequency: "daily" as const,
            priority: 0.7,
        },
        {
            url: `${baseUrl}/tutorials`,
            lastModified: new Date(),
            changeFrequency: "daily" as const,
            priority: 0.7,
        },
        {
            url: `${baseUrl}/interview-questions`,
            lastModified: new Date(),
            changeFrequency: "daily" as const,
            priority: 0.7,
        },
    ];

    // Combine all URLs, filtering out potential duplicates by URL
    const allUrls = [
        ...staticUrls,
        ...courseUrls,
        ...categoryUrls,
        ...blogUrls,
        ...tutorialUrls,
        ...interviewUrls,
    ];

    const uniqueUrlsMap = new Map<string, typeof allUrls[0]>();
    for (const item of allUrls) {
        uniqueUrlsMap.set(item.url, item);
    }

    return Array.from(uniqueUrlsMap.values());
}
