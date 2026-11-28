"use client";

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { useHomeStore } from '@/store/homeStore';
import HomeCourseCard from '@/components/home/HomeCourseCard';
import PlacementModule from '@/components/home/PlacementModule';
import {
  Search, Filter, X, ChevronLeft, ChevronRight, BookOpen,
  Code2, Cloud, Brain, Database, Settings, Briefcase, PieChart, Cpu,
  BarChart2, CircleDot, FolderKanban, Wrench, Layout, Shield, Bitcoin,
  Monitor, Smartphone, Megaphone, Bot
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const iconMap: Record<string, React.ElementType> = {
  'fa fa-book': BookOpen,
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

const categoryIconMap: Record<string, React.ElementType> = {
  "agentic ai": Bot,
  "generative ai": Brain,
  "ai & machine learning": Cpu,
  "data science & business analytics": BarChart2,
  "cloud computing & devops": Cloud,
  "cyber security": Shield,
  "digital marketing": Megaphone,
  "bi & visualization": PieChart,
  "software development": Code2,
  "others": FolderKanban,
};

function SectionHeader({ badge, title, subtitle }: { badge: string; title: React.ReactNode; subtitle: React.ReactNode }) {
  return (
    <div className="text-center mb-0">
      <motion.span
        initial={{ opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="inline-block px-6 py-2 mb-6 text-sm font-semibold text-purple-400 bg-purple-500/10 border border-purple-500/30 rounded-full shadow-lg"
      >
        {badge}
      </motion.span>
      <motion.h2
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.1 }}
        className="text-4xl md:text-5xl font-bold text-white mb-6 tracking-tight font-inter"
      >
        Explore Our <span className="bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">Popular Programs</span>
      </motion.h2>
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ delay: 0.2 }}
        className="text-slate-400 max-w-2xl mx-auto text-lg leading-relaxed font-medium"
      >
        {subtitle}
      </motion.p>
    </div>
  );
}

export default function CoursesPage() {
  const {
    courses,
    allActiveCourses,
    categories,
    fetchCourses,
    fetchCategories,
    fetchAllActiveCourses,
    fetchCourseReviewStats,
    courseReviewStats,
    loading
  } = useHomeStore();

  const searchParams = useSearchParams();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const coursesSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = searchParams.get('search');
    if (query) {
      setSearchQuery(query);
    }
    const cat = searchParams.get('category');
    if (cat) {
      setSelectedCategory(cat);
    }
  }, [searchParams]);

  useEffect(() => {
    if (courses.length === 0) fetchCourses();
    if (categories.length === 0) fetchCategories();
    if (allActiveCourses.length === 0) fetchAllActiveCourses();
    fetchCourseReviewStats();
  }, [courses.length, categories.length, allActiveCourses.length, fetchCourses, fetchCategories, fetchAllActiveCourses, fetchCourseReviewStats]);

  // Real user-submitted ratings (from approved reviews) take priority over the
  // static rating admins assign while creating a course.
  const getRealRating = (course: { id: string; slug?: string; title?: string; rating: number; totalReviews?: number }) => {
    const stats = courseReviewStats[course.id] || (course.slug ? courseReviewStats[course.slug] : null) || (course.title ? courseReviewStats[course.title.toLowerCase().trim()] : null);
    if (stats && stats.totalReviews > 0) {
      return { rating: Number(stats.avgRating.toFixed(1)), totalReviews: stats.totalReviews };
    }
    return { rating: course.rating, totalReviews: stats ? stats.totalReviews : 0 };
  };

  useEffect(() => {
    if (page > 1) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [page]);

  const handleCategorySelect = (slug: string) => {
    setSelectedCategory(slug);
    setPage(1);

    if (coursesSectionRef.current) {
      const navbarHeight = 80;
      const y = coursesSectionRef.current.getBoundingClientRect().top + window.pageYOffset - navbarHeight;
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }
  };

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setPage(1);
  };

  // 1. Get base courses (prioritize allActiveCourses if loaded)
  const baseCourses = allActiveCourses.length > 0 ? allActiveCourses : courses;

  // 2. Filter by category slug if selectedCategory is not 'all'
  let categoryFiltered = baseCourses;
  if (selectedCategory !== 'all') {
    const selectedCategoryObj = categories.find(cat => cat.slug === selectedCategory);
    categoryFiltered = baseCourses.filter(c =>
      c.categorySlug === selectedCategory ||
      c.categoryId === selectedCategory ||
      c.category?.toLowerCase() === selectedCategory.toLowerCase() ||
      (selectedCategoryObj && c.category?.toLowerCase() === selectedCategoryObj.title?.toLowerCase()) ||
      (selectedCategory === 'software-development' && (
        c.categorySlug === 'software-development' ||
        c.categorySlug === 'programming-frameworks' ||
        c.category?.toLowerCase().includes('software') ||
        c.category?.toLowerCase().includes('programming') ||
        c.category?.toLowerCase().includes('development')
      )) ||
      (selectedCategory === 'devops' && (c.title.toLowerCase().includes('devops') || c.slug?.toLowerCase().includes('devops'))) ||
      (selectedCategory === 'free-courses' && (c.categorySlug === 'free-courses' || c.category?.toLowerCase().includes('free') || c.price === "0" || Number(c.price) === 0))
    );
  }

  // 3. Filter by search query (searches globally across all courses if query is active)
  const filteredCourses = searchQuery.trim()
    ? baseCourses.filter((c) => {
        const q = searchQuery.toLowerCase().trim();
        const noSpaceQ = q.replace(/[\s\-_]+/g, '');
        const title = (c.title || '').toLowerCase();
        const slug = (c.slug || '').toLowerCase().replace(/-/g, ' ');
        const noSpaceTitle = title.replace(/[\s\-_]+/g, '');
        const noSpaceSlug = slug.replace(/[\s\-_]+/g, '');
        const terms = q.split(/\s+/).filter(Boolean);

        return (
          title.includes(q) ||
          slug.includes(q) ||
          (noSpaceQ.length >= 3 && (noSpaceTitle.includes(noSpaceQ) || noSpaceSlug.includes(noSpaceQ))) ||
          terms.every(t => title.includes(t) || slug.includes(t) || noSpaceTitle.includes(t.replace(/[\s\-_]+/g, '')))
        );
      })
    : categoryFiltered;

  // 4. Calculate client-side pagination
  const limit = 9;
  const totalItems = filteredCourses.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / limit));
  const currentPage = Math.min(page, totalPages);

  const startIndex = (currentPage - 1) * limit;
  const displayCourses = filteredCourses.slice(startIndex, startIndex + limit);

  // Mapped sidebar categories list including "All Courses"
  const sidebarCategories = useMemo(() => {
    // const allCoursesCat = {
    //   id: "all",
    //   title: "All Courses",
    //   slug: "all",
    //   image: "fa fa-book",
    // };

    const allowedNames = [
      "Agentic AI",
      "Generative AI",
      "AI & Machine Learning",
      "Data Science & Business Analytics",
      "Cloud Computing & DevOps",
      "Cyber Security",
      "Digital Marketing",
      "BI & Visualization",
      "Software Development",
      "Others",
    ];

    const mappedAllowed = allowedNames
      .map(name => {
        const found = categories.find((c: any) => c.title?.toLowerCase() === name.toLowerCase());
        if (found) return found;
        const slug = name === "Software Development" ? "software-development" : name.toLowerCase().replace(/ & /g, '-').replace(/ /g, '-');
        return {
          id: slug,
          title: name,
          slug: slug,
          image: "fa fa-code",
        };
      })
      .filter((c): c is NonNullable<typeof c> => !!c);

    return [...mappedAllowed];
  }, [categories]);

  return (
    <div className="min-h-screen bg-[#030303] text-white w-full overflow-x-hidden">
      <section className="relative pt-32 pb-8 px-6 overflow-hidden border-b border-white/5">
        <div className="absolute top-[10%] left-[30%] -translate-x-1/2 w-[700px] h-[500px] bg-purple-700/25 rounded-full blur-[140px] animate-pulse mix-blend-screen" />
        <div className="absolute top-[15%] right-[30%] translate-x-1/2 w-[700px] h-[500px] bg-blue-700/20 rounded-full blur-[140px] animate-pulse mix-blend-screen" style={{ animationDelay: '1s' }} />

        <div className="absolute top-0 left-0 w-96 h-96 bg-purple-900/10 rounded-full blur-[80px]" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-900/10 rounded-full blur-[80px]" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-rose-900/10 rounded-full blur-[80px]" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-blue-900/10 rounded-full blur-[80px]" />

        <div className="container mx-auto max-w-7xl relative z-10">
          <SectionHeader
            badge="Course Catalog"
            title={<>Master <span className="bg-gradient-to-r from-pink-400 via-purple-400 to-rose-400 bg-clip-text text-transparent">In-Demand Skills</span></>}
            subtitle="Industry-relevant curriculum designed in collaboration with leading tech companies to accelerate your career."
          />
        </div>
      </section>

      <section ref={coursesSectionRef} className="pt-12 md:pt-16 pb-10 md:pb-12 px-4 sm:px-6 relative bg-white">
        <div className="container mx-auto max-w-7xl relative z-10 w-full min-w-0">

          {/* Mobile Categories Navigation (Horizontal Pills Scroll - visible below lg) */}
          {!searchQuery.trim() && (
            <div className="block lg:hidden w-full mb-6">
              <div className="flex gap-2.5 overflow-x-auto pb-3 scrollbar-hide no-scrollbar -mx-4 px-4 sm:-mx-6 sm:px-6 w-full">
                {sidebarCategories.map((cat) => {
                  const Icon = categoryIconMap[cat.title.toLowerCase()] || iconMap[cat.image] || BookOpen;
                  const isActive = selectedCategory === cat.slug;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => handleCategorySelect(cat.slug)}
                      className={`flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-bold whitespace-nowrap transition-all border shadow-sm cursor-pointer ${isActive
                        ? "bg-purple-600 border-purple-600 text-white"
                        : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {cat.title}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className={`grid gap-6 md:gap-8 items-start ${!searchQuery.trim() ? 'grid-cols-1 lg:grid-cols-4' : 'grid-cols-1'} w-full min-w-0`}>

            {/* Left Column: Categories Sidebar (Desktop only) */}
            {!searchQuery.trim() && (
              <div className="hidden lg:block lg:col-span-1 bg-white border border-slate-200/60 rounded-2xl shadow-sm overflow-hidden sticky top-24">
                <div className="p-4 bg-slate-50 border-b border-slate-100">
                  <span className="text-[10px] font-bold text-slate-400 tracking-[0.2em] uppercase">Browse Categories</span>
                </div>
                <div className="flex flex-col">
                  {sidebarCategories.map((cat) => {
                    const Icon = categoryIconMap[cat.title.toLowerCase()] || iconMap[cat.image] || BookOpen;
                    const isActive = selectedCategory === cat.slug;

                    return (
                      <button
                        key={cat.id}
                        onClick={() => handleCategorySelect(cat.slug)}
                        className={`flex items-center justify-between px-5 py-4 w-full text-left transition-all border-b last:border-0 border-slate-100 relative group cursor-pointer ${isActive
                          ? "bg-purple-50/50 text-purple-700 font-bold border-l-4 border-l-purple-600"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-50/50 border-l-4 border-l-transparent"
                          }`}
                      >
                        <span className="flex items-center gap-3 text-sm font-semibold tracking-tight">
                          <Icon className={`w-4 h-4 transition-colors ${isActive ? "text-purple-600" : "text-slate-400 group-hover:text-slate-600"}`} />
                          {cat.title}
                        </span>
                        <ChevronRight className={`w-4 h-4 transition-all ${isActive ? "text-purple-500 translate-x-0.5" : "text-slate-300 group-hover:text-slate-400 group-hover:translate-x-0.5"}`} />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Right Column: Main Course Catalog */}
            <div className={`${!searchQuery.trim() ? 'lg:col-span-3' : 'col-span-1'} space-y-8 w-full min-w-0`}>

              {searchQuery.trim() && (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-50 border border-slate-200/80 rounded-2xl px-5 py-3.5">
                  <p className="text-sm font-semibold text-slate-700">
                    Found <span className="font-bold text-purple-700">{totalItems}</span> {totalItems === 1 ? 'course' : 'courses'} matching &ldquo;<span className="text-slate-900 font-bold">{searchQuery}</span>&rdquo;
                  </p>
                  <button
                    onClick={() => setSearchQuery("")}
                    className="text-xs font-bold text-slate-500 hover:text-slate-800 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" /> Clear search
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8 w-full min-w-0">
                <AnimatePresence>
                  {(loading.courses || (loading.categoryCourses && allActiveCourses.length === 0)) ? (
                    [...Array(6)].map((_, i) => (
                      <div key={`skeleton-${i}`} className="h-[420px] rounded-3xl bg-white/5 border border-white/10 animate-pulse" />
                    ))
                  ) : (
                    displayCourses.map((course, index) => {
                      const { rating, totalReviews } = getRealRating(course);
                      return (
                        <div key={course.id} className="w-full min-w-0 max-w-full">
                          <HomeCourseCard
                            id={course.id}
                            title={course.title}
                            slug={course.slug}
                            category={course.category}
                            rating={rating}
                            reviews={totalReviews ?? course.totalReviews ?? 0}
                            duration={course.duration}
                            students={course.students}
                            image={course.image}
                            delay={index}
                            isTrending={index === 0 && currentPage === 1}
                            isNew={index === 2 && currentPage === 1}
                            lightMode={true}
                            assignments={course.assignments}
                            liveProjects={course.liveProjects}
                            price={course.price}
                          />
                        </div>
                      );
                    })
                  )}
                </AnimatePresence>
              </div>

              {/* Empty State */}
              {!(loading.courses || (loading.categoryCourses && allActiveCourses.length === 0)) && filteredCourses.length === 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-center py-32 bg-white rounded-3xl border border-dashed border-slate-200"
                >
                  <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center mx-auto mb-6">
                    <Search className="w-10 h-10 text-slate-300" />
                  </div>
                  <h3 className="text-2xl font-bold text-slate-900 mb-2">No matching courses</h3>
                  <p className="text-slate-500 text-lg mb-8">We couldn't find any courses matching your search criteria.</p>
                  <Button
                    className="rounded-xl px-8 h-12 bg-slate-900 text-white hover:bg-slate-800 font-bold cursor-pointer"
                    onClick={() => { setSelectedCategory('all'); setSearchQuery(""); }}
                  >
                    Clear all filters
                  </Button>
                </motion.div>
              )}

              {/* Pagination */}
              {!(loading.courses || (loading.categoryCourses && allActiveCourses.length === 0)) && totalPages > 1 && (
                <div className="flex items-center justify-center gap-1.5 sm:gap-3 mt-10 sm:mt-20 w-full max-w-full px-2">
                  <Button
                    variant="outline"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="h-8 w-8 sm:h-12 sm:w-auto sm:px-5 p-0 rounded-lg sm:rounded-xl border-slate-200 bg-white text-slate-900 hover:bg-slate-50 disabled:opacity-30 shadow-xs cursor-pointer flex-shrink-0 flex items-center justify-center"
                  >
                    <ChevronLeft className="w-4 h-4 sm:mr-1.5" />
                    <span className="hidden sm:inline text-sm font-semibold">Previous</span>
                  </Button>

                  <div className="flex items-center gap-1 sm:gap-2 flex-nowrap">
                    {(() => {
                      let pagesToDisplay: number[] = [];
                      if (totalPages <= 5) {
                        pagesToDisplay = Array.from({ length: totalPages }, (_, i) => i + 1);
                      } else if (currentPage <= 3) {
                        pagesToDisplay = [1, 2, 3, 4, 5];
                      } else if (currentPage >= totalPages - 2) {
                        pagesToDisplay = [totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
                      } else {
                        pagesToDisplay = [currentPage - 2, currentPage - 1, currentPage, currentPage + 1, currentPage + 2];
                      }

                      return pagesToDisplay.map((p) => (
                        <button
                          key={p}
                          onClick={() => setPage(p)}
                          className={`w-8 h-8 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl text-xs sm:text-sm font-bold transition-all flex-shrink-0 cursor-pointer ${p === currentPage
                            ? "bg-purple-600 text-white shadow-md shadow-purple-500/20"
                            : "text-slate-500 hover:bg-white hover:text-slate-900 border border-transparent hover:border-slate-200"
                            }`}
                        >
                          {p}
                        </button>
                      ));
                    })()}
                  </div>

                  <Button
                    variant="outline"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="h-8 w-8 sm:h-12 sm:w-auto sm:px-5 p-0 rounded-lg sm:rounded-xl border-slate-200 bg-white text-slate-900 hover:bg-slate-50 disabled:opacity-30 shadow-xs cursor-pointer flex-shrink-0 flex items-center justify-center"
                  >
                    <span className="hidden sm:inline text-sm font-semibold">Next</span>
                    <ChevronRight className="w-4 h-4 sm:ml-1.5" />
                  </Button>
                </div>
              )}

            </div>

          </div>

        </div>
      </section>
      <PlacementModule theme="light" />
    </div>
  );
}