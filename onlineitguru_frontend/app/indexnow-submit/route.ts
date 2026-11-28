import { NextResponse } from "next/server";
import { getSitemapData } from "@/lib/sitemap-generator";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  return handleIndexNowSubmission();
}

export async function POST(request: Request) {
  return handleIndexNowSubmission();
}

async function handleIndexNowSubmission() {
  try {
    const key = "cb9d76d76ae964653284c58c2e5a16c8";
    const host = "onlineitguru.com";

    // Get all URLs from sitemap generator
    const sitemapData = await getSitemapData();
    const urlList = sitemapData.map((item) => item.url).slice(0, 10000); // IndexNow max limit per batch

    const payload = {
      host: host,
      key: key,
      keyLocation: `https://${host}/${key}.txt`,
      urlList: urlList,
    };

    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
      },
      body: JSON.stringify(payload),
    });

    const status = res.status;
    const text = await res.text();

    return NextResponse.json({
      success: status === 200 || status === 202,
      statusCode: status,
      message: status === 200 || status === 202 ? "Successfully submitted URLs to IndexNow!" : text,
      totalUrlsSubmitted: urlList.length,
      keyLocation: `https://${host}/${key}.txt`,
    });
  } catch (error: any) {
    console.error("IndexNow submission error:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
