import React, { cache } from "react";
import CourseDetailShell from "@/components/courses/CourseDetailShell";
import { redirect } from "next/navigation";
import {
  fetchSeoWithFallback,
  constructMetadata,
  fetchResourceDetailServer,
  getExcerpt,
  JsonLd
} from "@/lib/seo";
import { Metadata } from "next";

interface Props {
  params: Promise<{ slug: string }>;
}

const getCategories = cache(async () => {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (!apiUrl) return [];
  try {
    const res = await fetch(`${apiUrl}/public/categories`, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const payload = await res.json();
    return payload?.data || [];
  } catch {
    return [];
  }
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getCategories();
  const isCategory = categories.some((c: any) => c.slug === slug);

  // Courses redirect to /{slug}, so canonical metadata lives there
  if (!isCategory) {
    const paths = [`/${slug}`, `/courses/${slug}`];
    const seo = await fetchSeoWithFallback(paths);
    const course = await fetchResourceDetailServer("courses", slug);
    const title = course?.title || slug.replace(/-/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
    const count = Number(course?.totalLearners || course?.totalReviews || 2925);
    const learnersSnippet = count ? ` (${count.toLocaleString()}+ Learners)` : '';
    const baseDesc = course?.subtitle || getExcerpt(course?.description, 135) || `Learn ${title} from top experts.`;
    const description = /learners?/i.test(baseDesc) ? baseDesc : `${baseDesc}${learnersSnippet}`;
    return constructMetadata(seo, {
      title: `${title} | OnlineITGuru`,
      description,
      // Canonical points to the correct /{slug} URL
      canonicalUrl: `${process.env.NEXT_PUBLIC_APP_URL || "https://onlineitguru.com"}/${slug}`,
    });
  }

  const paths = [`/courses/${slug}`, `/course/${slug}`];
  const seo = await fetchSeoWithFallback(paths);
  const category = categories.find((c: any) => c.slug === slug);
  const title = category ? `${category.title} Courses` : slug.replace(/-/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
  const description = category?.description || `Browse our industry-leading ${title} training courses.`;

  return constructMetadata(seo, {
    title: `${title} | OnlineITGuru`,
    description,
    canonicalUrl: `${process.env.NEXT_PUBLIC_APP_URL || "https://onlineitguru.com"}/courses/${slug}`,
  });
}

export default async function CoursesSlugPage({ params }: Props) {
  const { slug } = await params;
  const categories = await getCategories();
  const isCategory = categories.some((c: any) => c.slug === slug);

  // If it's not a category, redirect to the canonical course URL /{slug}
  if (!isCategory) {
    redirect(`/${slug}`);
  }

  const paths = [`/courses/${slug}`, `/course/${slug}`];
  const seo = await fetchSeoWithFallback(paths);

  return (
    <>
      <JsonLd jsonLd={seo?.metadata?.jsonLd} />
      <CourseDetailShell slug={slug} initialCategories={categories} />
    </>
  );
}