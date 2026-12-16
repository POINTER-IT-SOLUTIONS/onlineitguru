"use client";

import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
    GraduationCap, Menu, X, ChevronDown, ChevronRight,
    LogOut, User, Code2, BarChart2, Palette, Megaphone,
    Briefcase, Database, Cloud, Shield, Cpu, ArrowRight,
    Star, Clock, PieChart, Brain, CircleDot, FolderKanban,
    TestTube, Layout, Bitcoin, Monitor, Smartphone, Bot,
    BookOpen, PlayCircle, HelpCircle, FileText, Lock, Search
} from "lucide-react";
import { useAuthStore } from "@/store/auth-store";
import { useRouter, usePathname } from "next/navigation";
import CourseMegaMenu from "../CourseMegaMenu";
import { useHomeStore } from "@/store/homeStore";
import Logo from "@/components/ui/Logo";
import Image from "next/image";
import { DropdownMenuSeparator } from "../ui/dropdown-menu";


const iconMap: Record<string, React.ElementType> = {
    'fa fa-soundcloud': Cloud,
    'fa fa-pie-chart': PieChart,
    'fa fa-user': Cpu,
    'fa fa-bar-chart-o': BarChart2,
    'fa fa-codepen': Code2,
    'fa fa-lightbulb-o': Brain,
    'fa fa-opera': CircleDot,
    'fa fa-file-text': FolderKanban,
    'fa fa-wrench': TestTube,
    'fa fa-code': Layout,
    'fa fa-database': Database,
    'fa fa-shield': Shield,
    'fa fa-bitcoin': Bitcoin,
    'fa fa-windows': Monitor,
    'fa fa-mobile-phone': Smartphone,
    'fa fa-bullhorn': Megaphone,
    'fa fa-magic': Bot,
};

const RESOURCE_ITEMS = [
    { label: "Blog", href: "/blog", icon: FileText, desc: "Latest news & articles" },
    { label: "Tutorials", href: "/tutorials", icon: Code2, desc: "Step-by-step guides" },
    { label: "Video Tutorials", href: "https://www.youtube.com/@Online_ITGuru", icon: PlayCircle, desc: "Learn with videos", external: true },
    { label: "Interview Q & A", href: "/interview-questions", icon: HelpCircle, desc: "Prepare for your job" },
];

const MOBILE_CATEGORIES = [
    { title: "Agentic AI", slug: "agentic-ai", icon: Bot },
    { title: "Generative AI", slug: "generative-ai", icon: Brain },
    { title: "AI & Machine Learning", slug: "ai-machine-learning", icon: Cpu },
    { title: "Data Science & Business Analytics", slug: "data-science-business-analytics", icon: BarChart2 },
    { title: "Cloud Computing & DevOps", slug: "cloud-computing-devops", icon: Cloud },
    { title: "Cyber Security", slug: "cyber-security", icon: Shield },
    { title: "Digital Marketing", slug: "digital-marketing", icon: Megaphone },
    { title: "BI & Visualization", slug: "bi-visualization", icon: PieChart },
    { title: "Software Development", slug: "software-development", icon: Code2 },
    
    { title: "Others", slug: "courses", icon: FolderKanban },
    { title: "Free Courses", slug: "free-courses", icon: BookOpen },
];

const QUICK_SEARCH_CATEGORIES = [
    { title: "Agentic AI", slug: "agentic-ai" },
    { title: "Generative AI", slug: "generative-ai" },
    { title: "AI & Machine Learning", slug: "artificial-intelligence" },
    { title: "Cloud Computing & DevOps", slug: "cloud-computing" },
   
    { title: "Data Science & Business Analytics", slug: "data-science" },
     { title: "Cyber Security", slug: "cyber-security" },
];

const POPULAR_SEARCHES = [
    "Python",
    "AWS",
    "DevOps",
    "Azure",
    "Google Cloud",
    "ServiceNow",

    "Business Analyst",
    "Salesforce",
    "Azure DevOps",
    "Cyber Security",
    "UI UX Design",
    "Data Analyst",
     "Power BI",
];

const getSearchScore = (courseTitle: string, query: string, courseSlug?: string): number => {
    const cleanTitle = courseTitle.toLowerCase();
    const cleanSlug = (courseSlug || "").toLowerCase().replace(/-/g, ' ');
    const cleanQuery = query.toLowerCase().trim();
    if (!cleanQuery) return 0;

    const noSpaceQuery = cleanQuery.replace(/[\s\-_]+/g, '');
    const noSpaceTitle = cleanTitle.replace(/[\s\-_]+/g, '');
    const noSpaceSlug = cleanSlug.replace(/[\s\-_]+/g, '');

    // Split query into terms
    const terms = cleanQuery.split(/\s+/).filter(Boolean);
    if (terms.length === 0) return 0;

    // Helper to match a term
    const matchTerm = (term: string) => {
        const cleanTerm = term.toLowerCase();
        const noSpaceTerm = cleanTerm.replace(/[\s\-_]+/g, '');
        if (cleanTitle.includes(cleanTerm) || cleanSlug.includes(cleanTerm)) return true;
        if (noSpaceTerm && (noSpaceTitle.includes(noSpaceTerm) || noSpaceSlug.includes(noSpaceTerm))) return true;
        // Abbreviation expansions
        if (cleanTerm === 'ml' && (cleanTitle.includes('machine learning') || cleanTitle.includes('machinelearning') || noSpaceTitle.includes('machinelearning'))) return true;
        if (cleanTerm === 'ai' && (cleanTitle.includes('artificial intelligence') || cleanTitle.includes('agentic') || cleanTitle.includes('generative') || noSpaceTitle.includes('artificialintelligence'))) return true;
        return false;
    };

    // Either unified without spaces matches (e.g. "work day" matches "workday" and vice versa)
    // or all terms match individually
    const matchesUnified = (noSpaceQuery.length >= 3 && (noSpaceTitle.includes(noSpaceQuery) || noSpaceSlug.includes(noSpaceQuery)));
    const allTermsMatch = terms.every(matchTerm);
    if (!matchesUnified && !allTermsMatch) return 0;

    // Calculate relevancy score
    let score = 1;
    if (cleanTitle.startsWith(cleanQuery) || noSpaceTitle.startsWith(noSpaceQuery)) {
        score += 25;
    } else if (cleanTitle.includes(cleanQuery) || matchesUnified) {
        score += 15;
    }

    const titleWords = cleanTitle.split(/[\s&,-/]+/).filter(Boolean);
    const termsStartWords = terms.every(term =>
        titleWords.some(word => word.startsWith(term)) ||
        (term === 'ml' && titleWords.some(word => word.startsWith('machine'))) ||
        (term === 'ai' && titleWords.some(word => word.startsWith('artificial') || word.startsWith('agentic') || word.startsWith('generative')))
    );
    if (termsStartWords) {
        score += 5;
    }

    return score;
};

/* ─── Main Navbar ─────────────────────────────────────────────── */
export default function Navbar() {
    const { user, logout } = useAuthStore();
    const fetchCategories = useHomeStore((state) => state.fetchCategories);
    const categories = useHomeStore((state) => state.categories);
    const fetchAllActiveCourses = useHomeStore((state) => state.fetchAllActiveCourses);
    const allActiveCourses = useHomeStore((state) => state.allActiveCourses);

    const router = useRouter();
    const pathname = usePathname();
    const [isScrolled, setIsScrolled] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isCourseMenuOpen, setIsCourseMenuOpen] = useState(false);
    const [isResourceMenuOpen, setIsResourceMenuOpen] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const [mobileSearchQuery, setMobileSearchQuery] = useState("");
    const [isMobileSearchActive, setIsMobileSearchActive] = useState(false);
    const [isDesktopSearchOpen, setIsDesktopSearchOpen] = useState(false);
    const [desktopSearchQuery, setDesktopSearchQuery] = useState("");
    const [mounted, setMounted] = useState(false);
    const courseMenuRef = useRef<HTMLDivElement>(null);
    const resourceMenuRef = useRef<HTMLDivElement>(null);
    const profileMenuRef = useRef<HTMLDivElement>(null);
    const desktopSearchRef = useRef<HTMLDivElement>(null);
    const desktopSearchTriggerRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 50);
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    /* Close dropdown when clicking outside */
    useEffect(() => {
        const handleClick = (e: MouseEvent) => {
            if (courseMenuRef.current && !courseMenuRef.current.contains(e.target as Node)) {
                setIsCourseMenuOpen(false);
            }
            if (resourceMenuRef.current && !resourceMenuRef.current.contains(e.target as Node)) {
                setIsResourceMenuOpen(false);
            }
            if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
                setIsProfileOpen(false);
            }
            if (desktopSearchRef.current && !desktopSearchRef.current.contains(e.target as Node) &&
                desktopSearchTriggerRef.current && !desktopSearchTriggerRef.current.contains(e.target as Node)) {
                setIsDesktopSearchOpen(false);
                setDesktopSearchQuery("");
            }
        };
        document.addEventListener("mousedown", handleClick);
        return () => document.removeEventListener("mousedown", handleClick);
    }, []);

    /* Close dropdown on route change */
    useEffect(() => {
        setIsCourseMenuOpen(false);
        setIsResourceMenuOpen(false);
        setIsProfileOpen(false);
        setIsMobileMenuOpen(false);
        setIsMobileSearchActive(false);
        setIsDesktopSearchOpen(false);
        setMobileSearchQuery("");
        setDesktopSearchQuery("");
    }, [pathname]);

    /* Escape key to close search */
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") {
                setIsDesktopSearchOpen(false);
                setDesktopSearchQuery("");
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []);

    useEffect(() => {
        if (categories && categories.length === 0) {
            fetchCategories();
        }
        if (allActiveCourses && allActiveCourses.length === 0) {
            fetchAllActiveCourses();
        }
    }, []);
    const handleLogout = () => {
        logout();
        router.push("/login");
    };

    const isActive = (href: string) => pathname === href;

    // On the home page the hero is dark — allow transparent-to-solid transition.
    // On ALL other pages the background is light, so keep navbar always solid dark
    // so white text stays readable regardless of scroll position.
    const isHomePage = pathname === "/";

    // Stable transition classes
    const navBg = isScrolled || !isHomePage
        ? "backdrop-blur-xl border-b border-white/5 shadow-2xl"
        : "border-b border-transparent";

    const navStyle = isScrolled || !isHomePage
        ? { backgroundColor: "rgba(2, 6, 23, 0.9)" }
        : { backgroundColor: "transparent" };

    if (pathname === "/enroll") {
        return (
            <header
                className="relative w-full z-50 transition-all duration-300 border-b border-white/5 shadow-2xl"
                style={{ backgroundColor: "rgba(2, 6, 23, 0.9)" }}
            >
                <div className="max-w-7xl mx-auto px-6 lg:px-8 relative flex items-center justify-between h-20">
                    <Link href="/" className="group flex-shrink-0">
                        <Logo className="h-12 md:h-14 w-auto" />
                    </Link>
                    <div className="flex items-center gap-2 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                        {/* <Lock className="w-3.5 h-3.5 text-emerald-500" /> */}
                        {/* <span>Secure Checkout</span> */}
                    </div>
                </div>
            </header>
        );
    }

    return (
        <header
            className={`relative w-full z-50 transition-all duration-300 ${navBg}`}
            style={navStyle}
        >
            <div className="max-w-7xl mx-auto px-4 lg:px-8 relative z-50">
                <div className="flex items-center justify-between h-20">
                    {isMobileSearchActive ? (
                        /* Mobile Search Active: Hide Logo and Hamburger, occupy full width */
                        <div className="flex items-center w-full gap-3 md:hidden">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                <input
                                    type="text"
                                    placeholder="Search for a course..."
                                    value={mobileSearchQuery}
                                    onChange={(e) => setMobileSearchQuery(e.target.value)}
                                    autoFocus
                                    className="w-full h-10 pl-9 pr-8 bg-white/5 border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                />
                                {mobileSearchQuery && (
                                    <button
                                        onClick={() => setMobileSearchQuery("")}
                                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>
                            <button
                                onClick={() => {
                                    setIsMobileSearchActive(false);
                                    setMobileSearchQuery("");
                                }}
                                className="p-2 text-slate-400 hover:text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                            >
                                Cancel
                            </button>
                        </div>
                    ) : (
                        <>
                            {/* Logo */}
                            <Link href="/" className="group flex-shrink-0" onClick={() => { setIsCourseMenuOpen(false); setIsResourceMenuOpen(false); setIsMobileMenuOpen(false); }}>
                                <Logo className="h-12 xl:h-14 w-auto" />
                            </Link>

                            {/* Desktop Navigation & Search Wrapper */}
                            <div className="hidden md:flex items-center gap-3 lg:gap-6 xl:gap-8 ml-2 lg:ml-6 xl:ml-50 h-full">
                                {/* Desktop Nav */}
                                <nav className="flex items-center gap-3 lg:gap-6 h-full shrink-0">
                                    {/* Courses with mega menu */}
                                    <div ref={courseMenuRef} className="h-full flex items-center">
                                        <button
                                            onClick={() => setIsCourseMenuOpen((v) => !v)}
                                            className={`flex items-center cursor-pointer gap-1.5 text-xs lg:text-sm font-bold whitespace-nowrap transition-colors ${isCourseMenuOpen || isActive("/courses") ? "text-white" : "text-gray-400 hover:text-white"
                                                }`}
                                        >
                                            Courses
                                            <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${isCourseMenuOpen ? "rotate-180" : ""}`} />
                                        </button>

                                        {isCourseMenuOpen && (
                                            <CourseMegaMenu onClose={() => setIsCourseMenuOpen(false)} />
                                        )}
                                    </div>



                                    {/* Resources Dropdown */}
                                    <div ref={resourceMenuRef} className="relative h-full flex items-center">
                                        <button
                                            onClick={() => setIsResourceMenuOpen((v) => !v)}
                                            className={`flex items-center cursor-pointer gap-1.5 text-xs lg:text-sm font-bold whitespace-nowrap transition-colors ${isResourceMenuOpen ? "text-white" : "text-gray-400 hover:text-white"}`}
                                        >
                                            Resources
                                            <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${isResourceMenuOpen ? "rotate-180" : ""}`} />
                                        </button>

                                        {isResourceMenuOpen && (
                                            <div
                                                className="absolute left-1/2 -translate-x-1/2 top-full mt-2 w-[540px] bg-white border border-slate-200 rounded-[1rem] shadow-2xl overflow-hidden flex z-50"
                                            >
                                                {/* Left: Links List */}
                                                <div className="w-[45%] p-6">
                                                    <p className="text-[12px] font-bold text-slate-400 tracking-[0.2em] mb-3">Explore</p>
                                                    <div className="border-t border-slate-200 mb-4" />

                                                    <div className="space-y-5">
                                                        {RESOURCE_ITEMS.map((item) => (
                                                            item.external || item.href.startsWith("http") ? (
                                                                <a
                                                                    key={item.label}
                                                                    href={item.href}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    onClick={() => setIsResourceMenuOpen(false)}
                                                                    className="flex items-center gap-3.5 group transition-all"
                                                                >
                                                                    <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center group-hover:bg-indigo-50 transition-all border border-slate-100 group-hover:border-indigo-100">
                                                                        <item.icon className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                                                                    </div>
                                                                    <span className="text-sm font-bold text-slate-600 group-hover:text-slate-900 transition-colors">
                                                                        {item.label}
                                                                    </span>
                                                                </a>
                                                            ) : (
                                                                <Link
                                                                    key={item.label}
                                                                    href={item.href}
                                                                    className="flex items-center gap-3.5 group transition-all"
                                                                >
                                                                    <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center group-hover:bg-indigo-50 transition-all border border-slate-100 group-hover:border-indigo-100">
                                                                        <item.icon className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                                                                    </div>
                                                                    <span className="text-sm font-bold text-slate-600 group-hover:text-slate-900 transition-colors">
                                                                        {item.label}
                                                                    </span>
                                                                </Link>
                                                            )
                                                        ))}
                                                    </div>
                                                </div>

                                                {/* Right: Featured Content */}
                                                <div className="w-[55%] p-3">
                                                    <div className="h-full bg-gradient-to-br from-indigo-50 to-blue-50/50 rounded-[1.5rem] p-5 border border-indigo-100/50 flex flex-col justify-between">
                                                        <div>
                                                            <h4 className="text-lg font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-600 to-blue-600 mb-2 font-inter">OnlineITGuru SkillUp Program</h4>
                                                            <p className="text-[11px] text-slate-500 leading-relaxed mb-5">
                                                                Build Skills with Free Courses
                                                            </p>
                                                            <Link href="/free-courses">
                                                                <Button size="sm" className="bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-bold gap-2 text-sm shadow-sm cursor-pointer rounded-lg gap-2 h-9 px-5 text-[12px] font-semibold shadow-lg shadow-slate-200">
                                                                    Start Learning for Free <ChevronRight className="w-3.5 h-3.5" />
                                                                </Button>
                                                            </Link>
                                                        </div>
                                                        <div className="mt-5 rounded-xl overflow-hidden shadow-xl border border-white aspect-video relative group/img">
                                                            <Image
                                                                src="/images/resources_featured.png"
                                                                alt="Featured"
                                                                fill
                                                                sizes="(max-width: 1024px) 100vw, 30vw"
                                                                className="object-cover group-hover/img:scale-110 transition-transform duration-700"
                                                            />
                                                            <div className="absolute inset-0 bg-gradient-to-t from-slate-900/40 to-transparent" />
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}



                                    </div>

                                    <Link
                                        href="/corporate-training"
                                        className={`relative text-xs lg:text-sm font-bold whitespace-nowrap shrink-0 transition-colors py-2 group ${isActive("/corporate-training") ? "text-white" : "text-gray-400 hover:text-white"}`}
                                    >
                                        For Business
                                    </Link>

                                </nav>

                                {/* Desktop Search Trigger & Dropdown */}
                                <div ref={desktopSearchRef} className="h-full flex items-center shrink-0">
                                    <button
                                        ref={desktopSearchTriggerRef}
                                        onClick={() => setIsDesktopSearchOpen((v) => !v)}
                                        className="flex items-center justify-between gap-2 lg:gap-2.5 w-36 lg:w-44 xl:w-52 ml-2 lg:ml-4 xl:ml-6 px-3 lg:px-4 py-2 bg-white/5 border border-white/10 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-all text-xs font-bold font-inter cursor-pointer shadow-lg shadow-black/10 group/search shrink-0"
                                        aria-label="Search Catalog"
                                    >
                                        <div className="flex items-center gap-2 lg:gap-2.5 min-w-0">
                                            <Search className="w-3 h-3 text-slate-400 group-hover/search:text-white transition-colors shrink-0" />
                                            <span className="text-slate-400 font-medium truncate">Search for a course...</span>
                                        </div>
                                    </button>

                                    {isDesktopSearchOpen && (
                                        <div
                                            className="absolute top-full mt-2 left-1/2 -translate-x-1/2 w-[760px] max-w-[90vw] bg-slate-900 border border-white/10 rounded-3xl shadow-2xl overflow-hidden flex flex-col font-inter z-50 shadow-black/90 animate-in fade-in zoom-in-95 duration-200"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <div className="flex items-center border-b border-white/10 p-4 sm:p-5">
                                                <Search className="h-5 w-5 text-slate-400 mr-3 shrink-0" />
                                                <input
                                                    type="text"
                                                    placeholder="Search for a course..."
                                                    value={desktopSearchQuery}
                                                    onChange={(e) => setDesktopSearchQuery(e.target.value)}
                                                    autoFocus
                                                    className="flex-1 bg-transparent text-white placeholder-slate-400 focus:outline-none text-base font-inter"
                                                />
                                                <button
                                                    onClick={() => {
                                                        setIsDesktopSearchOpen(false);
                                                        setDesktopSearchQuery("");
                                                    }}
                                                    className="p-1.5 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white transition-colors cursor-pointer ml-2"
                                                >
                                                    <X className="h-5 w-5" />
                                                </button>
                                            </div>

                                            {/* Suggestions / Results */}
                                            <div className="max-h-[60vh] overflow-y-auto p-4 sm:p-6 space-y-4">
                                                {desktopSearchQuery.trim() ? (
                                                    <>
                                                        {(() => {
                                                            const scored = allActiveCourses
                                                                .map(c => ({ course: c, score: getSearchScore(c.title, desktopSearchQuery, c.slug) }))
                                                                .filter(item => item.score > 0)
                                                                .sort((a, b) => b.score - a.score);

                                                            if (scored.length > 0) {
                                                                return (
                                                                    <div className="space-y-3">
                                                                        <div className="flex items-center justify-between px-2">
                                                                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                                                                Courses found ({scored.length})
                                                                            </p>
                                                                            <Link
                                                                                href={`/courses?search=${encodeURIComponent(desktopSearchQuery)}`}
                                                                                onClick={() => {
                                                                                    setIsDesktopSearchOpen(false);
                                                                                    setDesktopSearchQuery("");
                                                                                }}
                                                                                className="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors"
                                                                            >
                                                                                View in catalog →
                                                                            </Link>
                                                                        </div>
                                                                        <div className="space-y-1">
                                                                            {scored.map(({ course }) => (
                                                                                <Link
                                                                                    key={course.id}
                                                                                    href={`/${course.slug}`}
                                                                                    onClick={() => {
                                                                                        setIsDesktopSearchOpen(false);
                                                                                        setDesktopSearchQuery("");
                                                                                    }}
                                                                                    className="flex items-center justify-between p-3.5 rounded-2xl hover:bg-white/5 transition-all text-sm font-semibold text-slate-200 hover:text-white group"
                                                                                >
                                                                                    <span className="truncate">{course.title}</span>
                                                                                    <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-white shrink-0 transition-transform group-hover:translate-x-1" />
                                                                                </Link>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                );
                                                            }
                                                            return (
                                                                <div className="py-8 text-center">
                                                                    <p className="text-sm text-slate-500">No courses match "{desktopSearchQuery}"</p>
                                                                    <Link
                                                                        href="/courses"
                                                                        onClick={() => {
                                                                            setIsDesktopSearchOpen(false);
                                                                            setDesktopSearchQuery("");
                                                                        }}
                                                                        className="inline-block text-xs text-indigo-400 hover:underline mt-2 font-bold"
                                                                    >
                                                                        Browse all courses
                                                                    </Link>
                                                                </div>
                                                            );
                                                        })()}
                                                    </>
                                                ) : (
                                                    <div className="space-y-5">
                                                        {/* Quick Links */}
                                                        <div>
                                                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-2 mb-2.5">Quick categories</p>
                                                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                                                {QUICK_SEARCH_CATEGORIES.map((cat: any) => (
                                                                    <Link
                                                                        key={cat.slug}
                                                                        href={`/${cat.slug}`}
                                                                        onClick={() => setIsDesktopSearchOpen(false)}
                                                                        className="p-3.5 rounded-2xl bg-white/5 border border-white/5 hover:border-indigo-500/30 text-xs font-bold text-slate-300 hover:text-white transition-all hover:bg-indigo-500/10 flex items-center justify-center text-center truncate"
                                                                    >
                                                                        {cat.title}
                                                                    </Link>
                                                                ))}
                                                            </div>
                                                        </div>
                                                        <div>
                                                            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider px-2 mb-2.5">Popular Searches</p>
                                                            <div className="flex flex-wrap items-center gap-2 px-2">
                                                                {POPULAR_SEARCHES.map((term) => (
                                                                    <button
                                                                        key={term}
                                                                        onClick={() => setDesktopSearchQuery(term)}
                                                                        className="grow text-center px-3 py-1.5 rounded-full bg-white/5 hover:bg-indigo-500/10 border border-white/10 hover:border-indigo-500/30 text-[11px] sm:text-xs font-semibold text-slate-300 hover:text-white transition-all cursor-pointer shadow-sm"
                                                                    >
                                                                        {term}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Auth Buttons */}
                            <div className="hidden md:flex items-center gap-2 lg:gap-3 xl:gap-4 ml-auto shrink-0">
                                {user ? (
                                    <div ref={profileMenuRef} className="relative shrink-0">
                                        <button
                                            onClick={() => setIsProfileOpen((v) => !v)}
                                            aria-label="Toggle user profile menu"
                                            aria-expanded={isProfileOpen}
                                            aria-haspopup="true"
                                            className="flex items-center gap-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-gray-950 rounded-full p-0.5 transition-all cursor-pointer"
                                        >
                                            {(user as any).avatar ? (
                                                <Image
                                                    src={(user as any).avatar}
                                                    alt={user.name}
                                                    width={36}
                                                    height={36}
                                                    unoptimized={String((user as any).avatar).startsWith("http")}
                                                    className="rounded-full object-cover border border-white/20"
                                                />
                                            ) : (
                                                <div className="w-9 h-9 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 flex items-center justify-center text-white font-extrabold text-sm border border-white/20 shadow-md">
                                                    {user.name ? user.name.charAt(0).toUpperCase() : <User className="w-4.5 h-4.5" />}
                                                </div>
                                            )}
                                        </button>

                                        {isProfileOpen && (
                                            <div
                                                className="absolute right-0 mt-3 w-64 bg-slate-900/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 p-4"
                                            >
                                                {/* User info header */}
                                                <div className="pb-3 border-b border-white/10 flex items-center gap-3">
                                                    {(user as any).avatar ? (
                                                        <Image
                                                            src={(user as any).avatar}
                                                            alt={user.name}
                                                            width={40}
                                                            height={40}
                                                            unoptimized={String((user as any).avatar).startsWith("http")}
                                                            className="rounded-full object-cover"
                                                        />
                                                    ) : (
                                                        <div className="w-10 h-10 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 flex items-center justify-center text-white font-extrabold text-base">
                                                            {user.name ? user.name.charAt(0).toUpperCase() : "U"}
                                                        </div>
                                                    )}
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-sm font-bold text-white truncate font-inter">
                                                            {user.name}
                                                        </p>
                                                        <p className="text-[11px] text-slate-400 truncate">
                                                            {user.email}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Dropdown Options */}
                                                <div className="py-2 space-y-1">
                                                    <Link href="/profile" className="block">
                                                        <span className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left text-xs font-semibold text-slate-300 hover:bg-white/5 transition-all cursor-pointer">
                                                            <User className="w-4 h-4" />
                                                            My Profile
                                                        </span>
                                                    </Link>

                                                    {user.roles?.includes('admin') && (
                                                        <Link href="/admin" className="block">
                                                            <span className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-left text-xs font-semibold text-amber-400 hover:bg-white/5 transition-all cursor-pointer">
                                                                <Shield className="w-4 h-4" />
                                                                Admin Panel
                                                            </span>
                                                        </Link>
                                                    )}

                                                    <div className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/5 mt-1">
                                                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block">Role</span>
                                                        <div className="flex flex-wrap gap-1 mt-1">
                                                            {user.roles?.map((role: string) => (
                                                                <span key={role} className="text-[9px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-md border border-indigo-500/30">
                                                                    {role}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                </div>

                                                {/* Logout Button */}
                                                <div className="pt-2 border-t border-white/10 mt-1">
                                                    <button
                                                        onClick={handleLogout}
                                                        className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 font-bold rounded-xl text-xs transition-all cursor-pointer"
                                                    >
                                                        <LogOut className="w-4 h-4" />
                                                        Logout
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <>
                                        <Button asChild variant="ghost" className="text-gray-100 hover:text-white hover:bg-white/15 font-bold rounded-full px-3 lg:px-4 xl:px-6 text-xs lg:text-sm whitespace-nowrap shrink-0">
                                            <Link href={`/login?next=${encodeURIComponent(pathname)}`}>
                                                Login
                                            </Link>
                                        </Button>
                                        <Button asChild className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white border border-white/20 shadow-lg shadow-purple-500/20 rounded-full px-3 lg:px-4 text-xs lg:text-sm whitespace-nowrap shrink-0">
                                            <Link href={`/signup?next=${encodeURIComponent(pathname)}`}>
                                                Get Started <ChevronRight className="w-4 h-4 ml-1 shrink-0" />
                                            </Link>
                                        </Button>
                                    </>
                                )}
                            </div>

                            {/* Mobile Controls */}
                            <div className="flex md:hidden items-center gap-2">
                                <button
                                    onClick={() => {
                                        setIsMobileSearchActive(true);
                                        setIsMobileMenuOpen(false);
                                    }}
                                    className="p-2 text-white hover:text-indigo-400 cursor-pointer"
                                    aria-label="Open search"
                                >
                                    <Search className="w-5.5 h-5.5" />
                                </button>
                                <button
                                    className="p-2 text-white"
                                    onClick={() => {
                                        setIsMobileMenuOpen(!isMobileMenuOpen);
                                        setIsMobileSearchActive(false);
                                    }}
                                    aria-label={isMobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                                    aria-expanded={isMobileMenuOpen}
                                >
                                    {isMobileMenuOpen ? <X className="w-6 h-6" aria-hidden="true" /> : <Menu className="w-6 h-6" aria-hidden="true" />}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Mobile Search Results Overlay */}
            {isMobileSearchActive && mobileSearchQuery.trim() && (
                <div className="md:hidden bg-gray-950/98 backdrop-blur-xl border-t border-white/10 max-h-[60vh] overflow-y-auto w-full shadow-2xl relative z-40">
                    <div className="max-w-7xl mx-auto px-6 py-4 space-y-2">
                        {(() => {
                            const scored = allActiveCourses
                                .map(c => ({ course: c, score: getSearchScore(c.title, mobileSearchQuery, c.slug) }))
                                .filter(item => item.score > 0)
                                .sort((a, b) => b.score - a.score);

                            if (scored.length > 0) {
                                return (
                                    <>
                                        <div className="flex items-center justify-between px-2.5 py-1">
                                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Search Results ({scored.length})</p>
                                            <Link
                                                href={`/courses?search=${encodeURIComponent(mobileSearchQuery)}`}
                                                onClick={() => {
                                                    setIsMobileSearchActive(false);
                                                    setMobileSearchQuery("");
                                                }}
                                                className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300"
                                            >
                                                View in catalog →
                                            </Link>
                                        </div>
                                        <div className="space-y-1">
                                            {scored.map(({ course }) => (
                                                <Link
                                                    key={course.id}
                                                    href={`/${course.slug}`}
                                                    onClick={() => {
                                                        setIsMobileSearchActive(false);
                                                        setMobileSearchQuery("");
                                                    }}
                                                    className="flex items-center justify-between p-3 rounded-xl hover:bg-white/5 transition-all text-xs font-semibold text-slate-300 hover:text-white group"
                                                >
                                                    <span className="truncate">{course.title}</span>
                                                    <ChevronRight className="h-3.5 w-3.5 text-slate-500 group-hover:text-white shrink-0 ml-2" />
                                                </Link>
                                            ))}
                                        </div>
                                    </>
                                );
                            }
                            return (
                                <div className="py-6 text-center">
                                    <p className="text-xs text-slate-500 font-medium">No courses match "{mobileSearchQuery}"</p>
                                    <Link
                                        href="/courses"
                                        onClick={() => {
                                            setIsMobileSearchActive(false);
                                            setMobileSearchQuery("");
                                        }}
                                        className="inline-block text-[11px] text-indigo-400 hover:underline mt-2 font-bold"
                                    >
                                        Browse all courses
                                    </Link>
                                </div>
                            );
                        })()}
                    </div>
                </div>
            )}

            {/* Mobile Menu */}
            {isMobileMenuOpen && (
                <div
                    className="md:hidden bg-gray-950/97 backdrop-blur-xl border-t border-white/10 overflow-y-auto max-h-[80vh]"
                >
                    <div className="max-w-7xl mx-auto px-6 lg:px-8 py-6 space-y-5">
                        {/* Prominent Auth Section at the top of Mobile Menu */}
                        <div className="pb-4 border-b border-white/10">
                            {user ? (
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        {(user as any).avatar ? (
                                            <Image
                                                src={(user as any).avatar}
                                                alt={user.name}
                                                width={36}
                                                height={36}
                                                unoptimized={String((user as any).avatar).startsWith("http")}
                                                className="rounded-full object-cover border border-white/20"
                                            />
                                        ) : (
                                            <div className="w-9 h-9 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 flex items-center justify-center text-white font-extrabold text-xs border border-white/20 shadow-md">
                                                {user.name ? user.name.charAt(0).toUpperCase() : "U"}
                                            </div>
                                        )}
                                        <div className="min-w-0">
                                            <p className="text-xs font-bold text-white truncate font-inter">
                                                {user.name}
                                            </p>
                                            <p className="text-[10px] text-slate-400 truncate">
                                                {user.email}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        {user.roles?.includes('admin') ? (
                                            <Link href="/admin" onClick={() => setIsMobileMenuOpen(false)}>
                                                <Button size="sm" className="bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-bold rounded-lg px-3 py-1.5 h-8">
                                                    Admin
                                                </Button>
                                            </Link>
                                        ) : (
                                            <Link href="/profile" onClick={() => setIsMobileMenuOpen(false)}>
                                                <Button size="sm" variant="ghost" className="border border-white/25 text-white hover:bg-white/10 hover:text-white text-xs font-bold rounded-lg px-3 py-1.5 h-8">
                                                    Profile
                                                </Button>
                                            </Link>
                                        )}
                                        <Button size="sm" onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }} className="bg-red-600/20 text-red-400 hover:bg-red-600/30 text-xs font-bold rounded-lg px-3 py-1.5 h-8">
                                            Logout
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex items-center gap-3">
                                    <Button asChild variant="ghost" className="flex-1 border border-white/20 text-white hover:bg-white/10 font-bold rounded-xl h-10 text-xs">
                                        <Link href={`/login?next=${encodeURIComponent(pathname)}`} onClick={() => setIsMobileMenuOpen(false)}>Login</Link>
                                    </Button>
                                    <Button asChild className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-bold rounded-xl h-10 text-xs shadow-lg shadow-purple-500/10">
                                        <Link href={`/signup?next=${encodeURIComponent(pathname)}`} onClick={() => setIsMobileMenuOpen(false)}>Get Started</Link>
                                    </Button>
                                </div>
                            )}
                        </div>



                        {["Home", "Corporate Training", "Contact Us"].map((item) => (
                            <Link
                                key={item}
                                href={item === "Home" ? "/" : item === "Corporate Training" ? "/corporate-training" : item === "Contact Us" ? "/contact" : `/${item.toLowerCase().replace(/\s+/g, '-')}`}
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="block text-lg font-medium text-gray-400 hover:text-white py-1"
                            >
                                {item}
                            </Link>
                        ))}




                        {/* Mobile Courses Section */}
                        <div className="pt-2 border-t border-white/10">
                            <p className="text-lg font-medium text-white mb-3">Categories</p>
                            {MOBILE_CATEGORIES.map((cat) => {
                                const Icon = cat.icon;
                                const foundCat = categories?.find(c => c.slug === cat.slug || c.title.toLowerCase() === cat.title.toLowerCase());
                                const targetSlug = foundCat?.slug || cat.slug;

                                if (cat.slug === "free-courses") {
                                    return (
                                        <div key={cat.title} className="mt-3 pt-2">
                                            <Link
                                                href={`/${targetSlug}`}
                                                onClick={() => setIsMobileMenuOpen(false)}
                                                className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 shadow-lg shadow-purple-500/20 transition-all border-0 cursor-pointer"
                                            >
                                                <span>{cat.title}</span>
                                                <ArrowRight className="h-4 w-4" />
                                            </Link>
                                        </div>
                                    );
                                }

                                return (
                                    <div key={cat.title} className="mb-2">
                                        <Link
                                            href={`/${targetSlug}`}
                                            onClick={() => setIsMobileMenuOpen(false)}
                                            className="flex items-center gap-3 py-2.5 px-3 rounded-lg text-sm text-gray-400 hover:text-white hover:bg-white/10 transition-all"
                                        >
                                            <Icon className="h-4 w-4 text-indigo-400 flex-shrink-0" />
                                            <span>{cat.title}</span>
                                        </Link>
                                    </div>
                                );
                            })}
                            {/* <Link
                                href="/contact"
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="inline-flex items-center gap-2 text-sm font-bold text-indigo-400 mt-2"
                            >
                                Get Started <ArrowRight className="h-4 w-4" />
                            </Link> */}
                        </div>

                        {/* Mobile Resources Section */}
                        <div className="pt-2 border-t border-white">
                            <p className="text-lg font-medium text-white mb-3">Resources</p>
                            <div className="space-y-2">
                                {[
                                    { label: "Blog", href: "/blog" },
                                    { label: "Tutorials", href: "/tutorials" },
                                    { label: "Video Tutorials", href: "https://www.youtube.com/@Online_ITGuru", external: true },
                                    { label: "Interview Questions", href: "/interview-questions" }
                                ].map((res) => (
                                    res.external || res.href.startsWith("http") ? (
                                        <a
                                            key={res.label}
                                            href={res.href}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={() => setIsMobileMenuOpen(false)}
                                            className="block text-sm text-gray-400 hover:text-white py-1"
                                        >
                                            {res.label}
                                        </a>
                                    ) : (
                                        <Link
                                            key={res.label}
                                            href={res.href}
                                            onClick={() => setIsMobileMenuOpen(false)}
                                            className="block text-sm text-gray-400 hover:text-white py-1"
                                        >
                                            {res.label}
                                        </Link>
                                    )
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </header>
    );
}
