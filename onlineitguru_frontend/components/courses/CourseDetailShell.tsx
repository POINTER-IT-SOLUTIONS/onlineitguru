"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Star, Users, Clock, BookOpen, ChevronRight, Award,
  FileText, Layers, Monitor, ArrowLeft, ArrowRight,
  Cloud, BarChart2, Database, Brain, Code2, PieChart,
  CircleDot, FolderKanban, Wrench, Layout, Shield,
  Bitcoin, Smartphone, Megaphone, Bot, Cpu
} from "lucide-react";

import { useHomeStore } from "@/store/homeStore";
import { useAuthStore } from "@/store/auth-store";
import CourseBanner from "@/components/courses/CourseBanner";
import CourseContentPanel from "@/components/courses/CourseContentPanel";
import PlacementModule from "@/components/home/PlacementModule";
import FaqSection from "@/components/courses/sections/FaqSection";
import LeadCaptureModal from "@/components/modals/LeadCaptureModal";
import HomeCourseCard from "@/components/home/HomeCourseCard";
import { trackEvent } from "@/lib/tracking";

const iconMap: Record<string, React.ElementType> = {
  'fa fa-soundcloud': Cloud,
  'fa fa-pie-chart': PieChart,
  'fa fa-user': Cpu,
  'fa fa-bar-chart-o': BarChart2,
  'fa fa-codepen': Code2,
  'fa fa-lightbulb-o': Brain,
  'fa fa-opera': CircleDot,
  'fa fa-file-text': FolderKanban,
  'fa fa-wrench': Wrench,
  'fa fa-code': Layout,
  'fa fa-database': Database,
  'fa fa-shield': Shield,
  'fa fa-bitcoin': Bitcoin,
  'fa fa-windows': Monitor,
  'fa fa-mobile-phone': Smartphone,
  'fa fa-bullhorn': Megaphone,
  'fa fa-magic': Bot,
};

interface CourseDetailShellProps {
  slug: string;
  initialCategories: any[];
  initialCourse?: any;
}

const KNOWN_CATEGORY_SLUGS = [
  "agentic-ai",
  "generative-ai",
  "ai-machine-learning",
  "ai-ml",
  "data-science-business-analytics",
  "data-science",
  "cloud-computing-devops",
  "cloud-computing",
  "devops",
  "cyber-security",
  "digital-marketing",
  "bi-visualization",
  "software-development",
  "free-courses"
];

export default function CourseDetailShell({ slug, initialCategories, initialCourse }: CourseDetailShellProps) {
  const fetchCategories = useHomeStore((s) => s.fetchCategories);
  const categories = useHomeStore((s) => s.categories);
  const loadingCategories = useHomeStore((s) => s.loading.categories);

  useEffect(() => {
    if (categories.length === 0 && initialCategories && initialCategories.length > 0) {
      useHomeStore.setState({ categories: initialCategories });
    } else if (categories.length === 0) {
      fetchCategories();
    }
  }, [initialCategories, categories]);

  const activeCategories = categories.length > 0 ? categories : initialCategories;
  const isCategory = KNOWN_CATEGORY_SLUGS.includes(slug.toLowerCase()) || activeCategories.some((c) => c.slug === slug);

  if (loadingCategories && activeCategories.length === 0) {
    return (
      <div className="min-h-screen pt-24 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (isCategory) {
    return <CategoryView key={`cat-${slug}`} slug={slug} initialCategories={activeCategories} />;
  }

  return <CourseDetailView key={`course-${slug}`} slug={slug} initialCourse={initialCourse} />;
}

const CATEGORY_DESCRIPTIONS: Record<string, string> = {
  "agentic-ai": "Master autonomous AI agents, multi-agent frameworks (CrewAI, LangChain, AutoGen), and intelligent decision-making systems with hands-on projects and expert-led live training.",
  "generative-ai": "Explore Large Language Models, ChatGPT, Claude, Prompt Engineering, Midjourney, and GenAI workflows to build next-generation artificial intelligence applications.",
  "ai-machine-learning": "Gain deep expertise in Machine Learning, Deep Learning, Neural Networks, PyTorch, TensorFlow, and Natural Language Processing (NLP) from industry professionals.",
  "data-science-business-analytics": "Transform data into actionable business insights with Python, R, Statistical Analysis, Predictive Modeling, Machine Learning, and Data Visualization tools.",
  "cloud-computing-devops": "Master Cloud Infrastructure (AWS, Azure, GCP), Kubernetes, Docker, CI/CD Pipelines, Terraform, and DevOps automation for scalable enterprise applications.",
  "cyber-security": "Protect digital assets with ethical hacking, penetration testing, network security, threat intelligence, cloud security, and cybersecurity compliance strategies.",
  "digital-marketing": "Accelerate brand growth with advanced SEO, SEM, Social Media Marketing, Performance Ads, Content Strategy, and AI-driven Digital Marketing techniques.",
  "bi-visualization": "Master Power BI, Tableau, Looker, and data storytelling to build interactive dashboards and drive data-driven decision making across enterprises.",
  "software-development": "Build robust full-stack web applications, REST APIs, and modern software solutions using Python, Java, Full-Stack JavaScript, C#, React, and Cloud native tools.",
  "free-courses": "Access a curated library of free certificate courses featuring in-demand skills and the latest tools in technology, AI, data science, and business.",
};

function CategoryView({ slug, initialCategories }: { slug: string; initialCategories: any[] }) {
  const fetchCoursesByCategory = useHomeStore((s) => s.fetchCoursesByCategory);
  const fetchCategoryBySlug = useHomeStore((s) => s.fetchCategoryBySlug);
  const fetchCategories = useHomeStore((s) => s.fetchCategories);
  const categories = useHomeStore((s) => s.categories);
  const currentCategoryFromStore = useHomeStore((s) => s.currentCategory);
  const categoryCoursesPage = useHomeStore((s) => s.categoryCoursesPage);
  const loading = useHomeStore((s) => s.loading.categoryCourses);
  const [page, setPage] = useState(1);
  const [isFreeTrialOpen, setIsFreeTrialOpen] = useState(false);
  const [isBusinessOpen, setIsBusinessOpen] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    setIsReady(false);
    fetchCategories(true);
    fetchCategoryBySlug(slug);
    fetchCoursesByCategory(slug, page).then(() => {
      setIsReady(true);
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [slug, page, fetchCategoryBySlug, fetchCoursesByCategory, fetchCategories]);

  const activeCategory = (currentCategoryFromStore && currentCategoryFromStore.slug === slug)
    ? currentCategoryFromStore
    : (categories.find((c) => c.slug === slug) ?? initialCategories.find((c) => c.slug === slug));

  const courses = isReady ? (categoryCoursesPage?.items ?? []) : [];
  const pagination = isReady ? categoryCoursesPage?.pagination : undefined;

  const categoryTitle = activeCategory?.title ?? slug.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  const isFreeCategory = slug === "free-courses" || categoryTitle.toLowerCase().includes("free");
  const categoryHeading = activeCategory?.subtitle?.trim() || (isFreeCategory
    ? `Achieve Your Career Goals With Free Courses`
    : (categoryTitle.toLowerCase().includes("courses")
      ? `Achieve Your Career Goals With ${categoryTitle}`
      : `Achieve Your Career Goals With ${categoryTitle} Courses`));

  const categoryDescription = (() => {
    const rawDesc = activeCategory?.description?.trim();
    if (rawDesc) {
      return rawDesc;
    }
    if (CATEGORY_DESCRIPTIONS[slug]) {
      return CATEGORY_DESCRIPTIONS[slug];
    }
    return `Elevate your career with industry-recognized training in ${categoryTitle}, featuring hands-on live projects, real-world case studies, and expert instruction.`;
  })();

  return (
    <main className="min-h-screen pt-34 sm:pt-38 md:pt-42 pb-0 bg-gray-50">
      <div className="container mx-auto max-w-7xl px-6 pb-16 md:pb-24">
        <div className="mb-8 overflow-hidden rounded-3xl border border-slate-200/60 bg-white shadow-sm md:flex md:h-[390px]">

          {/* Left side */}
          <div className="flex flex-col justify-center p-8 md:h-[390px] md:w-1/2 md:p-12 lg:p-14">

            {/* Breadcrumbs */}
            <div className="mb-6 flex items-center gap-2 text-sm text-slate-500">
              <Link
                href="/"
                className="cursor-pointer transition-colors hover:text-slate-800"
              >
                Home
              </Link>

              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />

              <Link
                href="/courses"
                className="cursor-pointer transition-colors hover:text-slate-800"
              >
                Courses
              </Link>

              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />

              <span className="font-semibold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-blue-600">
                {categoryTitle}
              </span>
            </div>

            {/* Brand title */}
            <div className="mb-4 flex items-center gap-1 font-inter text-base">
              <span className="font-bold tracking-tight text-slate-900">
                OnlineITGuru
              </span>

              <span className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-blue-600">
                SkillUp
              </span>

              <span className="font-bold tracking-tight text-slate-900">
                Program
              </span>
            </div>

            {/* Heading */}
            <h1 className="mb-4 font-inter text-2xl font-bold leading-tight text-slate-950">
              {categoryHeading}
            </h1>

            {/* Description */}
            <p className="mb-8 line-clamp-4 max-w-xl text-sm leading-relaxed text-slate-600">
              {categoryDescription}
            </p>

            {/* Buttons */}
            <div className="flex flex-wrap gap-4">
              <button
                onClick={() => setIsFreeTrialOpen(true)}
                className="cursor-pointer rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-purple-200/40 transition-all hover:from-purple-700 hover:to-blue-700"
              >
                Talk to Advisor
              </button>

              <button
                onClick={() => setIsBusinessOpen(true)}
                className="cursor-pointer rounded-xl border border-slate-200 bg-transparent px-5 py-2.5 text-xs font-semibold text-slate-700 transition-all hover:border-purple-600 hover:text-purple-600"
              >
                For Business
              </button>
            </div>
          </div>

          {/* Right side image */}
          <div className="h-[260px] sm:h-[300px] overflow-hidden md:h-[390px] md:w-1/2">
            <img
              src={
                activeCategory?.image && activeCategory.image.startsWith("http")
                  ? activeCategory.image
                  : "/start-learning-free.png"
              }
              alt={activeCategory?.title || "Talk to Advisor"}
              className="h-full w-full object-cover object-center"
            />
          </div>
        </div>
        {!isReady || loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-72 bg-white rounded-2xl animate-pulse border border-gray-100" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {courses.map((course, index) => (
              <HomeCourseCard
                key={course.id}
                id={course.id}
                title={course.title}
                slug={course.slug}
                category={course.category}
                rating={course.rating}
                reviews={course.totalReviews ?? 0}
                duration={course.duration || "6 weeks"}
                students={course.students || 2500}
                image={course.image}
                delay={index}
                isTrending={index === 0 && page === 1}
                isNew={index === 2 && page === 1}
                lightMode={true}
                assignments={course.assignments || 0}
                liveProjects={course.liveProjects || 0}
                price={course.price}
              />
            ))}
          </div>
        )}

        {isReady && !loading && courses.length === 0 && (
          <div className="text-center py-20">
            <p className="text-gray-400 text-lg mb-4">No courses found in this category.</p>
            <Link href="/courses" className="text-purple-600 font-semibold hover:underline cursor-pointer">Browse all courses</Link>
          </div>
        )}

        {!loading && pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-center gap-3 mt-12">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:border-purple-300 hover:text-purple-600 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Previous
            </button>
            <div className="flex items-center gap-1">
              {[...Array(pagination.totalPages)].map((_, i) => {
                const p = i + 1;
                if (p === 1 || p === pagination.totalPages || Math.abs(p - page) <= 1) {
                  return (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`w-9 h-9 rounded-xl text-sm font-semibold transition cursor-pointer ${p === page ? "bg-purple-600 text-white" : "text-gray-600 hover:bg-purple-50 hover:text-purple-600"}`}
                    >
                      {p}
                    </button>
                  );
                }
                if (Math.abs(p - page) === 2) return <span key={p} className="px-1 text-gray-400">…</span>;
                return null;
              })}
            </div>
            <button
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              disabled={page === pagination.totalPages}
              className="flex items-center gap-2 px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:border-purple-300 hover:text-purple-600 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
            >
              Next <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Talk to Advisor (Enquiry Modal) */}
      <LeadCaptureModal
        isOpen={isFreeTrialOpen}
        onOpenChange={setIsFreeTrialOpen}
        title="Talk to Advisor"
        subtitle="Fill the form and our team will reach out to you"
        buttonText="Talk to Advisor"
        source="talk_to_advisor_modal"
        defaultCourseName={categoryTitle}
      />

      {/* For Business (Corporate Training Modal) */}
      <LeadCaptureModal
        isOpen={isBusinessOpen}
        onOpenChange={setIsBusinessOpen}
        title="Corporate Training"
        subtitle="Fill the form and our corporate team will reach out to you"
        buttonText="Request Corporate Quote"
        isCorporate={true}
        source="corporate_training_modal"
        defaultCourseName={categoryTitle}
      />
      <PlacementModule theme="light" />
    </main>
  );
}

function CourseDetailView({ slug, initialCourse }: { slug: string; initialCourse?: any }) {
  const fetchCourseBySlug = useHomeStore((s) => s.fetchCourseBySlug);
  const fetchCourses = useHomeStore((s) => s.fetchCourses);
  const fetchCourseSections = useHomeStore((s) => s.fetchCourseSections);
  const fetchEnrollments = useHomeStore((s) => s.fetchEnrollments);
  const fetchCourseReviewStats = useHomeStore((s) => s.fetchCourseReviewStats);
  const storeCourse = useHomeStore((s) => s.courseDetail);
  const sections = useHomeStore((s) => s.courseSections);
  const loading = useHomeStore((s) => s.loading.courseDetail);
  const globalOffer = useHomeStore((s) => s.globalOffer);
  const { user } = useAuthStore();
  const [hasInitiatedFetch, setHasInitiatedFetch] = useState(false);

  useEffect(() => {
    if (initialCourse && !storeCourse) {
      useHomeStore.setState({ courseDetail: initialCourse });
    }
    fetchCourses();
    fetchCourseBySlug(slug);
    fetchCourseReviewStats();
    setHasInitiatedFetch(true);
  }, [slug, fetchCourses, fetchCourseBySlug, fetchCourseReviewStats]);

  const cleanSlug = (s: string) => (s || '').replace(/\.html$/i, '');
  const course = (storeCourse && cleanSlug(storeCourse.slug) === cleanSlug(slug)) ? storeCourse : initialCourse;

  useEffect(() => {
    if (course?.id) {
      fetchCourseSections(course.id);
      trackEvent('course_view', 0, { courseTitle: course.title, courseId: course.id, slug: course.slug });
    }
  }, [course?.id]);

  useEffect(() => {
    if (user) {
      fetchEnrollments();
    }
  }, [user, fetchEnrollments]);

  const isTransitioning = course && cleanSlug(course.slug) !== cleanSlug(slug);

  if ((loading || isTransitioning || !hasInitiatedFetch) && !course) {
    return (
      <div className="min-h-screen pt-36 bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-gray-500 font-medium">Loading Course Details...</p>
        </div>
      </div>
    );
  }

  if (!course || course.status === 'draft') return (
    <div className="min-h-[70vh] pt-32 pb-20 px-4 bg-slate-50 flex items-center justify-center">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-gray-100 p-8 text-center">
        <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-5 text-purple-600">
          <BookOpen className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Course Not Available</h2>
        <p className="text-gray-600 text-sm mb-6 leading-relaxed">
          This course might have been renamed or is temporarily unavailable. Browse our complete course catalog to find the right training program.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/courses"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-semibold text-sm transition-all shadow-md shadow-purple-600/20"
          >
            <span>Explore All Courses</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 font-medium text-sm transition-all"
          >
            Home
          </Link>
        </div>
      </div>
    </div>
  );

  // Compute offer/discounted live price
  const livePriceVal = Number(String(course.livePrice || (course as any).liveOnlinePrice || 0).replace(/[^0-9.]/g, ""));
  const activeOffer = (() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    if (course.offers && course.offers.length > 0) {
      const courseOffer = course.offers.find((offer: any) => {
        const start = new Date(offer.fromDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(offer.toDate);
        end.setHours(23, 59, 59, 999);
        return now >= start && now <= end;
      });
      if (courseOffer) {
        return {
          discountPercentage: Number(courseOffer.price),
          liveDiscountPercentage: courseOffer.livePrice !== null && courseOffer.livePrice !== undefined ? Number(courseOffer.livePrice) : null,
        };
      }
    }
    if (globalOffer) {
      const start = new Date(globalOffer.fromDate);
      start.setHours(0, 0, 0, 0);
      const end = new Date(globalOffer.toDate);
      end.setHours(23, 59, 59, 999);
      if (now >= start && now <= end) {
        return {
          discountPercentage: Number(globalOffer.price || globalOffer.discountPercentage || 0),
          liveDiscountPercentage: globalOffer.livePrice !== null && globalOffer.livePrice !== undefined ? Number(globalOffer.livePrice) : null,
        };
      }
    }
    return null;
  })();

  const liveDiscount = (activeOffer?.liveDiscountPercentage !== null && activeOffer?.liveDiscountPercentage !== undefined)
    ? activeOffer.liveDiscountPercentage
    : (activeOffer?.discountPercentage || 0);

  const discountedLivePrice = activeOffer
    ? Math.round(livePriceVal * (1 - liveDiscount / 100))
    : livePriceVal;

  const activeSections = course && sections.length > 0 && sections[0].courseId === course.id
    ? sections
    : (course?.sections || []);

  return (
    <div className="min-h-screen bg-slate-50">
      <CourseBanner course={course} />
      <CourseContentPanel course={course} sections={activeSections} />
      <div className="mx-auto max-w-7xl px-6 lg:px-8 pt-10 pb-6 border-t border-slate-100">
        <FaqSection course={course} sections={activeSections} />
      </div>
      <div className="mt-8 md:mt-16">
      <PlacementModule
        theme="light"
        courseId={course.id}
        courseName={course.title}
        livePrice={discountedLivePrice}
      />
      </div>
    </div>
  );
}
