import React from "react";
import TutorialsClient from "@/components/tutorials/TutorialsClient";
import { getSeoByPath, constructMetadata, JsonLd } from "@/lib/seo";
import { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoByPath("/tutorials");
  return constructMetadata(seo, {
    title: "Free IT Tutorials & Step-by-Step Learning Guides | OnlineITGuru",
    description: "Learn high-demand IT skills with our free step-by-step tutorials, courses, and guides curated by professional trainers.",
    canonicalUrl: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/tutorials`,
  });
}

export default async function TutorialsListingPage() {
  const seo = await getSeoByPath("/tutorials");
  return (
    <>
      <JsonLd jsonLd={seo?.metadata?.jsonLd} />
      <TutorialsClient />
    </>
  );
}
