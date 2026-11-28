import { NextResponse } from "next/server";
import { getSitemapData } from "@/lib/sitemap-generator";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const urls = await getSitemapData();

    const urlElements = urls
      .map((item) => {
        const lastmod = item.lastModified
          ? `<lastmod>${new Date(item.lastModified).toISOString().split("T")[0]}</lastmod>`
          : "";
        const changefreq = item.changeFrequency
          ? `<changefreq>${item.changeFrequency}</changefreq>`
          : "";
        const priority = typeof item.priority === "number"
          ? `<priority>${item.priority.toFixed(1)}</priority>`
          : "";

        return `  <url>
    <loc>${item.url}</loc>${lastmod ? `\n    ${lastmod}` : ""}${changefreq ? `\n    ${changefreq}` : ""}${priority ? `\n    ${priority}` : ""}
  </url>`;
      })
      .join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlElements}
</urlset>`;

    return new NextResponse(xml, {
      headers: {
        "Content-Type": "application/xml",
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
      },
    });
  } catch (error) {
    console.error("Failed to generate sitemap XML:", error);
    return new NextResponse("Error generating sitemap", { status: 500 });
  }
}
