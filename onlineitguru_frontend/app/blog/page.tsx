import React from "react";
import BlogClient from "@/components/blog/BlogClient";
import { getSeoByPath, constructMetadata, JsonLd } from "@/lib/seo";
import { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoByPath("/blog");
  return constructMetadata(seo, {
    title: "IT Training Blog & Free Learning Resources | OnlineITGuru",
    description: "Read the latest blogs, guides, career resources, and tech insights from certified IT experts at OnlineITGuru.",
    canonicalUrl: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/blog`,
  });
}

export default async function BlogListingPage() {
  const seo = await getSeoByPath("/blog");
  return (
    <>
      <JsonLd jsonLd={seo?.metadata?.jsonLd} />
      <BlogClient />
    </>
  );
}
