"use client";

import React, { useEffect, useState, useMemo } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Cloud, BarChart2, GitMerge, Database, Brain, Code2,
    PieChart, CircleDot, FolderKanban, Wrench, Layout,
    HardDrive, Shield, Bitcoin, Monitor, Cpu, Smartphone,
    Megaphone, Bot, ChevronRight, BookOpen, Clock, Star, ArrowRight, Laptop, MonitorCloud
} from 'lucide-react';
import { useHomeStore, Course } from '@/store/homeStore';
import { Button } from "@/components/ui/button";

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

const DEFAULT_ICON = BookOpen;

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

function getCourseCategory(course: Course): string {
    const title = course.title.toLowerCase();
    const dbCategory = (course.category || "").toLowerCase();
    const combined = `${title} ${dbCategory}`;

    // 1. Direct Category Name Match (Prioritized!)
    for (const cat of CATEGORIES) {
        if (cat.name.toLowerCase() === dbCategory) {
            return cat.name;
        }
    }

    // 2. Keyword Match with Word Boundaries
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

interface Props {
    onClose: () => void;
}

export default function CourseMegaMenu({ onClose }: Props) {
    const categories = useHomeStore((state) => state.categories);
    const allActiveCourses = useHomeStore((state) => state.allActiveCourses);
    const fetchAllActiveCourses = useHomeStore((state) => state.fetchAllActiveCourses);
    const loadingCategories = useHomeStore((state) => state.loading.categories);
    const loadingCourses = useHomeStore((state) => state.loading.categoryCourses);
    const [activeIndex, setActiveIndex] = useState(0);

    const CATEGORY_CONFIG = [
        { label: "Agentic AI", slug: "agentic-ai", icon: Bot },
        { label: "Generative AI", slug: "generative-ai", icon: Brain },
        { label: "AI & Machine Learning", slug: "ai-machine-learning", icon: Cpu },
        { label: "Data Science & Business Analytics", slug: "data-science-business-analytics", icon: BarChart2 },
        { label: "Cloud Computing & DevOps", slug: "cloud-computing-devops", icon: Cloud },
        { label: "Cyber Security", slug: "cyber-security", icon: Shield },
        { label: "Digital Marketing", slug: "digital-marketing", icon: Megaphone },
        { label: "BI & Visualization", slug: "bi-visualization", icon: PieChart },
        { label: "Software Development", slug: "software-development", icon: Code2 },
    ];

    const displayCategories = CATEGORY_CONFIG.map(config => {
        const found = categories?.find(c => 
            c.slug === config.slug || 
            c.title.toLowerCase() === config.label.toLowerCase()
        );
        return {
            id: found?.id || config.slug,
            title: config.label,
            slug: found?.slug || config.slug,
            icon: config.icon,
        };
    });

    const activeCategory = displayCategories?.[activeIndex];

    useEffect(() => {
        if (allActiveCourses.length === 0) {
            fetchAllActiveCourses();
        }
    }, [allActiveCourses, fetchAllActiveCourses]);

    // Client-side filtering of courses for the active category
    const categoryCourses = useMemo(() => {
        if (!activeCategory?.title) return [];
        return allActiveCourses
            .filter((c) => getCourseCategory(c) === activeCategory.title)
            .slice(0, 5);
    }, [allActiveCourses, activeCategory]);

    const isCoursesLoading = loadingCourses && allActiveCourses.length === 0;

    return (
        <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[1000px] max-w-[96vw] bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-50"
        >
            <div className="flex">
                {/* ── Col 1: Category tabs ── */}
                <div className="w-72 flex-shrink-0 bg-slate-50 border-r border-slate-100 py-5 overflow-y-auto max-h-[500px]">
                    <p className="text-[12px] font-bold tracking-widest text-slate-400 px-5 mb-3">
                        Categories
                    </p>

                    {loadingCategories && (
                        <div className="space-y-2 px-5">
                            {[...Array(6)].map((_, i) => (
                                <div key={i} className="h-10 rounded-lg bg-slate-200 animate-pulse" />
                            ))}
                        </div>
                    )}

                    {!loadingCategories && displayCategories.map((cat, i) => {
                        const Icon = cat.icon ?? DEFAULT_ICON;
                        const active = activeIndex === i;
                        const isBottomGroup = cat.title.toLowerCase() === "bi & visualization";
                        const isSmallText = ["bi & visualization", "software development", "others"].includes(cat.title.toLowerCase());

                        return (
                            <React.Fragment key={cat.title}>
                                {isBottomGroup && <div className="my-2 border-t border-slate-200/60 mx-4" />}
                                <button
                                    onMouseEnter={() => setActiveIndex(i)}
                                    onClick={() => setActiveIndex(i)}
                                    className={`w-full flex items-center gap-3 px-5 ${isSmallText ? "py-2 text-xs" : "py-3 text-sm"} font-semibold transition-all group cursor-pointer ${
                                        active ? "bg-white text-indigo-700 border-r-2 border-indigo-600 shadow-sm" : "text-slate-600 hover:text-indigo-600 hover:bg-white/60"
                                    }`}
                                >
                                    <Icon className={`${isSmallText ? "h-3.5 w-3.5" : "h-4 w-4"} flex-shrink-0 ${active ? "text-indigo-600" : "text-slate-400 group-hover:text-indigo-500"}`} />
                                    <span className="whitespace-nowrap">{cat.title}</span>
                                    <ChevronRight className={`ml-auto h-3.5 w-3.5 ${active ? "text-indigo-400" : "text-slate-300"}`} />
                                </button>
                            </React.Fragment>
                        );
                    })}

                    {!loadingCategories && (
                        <Link
                            href="/courses"
                            onClick={onClose}
                            className="w-full flex items-center gap-3 px-5 py-2 text-xs font-semibold transition-all group text-slate-600 hover:text-indigo-600 hover:bg-white/60 cursor-pointer"
                        >
                            <FolderKanban className="h-3.5 w-3.5 flex-shrink-0 text-slate-400 group-hover:text-indigo-500" />
                            <span className="whitespace-nowrap">Others</span>
                            <ChevronRight className="ml-auto h-3.5 w-3.5 text-slate-300" />
                        </Link>
                    )}
                </div>

                {/* ── Col 2: Courses for active category ── */}
                <div className="flex-1 py-5 px-6">
                    <p className="text-[12px] font-bold tracking-widest text-slate-400 mb-3">
                        {activeCategory?.title || "Loading..."}
                    </p>
                    <AnimatePresence mode="wait">
                        <motion.div
                            key={activeIndex}
                            initial={{ opacity: 0, x: 10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -10 }}
                            transition={{ duration: 0.15 }}
                            className="space-y-1"
                        >
                            {isCoursesLoading ? (
                                <div className="space-y-3">
                                    {[...Array(3)].map((_, i) => (
                                        <div key={i} className="h-16 rounded-xl bg-slate-100 animate-pulse" />
                                    ))}
                                </div>
                            ) : categoryCourses.length > 0 ? (
                                categoryCourses.map((course) => (
                                    <Link
                                        key={course.id}
                                        href={`/${course.slug}`}
                                        onClick={onClose}
                                        className="flex items-center justify-between p-3 rounded-xl hover:bg-indigo-50 group transition-all cursor-pointer"
                                    >
                                        <div>
                                            <p className="text-sm font-semibold text-slate-800 group-hover:text-indigo-700 transition-colors">
                                                {course.title}
                                            </p>
                                            <div className="flex items-center gap-3 mt-1 flex-wrap">
                                                {/* <span className="flex items-center gap-1 text-xs text-slate-400">
                                                    <Clock className="h-3 w-3 text-indigo-500" />{course.duration}
                                                </span>
                                               
                                                <span className="flex items-center gap-1 text-xs text-slate-400">
                                                    <Laptop className="h-3 w-3 text-indigo-500" />{course.assignments ?? 0} Hands-on Labs
                                                </span>
                                                <span className="flex items-center gap-1 text-xs text-slate-400">
                                                    <MonitorCloud  className="h-3 w-3 text-indigo-500" />{course.liveProjects ?? 0} Hands-on Projects
                                                </span>
                                                 <span className="flex items-center gap-1 text-xs text-amber-500 font-semibold">
                                                    <Star className="h-3 w-3 fill-current" />{course.rating}
                                                </span> */}
                                            </div>
                                        </div>
                                        <ArrowRight className="h-4 w-4 text-slate-300 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all flex-shrink-0" />
                                    </Link>
                                ))
                            ) : (
                                <div className="py-10 text-center">
                                    <p className="text-sm text-slate-400">No featured courses in this category yet.</p>
                                    <Link href={activeCategory?.slug ? `/courses?category=${activeCategory.slug}` : "/courses"} onClick={onClose} className="text-xs text-indigo-500 hover:underline mt-2 inline-block">
                                        Browse all courses
                                    </Link>
                                </div>
                            )}
                        </motion.div>
                    </AnimatePresence>

                    <div className="flex justify-end">
                        <Link
                            href={activeCategory?.slug ? `/courses?category=${activeCategory.slug}` : `/courses`}
                            onClick={onClose}
                            className="mt-4 flex items-center gap-2 text-sm font-bold text-indigo-600 hover:text-indigo-800 transition-colors group cursor-pointer"
                        >
                            Browse All Courses
                            <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                        </Link>
                    </div>
                </div>

                {/* ── Col 3: Featured promo card ── */}
                <div className="w-64 flex-shrink-0 border-l border-slate-100 p-5 bg-gradient-to-b from-indigo-50 to-white flex flex-col">
                    <p className="text-[12px] font-bold tracking-widest text-indigo-400 mb-3">Why OnlineITGuru?</p>
                    <div className="flex-1 space-y-4">
                        <div className="rounded-xl bg-white shadow-sm border border-indigo-100 p-4">
                            <p className="font-bold text-slate-900 text-sm leading-snug mb-1">
                                Transform your career with industry-expert training
                            </p>
                            <p className="text-xs text-slate-500 leading-5">
                                Live sessions, hands-on projects, LMS access and 100% placement support.
                            </p>
                        </div>
                        {/* Stats */}
                        <div className="grid grid-cols-2 gap-3">
                            {[
                                { val: "75K+", label: "Learners" },
                                { val: "200+", label: "Courses" },
                                { val: "98%", label: "Placement" },
                                { val: "4.8★", label: "Rating" },
                            ].map(({ val, label }) => (
                                <div key={label} className="bg-white rounded-lg border border-slate-100 p-2.5 text-center shadow-sm">
                                    <p className="text-base font-extrabold text-indigo-700">{val}</p>
                                    <p className="text-[10px] text-slate-500 font-medium">{label}</p>
                                </div>
                            ))}
                        </div>
                        <Link href="/contact" onClick={onClose} className="mt-auto cursor-pointer w-full">
                            <Button variant="outline" className="w-full mt-4 bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-bold gap-2 text-sm shadow-sm cursor-pointer">
                                Get Started
                                <ArrowRight className="h-4 w-4" />
                            </Button>
                        </Link>
                        <Link href="/free-courses" onClick={onClose} className="cursor-pointer w-full">
                            <Button className="w-full mt-2 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold gap-2 text-sm shadow-md shadow-purple-500/25 border-0 cursor-pointer">
                                Free Courses
                                <ArrowRight className="h-4 w-4" />
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        </motion.div>
    );
}