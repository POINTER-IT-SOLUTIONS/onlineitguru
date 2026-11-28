import { NextRequest, NextResponse } from "next/server";

// Server-side cache for extracted photos
const serverCache = new Map<string, { photoUrl: string | null; expiresAt: number }>();
const inFlightServer = new Map<string, Promise<string | null>>();

const TTL_FOUND = 24 * 60 * 60 * 1000; // 24 hours
const TTL_NOT_FOUND = 2 * 60 * 60 * 1000; // 2 hours

export async function GET(req: NextRequest) {
    const { searchParams } = new URL(req.url);
    const url = searchParams.get("url");
    return handleExtract(url);
}

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();
        return handleExtract(body?.url);
    } catch {
        return NextResponse.json({ success: false, photoUrl: null, data: { photoUrl: null } });
    }
}

async function handleExtract(url: string | null) {
    if (!url || typeof url !== "string") {
        return NextResponse.json({ success: false, photoUrl: null, data: { photoUrl: null } });
    }

    let cleanUrl = url.trim();
    if (!cleanUrl.startsWith("http://") && !cleanUrl.startsWith("https://")) {
        cleanUrl = "https://" + cleanUrl;
    }

    if (!cleanUrl.includes("linkedin.com/in/")) {
        return NextResponse.json({ success: false, photoUrl: null, data: { photoUrl: null } });
    }

    // Return from cache if valid
    const cached = serverCache.get(cleanUrl);
    if (cached && cached.expiresAt > Date.now()) {
        const hasPhoto = Boolean(cached.photoUrl);
        return NextResponse.json({
            success: hasPhoto,
            photoUrl: cached.photoUrl,
            data: { photoUrl: cached.photoUrl }
        });
    }

    // Deduplicate in-flight requests
    if (inFlightServer.has(cleanUrl)) {
        const photo = await inFlightServer.get(cleanUrl);
        return NextResponse.json({
            success: Boolean(photo),
            photoUrl: photo,
            data: { photoUrl: photo }
        });
    }

    const scrapeTask = (async () => {
        try {
            const res = await fetch(cleanUrl, {
                headers: {
                    "User-Agent": "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
                    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
                    "Accept-Language": "en-US,en;q=0.5"
                },
                redirect: "follow",
                signal: AbortSignal.timeout(5000)
            });

            if (!res.ok) {
                serverCache.set(cleanUrl, { photoUrl: null, expiresAt: Date.now() + TTL_NOT_FOUND });
                return null;
            }

            const html = await res.text();
            const match =
                html.match(/property=["']og:image["']\s+content=["']([^"']+)["']/i) ||
                html.match(/content=["']([^"']+)["']\s+property=["']og:image["']/i) ||
                html.match(/<meta\s+name=["']image["']\s+content=["']([^"']+)["']/i);

            if (match && match[1]) {
                const imgUrl = match[1].replace(/&amp;/g, "&");
                if (
                    !imgUrl.includes("ghost-person") &&
                    !imgUrl.includes("default-avatar") &&
                    !imgUrl.includes("static.licdn.com/aero-v1")
                ) {
                    serverCache.set(cleanUrl, { photoUrl: imgUrl, expiresAt: Date.now() + TTL_FOUND });
                    return imgUrl;
                }
            }

            serverCache.set(cleanUrl, { photoUrl: null, expiresAt: Date.now() + TTL_NOT_FOUND });
            return null;
        } catch {
            serverCache.set(cleanUrl, { photoUrl: null, expiresAt: Date.now() + 5 * 60 * 1000 });
            return null;
        } finally {
            inFlightServer.delete(cleanUrl);
        }
    })();

    inFlightServer.set(cleanUrl, scrapeTask);
    const photo = await scrapeTask;

    return NextResponse.json({
        success: Boolean(photo),
        photoUrl: photo,
        data: { photoUrl: photo }
    });
}
