import React from "react";
import ContactClient from "@/components/contact/ContactClient";
import { getSeoByPath, constructMetadata, JsonLd } from "@/lib/seo";
import { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoByPath("/contact");
  return constructMetadata(seo, {
    title: "Contact Us | OnlineITGuru",
    description: "Get in touch with OnlineITGuru. Reach out to our training experts and career advisors for any support, course inquiries, or career guidance.",
    canonicalUrl: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/contact`,
  });
}

export default async function ContactPage() {
  const seo = await getSeoByPath("/contact");
  return (
    <>
      <JsonLd jsonLd={seo?.metadata?.jsonLd} />
      <ContactClient />
    </>
  );
}
