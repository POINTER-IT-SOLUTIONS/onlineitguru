import React from "react";
import CorporateTrainingClient from "@/components/corporate/CorporateTrainingClient";
import { getSeoByPath, constructMetadata, JsonLd } from "@/lib/seo";
import { Metadata } from "next";
import CorporateTraining from "@/components/home/CorporateTraining";
import LogoTicker from "@/components/corporate/LogoTicker";
import SkillsCatalog from "@/components/corporate/SkillsCatalog";
import CertificationsGrid from "@/components/corporate/CertificationsGrid";
import CorporateContactSection from "@/components/corporate/CorporateContactSection";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeoByPath("/corporate-training");
  return constructMetadata(seo, {
    title: "Corporate Training | Enterprise Upskilling Solutions | OnlineITGuru",
    description: "Empower your organization with tailored enterprise training programs. Expert-led, customized curriculum, flexible delivery modes, and tracking dashboard.",
    canonicalUrl: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/corporate-training`,
  });
}

export default async function CorporateTrainingPage() {
  const seo = await getSeoByPath("/corporate-training");
  return (
    <>
      <JsonLd jsonLd={seo?.metadata?.jsonLd} />
      <div className="pt-24">
        <CorporateTraining
          badge="Corporate Training"
          title={
            <>
              Empower Your Workforce.<br />
              Build AI & Digital Readiness.
            </>
          }
          subtitle="Empower your workforce with an AI-first learning platform featuring expert-led programs in AI, data, power skills, and industry-recognized certifications."
          showBenefits={false}
        />
        <LogoTicker />
        <SkillsCatalog />
        <CertificationsGrid />
        <CorporateContactSection />
      </div>
    </>
  );
}
