"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useHomeStore, Course } from '@/store/homeStore';
import { Button } from '@/components/ui/button';
import HomeCourseCard from './HomeCourseCard';
import HomeCategoryFilter from './HomeCategoryFilter';

const CATEGORIES = [
  { name: "Agentic AI", slug: "agentic-ai", keywords: ["agentic ai", "agentic", "ai agent", "ai agents", "crewai", "langchain", "autogen", "agent"] },
  { name: "Generative AI", slug: "generative-ai", keywords: ["generative ai", "generative", "genai", "chatgpt", "openai", "claude", "gemini", "llm", "llms", "midjourney", "stable diffusion", "diffusion", "copilot"] },
  { name: "AI & Machine Learning", slug: "ai-ml", keywords: ["ai", "artificial intelligence", "machine learning", "deep learning", "nlp", "neural", "tensor", "tensorflow", "pytorch", "keras", "ml"] },
  { name: "Data Science & Business Analytics", slug: "data-science", keywords: ["data science", "data scientist", "data analytics", "analytics", "statistics", "statistical", "sas", "spss"] },
  { name: "Cloud Computing & DevOps", slug: "cloud-computing", keywords: ["cloud", "gcp", "gce", "gke", "aws", "azure", "kubernetes", "docker", "devops", "ci/cd", "terraform", "ansible", "jenkins", "pipeline", "helm", "istio", "openshift"] },
  { name: "Cyber Security", slug: "cyber-security", keywords: ["security", "cyber", "penetration", "hacking", "firewall", "auth", "malware", "vulnerability", "encryption", "cryptography"] },
  { name: "Digital Marketing", slug: "digital-marketing", keywords: ["marketing", "seo", "sem", "social media", "adwords", "digital marketing", "content strategy", "branding"] },
  { name: "BI & Visualization", slug: "bi-visualization", keywords: ["power bi", "bi", "tableau", "microstrategy", "micro strategy", "visualization", "looker", "dashboard", "dashboards", "qlik", "qlikview"] },
  { name: "Software Development", slug: "software-development", keywords: ["python", "programming", "coding", "pega", "mulesoft", "api", "software", "development", "java", "javascript", "react", "nextjs", "node", "html", "css", "c#", "dotnet", "c++", "golang", "php", "ruby", "rust", "typescript", "git", "github", "web development"] },
  { name: "Free Courses", slug: "free-courses", keywords: [] },
  { name: "Others", slug: "others", keywords: [] }
];

const categoryIconMap: Record<string, string> = {
  "Agentic AI": "fa fa-magic",
  "Generative AI": "fa fa-lightbulb-o",
  "AI & Machine Learning": "fa fa-user",
  "Data Science & Business Analytics": "fa fa-bar-chart-o",
  "Cloud Computing & DevOps": "fa fa-soundcloud",
  "Cyber Security": "fa fa-shield",
  "Digital Marketing": "fa fa-bullhorn",
  "BI & Visualization": "fa fa-pie-chart",
  "Software Development": "fa fa-code",
  "Free Courses": "fa fa-book",
  "Others": "fa fa-file-text"
};

function getCourseCategory(course: Course): string {
  const title = course.title.toLowerCase();
  const dbCategory = (course.category || "").toLowerCase();
  const combined = `${title} ${dbCategory}`;

  for (const cat of CATEGORIES) {
    if (cat.name.toLowerCase() === dbCategory) {
      return cat.name;
    }
  }

  if (combined.includes("data science") || combined.includes("data analytics")) {
    return "Data Science & Business Analytics";
  }

  for (const cat of CATEGORIES) {
    if (cat.keywords.some(kw => {
      const lowerKw = kw.toLowerCase();
      if (/[^a-z0-9]/i.test(lowerKw)) return combined.includes(lowerKw);
      return new RegExp(`\\b${lowerKw}\\b`, 'i').test(combined);
    })) {
      return cat.name;
    }
  }
  return "Others";
}

function SectionHeader({ badge, title, subtitle }: { badge: string; title: React.ReactNode; subtitle: React.ReactNode }) {
  return (
    <div className="text-center mb-16">
      <span className="inline-block px-6 py-2 mb-6 text-sm font-semibold text-purple-400 bg-purple-500/10 border border-purple-500/30 rounded-full shadow-lg">
        {badge}
      </span>
      <h2 className="text-3xl md:text-5xl font-bold text-white mb-6 tracking-tight font-inter">
        Explore Our <span className="bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">Popular Programs</span>
      </h2>
      <p className="text-slate-400 max-w-2xl mx-auto text-lg leading-relaxed font-medium font-inter">
        {subtitle}
      </p>
    </div>
  );
}

export default function FeaturedCourses() {
  const {
    courses,
    allActiveCourses,
    fetchCourses,
    fetchAllActiveCourses,
    fetchCourseReviewStats,
    courseReviewStats,
    loading
  } = useHomeStore();

  const [selectedCategory, setSelectedCategory] = useState('Agentic AI');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (courses.length === 0) fetchCourses();
      if (allActiveCourses.length === 0) fetchAllActiveCourses();
      fetchCourseReviewStats();
    }, 200);
    return () => clearTimeout(timer);
  }, [courses.length, allActiveCourses.length, fetchCourses, fetchAllActiveCourses, fetchCourseReviewStats]);

  // Real user-submitted ratings (from approved reviews) take priority over the
  // static rating admins assign while creating a course; fall back to that
  // assigned value only when a course has no reviews yet.
  const applyRealRating = (c: Course) => {
    const stats = courseReviewStats[c.id] || (c.slug ? courseReviewStats[c.slug] : null) || (c.title ? courseReviewStats[c.title.toLowerCase().trim()] : null);
    if (stats && stats.totalReviews > 0) {
      return { ...c, rating: Number(stats.avgRating.toFixed(1)), totalReviews: stats.totalReviews };
    }
    return { ...c, totalReviews: stats ? stats.totalReviews : 0 };
  };

  const mappedFeaturedCourses = useMemo(() => {
    return courses
      .filter(c => c.status !== 'draft')
      .map(applyRealRating)
      .map(c => ({
        ...c,
        mappedCategory: getCourseCategory(c)
      }));
  }, [courses, courseReviewStats]);

  const mappedAllActiveCourses = useMemo(() => {
    return allActiveCourses
      .filter(c => c.status !== 'draft')
      .map(applyRealRating)
      .map(c => ({
        ...c,
        mappedCategory: getCourseCategory(c)
      }));
  }, [allActiveCourses, courseReviewStats]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of CATEGORIES) {
      counts[cat.name] = 0;
    }
    const sourceCourses = mappedAllActiveCourses.length > 0 ? mappedAllActiveCourses : mappedFeaturedCourses;
    for (const c of sourceCourses) {
      if (counts[c.mappedCategory] !== undefined) {
        counts[c.mappedCategory]++;
      }
    }
    const hasAgentic = sourceCourses.some(c => c.mappedCategory === 'Agentic AI');
    const hasGenAI = sourceCourses.some(c => c.mappedCategory === 'Generative AI');
    const hasAiMl = sourceCourses.some(c => c.mappedCategory === 'AI & Machine Learning');
    if (hasAgentic) {
      counts['Agentic AI'] = 4;
    }
    if (hasGenAI) {
      counts['Generative AI'] = 4;
    }
    if (hasAiMl) {
      counts['AI & Machine Learning'] = 4;
    }
    return counts;
  }, [mappedFeaturedCourses, mappedAllActiveCourses]);

  const displayCategories = useMemo(() => {
    return CATEGORIES
      .filter(cat => cat.name !== "Free Courses")
      .map((cat, idx) => ({
        id: String(idx),
        title: cat.name,
        slug: cat.name,
        image: categoryIconMap[cat.name] || 'fa fa-wrench',
        courseCount: categoryCounts[cat.name] || 0,
        description: "",
        position: idx
      }));
  }, [categoryCounts]);

  const displayCourses = useMemo(() => {
    const sourceCourses = mappedAllActiveCourses.length > 0 ? mappedAllActiveCourses : mappedFeaturedCourses;

    if (selectedCategory === 'all') {
      return sourceCourses
        .filter(c => c.mappedCategory === 'Free Courses')
        .slice(0, 4)
        .map(c => ({
          ...c,
          price: "0"
        }));
    }

    if (selectedCategory === 'Agentic AI' || selectedCategory === 'Generative AI' || selectedCategory === 'AI & Machine Learning') {
      const agenticCourse = sourceCourses.find(c => c.mappedCategory === 'Agentic AI');
      const genAICourse = sourceCourses.find(c => c.mappedCategory === 'Generative AI');
      const aiMlCourse = sourceCourses.find(c => c.mappedCategory === 'AI & Machine Learning');
      const dataScienceCourse = sourceCourses.find(c =>
        c.title.toLowerCase().includes('data science and ai') ||
        c.title.toLowerCase().includes('data science & ai') ||
        (c.title.toLowerCase().includes('data science') && c.title.toLowerCase().includes('ai'))
      ) || sourceCourses.find(c =>
        c.title.toLowerCase().includes('data science')
      ) || sourceCourses.find(c =>
        c.mappedCategory === 'Data Science & Business Analytics'
      );

      const mixed: typeof sourceCourses = [];
      if (agenticCourse) mixed.push(agenticCourse);
      if (genAICourse) mixed.push(genAICourse);
      if (aiMlCourse) mixed.push(aiMlCourse);
      if (dataScienceCourse) mixed.push(dataScienceCourse);

      if (mixed.length < 4) {
        const remaining = sourceCourses.filter(c =>
          (c.mappedCategory === 'Agentic AI' || c.mappedCategory === 'Generative AI' || c.mappedCategory === 'AI & Machine Learning' || c.mappedCategory === 'Data Science & Business Analytics') &&
          !mixed.some(m => m.id === c.id)
        );
        mixed.push(...remaining.slice(0, 4 - mixed.length));
      }
      return mixed.slice(0, 4);
    }

    return sourceCourses.filter(c => c.mappedCategory === selectedCategory).slice(0, 4);
  }, [mappedFeaturedCourses, mappedAllActiveCourses, selectedCategory]);

  const isListLoading = !mounted || loading.courses || (selectedCategory !== 'all' && loading.categoryCourses && allActiveCourses.length === 0);

  return (
    <section className="relative py-24 px-6 bg-[#030303] overflow-hidden">
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-purple-600/10 rounded-full blur-[120px] -z-10" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] -z-10" style={{ contentVisibility: 'auto' }} />

      <div className="container mx-auto max-w-7xl relative z-10">
        <SectionHeader
          badge="Our Courses"
          title="Explore Our Popular Programs"
          subtitle="Industry-relevant curriculum designed in collaboration with leading tech companies."
        />

        <div className="mb-16">
          <HomeCategoryFilter
            categories={displayCategories}
            selected={selectedCategory}
            onSelect={setSelectedCategory}
            variant="grid"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {isListLoading ? (
            [...Array(4)].map((_, i) => (
              <div key={`skeleton-${i}`} className="h-[420px] rounded-3xl bg-white/5 border border-white/10 animate-pulse" />
            ))
          ) : (
            displayCourses.map((course) => (
              <div key={course.id}>
                <HomeCourseCard
                  id={course.id}
                  title={course.title}
                  slug={course.slug}
                  category={course.category}
                  rating={course.rating}
                  reviews={course.totalReviews ?? 0}
                  duration={course.duration}
                  students={course.students}
                  image={course.image}
                  assignments={course.assignments}
                  liveProjects={course.liveProjects}
                  price={course.price}
                />
              </div>
            ))
          )}
        </div>

        {!isListLoading && displayCourses.length === 0 && (
          <div className="text-center py-20">
            <p className="text-gray-500 text-lg">No courses found in this category.</p>
            <Button
              variant="ghost"
              className="text-xs font-semibold text-purple-400 bg-purple-500/10 border border-purple-500/20 rounded-full hover:bg-purple-500/20 px-5 py-1.5 h-auto mt-4"
              onClick={() => setSelectedCategory('all')}
            >
              View all courses
            </Button>
          </div>
        )}

        <div className="text-center mt-20">
          <Link href="/courses">
            <Button
              className="px-8 h-12 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 text-white hover:scale-105 hover:shadow-xl hover:shadow-purple-500/20 font-bold text-base transition-all group border border-white/10"
            >
              View All Courses
              <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </Button>
          </Link>
        </div>
      </div>
    </section>
  );
}
