import React from "react";
import InterviewQuestionsClient from "@/components/interview-questions/InterviewQuestionsClient";
import { getSeoByPath, constructMetadata, JsonLd } from "@/lib/seo";
import { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoByPath("/interview-questions");
  return constructMetadata(seo, {
    title: "Top IT Interview Questions & Answers | OnlineITGuru",
    description: "Prepare for your next technical interview with our curated lists of interview questions and answers compiled by industry experts.",
    canonicalUrl: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/interview-questions`,
  });
}

export default async function InterviewQuestionsListingPage() {
  const seo = await getSeoByPath("/interview-questions");
  return (
    <>
      <JsonLd jsonLd={seo?.metadata?.jsonLd} />
      <InterviewQuestionsClient />
    </>
  );
}
