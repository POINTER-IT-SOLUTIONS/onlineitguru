"use client";

import React, { useEffect, useState, useRef } from "react";
import { useHomeStore, Blog } from "@/store/homeStore";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, Search, ChevronLeft, ChevronRight, ArrowLeft, BookOpen, Clock, FileText, Bot, Brain, Cpu, BarChart2, Cloud, Shield, Megaphone, PieChart, Code2, FolderKanban } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import PlacementModule from "@/components/home/PlacementModule";

const CATEGORIES = [
    { name: "Agentic AI", keywords: ["agentic ai", "agentic", "ai agent", "ai agents", "crewai", "langchain", "autogen", "agent"] },
    { name: "Generative AI", keywords: ["generative ai", "generative", "genai", "chatgpt", "openai", "claude", "gemini", "llm", "llms", "midjourney", "stable diffusion", "diffusion", "copilot"] },
    { name: "AI & Machine Learning", keywords: ["ai", "artificial intelligence", "machine learning", "deep learning", "nlp", "neural", "tensor", "tensorflow", "pytorch", "keras", "ml"] },
    { name: "Data Science & Business Analytics", keywords: ["data science", "data scientist", "data analytics", "analytics", "statistics", "statistical", "sas", "spss"] },
    { name: "Cloud Computing & DevOps", keywords: ["cloud", "gcp", "gce", "gke", "aws", "azure", "kubernetes", "docker", "devops", "ci/cd", "terraform", "ansible", "jenkins", "pipeline", "helm", "istio", "openshift"] },
    { name: "Cyber Security", keywords: ["security", "cyber", "penetration", "hacking", "firewall", "auth", "malware", "vulnerability", "encryption", "cryptography"] },
    { name: "Digital Marketing", keywords: ["marketing", "seo", "sem", "social media", "adwords", "digital marketing", "content strategy", "branding"] },
    { name: "BI & Visualization", keywords: ["power bi", "bi", "tableau", "microstrategy", "micro strategy", "visualization", "looker", "dashboard", "dashboards", "qlik", "qlikview"] },
    { name: "Software Development", keywords: ["python", "programming", "coding", "pega", "mulesoft", "api", "software", "development", "java", "javascript", "react", "nextjs", "node", "html", "css", "c#", "dotnet", "c++", "golang", "php", "ruby", "rust", "typescript", "git", "github", "web development"] },
    { name: "Others", keywords: [] }
];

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

// Helper to match a blog to its correct category
function getBlogCategory(blog: Blog, categories: any[] = []): string {
    // 1. Direct Category object or string from DB
    if (blog.category) {
        const catTitle = typeof blog.category === 'object' ? blog.category.title : blog.category;
        if (catTitle) {
            const dbCatClean = catTitle.toLowerCase().trim();
            for (const cat of CATEGORIES) {
                if (cat.name.toLowerCase() === dbCatClean) {
                    return cat.name;
                }
            }
            for (const cat of CATEGORIES) {
                if (cat.keywords.some(kw => dbCatClean.includes(kw))) {
                    return cat.name;
                }
            }
            return catTitle;
        }
    }

    // 2. Category ID lookup in DB categories
    if (blog.categoryId && categories.length > 0) {
        const found = categories.find((c: any) => String(c.id) === String(blog.categoryId));
        if (found?.title) {
            const titleClean = found.title.toLowerCase().trim();
            for (const cat of CATEGORIES) {
                if (cat.name.toLowerCase() === titleClean) {
                    return cat.name;
                }
            }
            for (const cat of CATEGORIES) {
                if (cat.keywords.some(kw => titleClean.includes(kw))) {
                    return cat.name;
                }
            }
            return found.title;
        }
    }

    // 3. Match Category Name directly in Title or Keywords
    const title = (blog.title || "").toLowerCase();
    const keywords = (blog.keywords || "").toLowerCase();
    const combined = `${title} ${keywords}`;

    for (const cat of CATEGORIES) {
        if (cat.name.toLowerCase() === "others") continue;
        if (combined.includes(cat.name.toLowerCase())) {
            return cat.name;
        }
    }

    // 4. Keyword array matching on title & keywords
    for (const cat of CATEGORIES) {
        if (cat.name.toLowerCase() === "others") continue;
        if (cat.keywords.some(kw => kw && combined.includes(kw.toLowerCase()))) {
            return cat.name;
        }
    }

    // 5. Fallback: Search the content body
    const contentText = (blog.content || "").toLowerCase().substring(0, 1000);
    for (const cat of CATEGORIES) {
        if (cat.name.toLowerCase() === "others") continue;
        if (cat.keywords.some(kw => kw && contentText.includes(kw.toLowerCase()))) {
            return cat.name;
        }
    }

    return "Others";
}

export default function BlogClient() {
    const { blogsPage, loading, fetchPublicBlogs, categories, fetchCategories } = useHomeStore();
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 9;
    const contentSectionRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        fetchPublicBlogs(1, 100);
        if (categories.length === 0) {
            fetchCategories();
        }
    }, [fetchPublicBlogs, fetchCategories, categories.length]);

    const allBlogs = blogsPage?.items || [];

    const filteredBlogs = allBlogs.filter((blog) => {
        const matchesCategory = selectedCategory ? getBlogCategory(blog, categories) === selectedCategory : true;
        const matchesSearch = blog.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (blog.keywords || "").toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
    });

    const blogsByCategory = CATEGORIES.reduce((acc, cat) => {
        const blogsInCat = allBlogs.filter(blog => getBlogCategory(blog, categories) === cat.name &&
            (blog.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                (blog.keywords || "").toLowerCase().includes(searchQuery.toLowerCase()))
        );
        if (blogsInCat.length > 0) {
            acc[cat.name] = blogsInCat;
        }
        return acc;
    }, {} as Record<string, Blog[]>);

    const categoryCounts = CATEGORIES.reduce((acc, cat) => {
        const count = allBlogs.filter(blog => getBlogCategory(blog, categories) === cat.name).length;
        acc[cat.name] = count;
        return acc;
    }, {} as Record<string, number>);

    const totalAllCount = allBlogs.length;

    const totalPages = Math.ceil(filteredBlogs.length / itemsPerPage);
    const paginatedBlogs = filteredBlogs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const [currentSlide, setCurrentSlide] = useState(0);

    const latestBlogs = [...allBlogs]
        .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
        .slice(0, 4);

    useEffect(() => {
        if (latestBlogs.length === 0) return;
        const timer = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % latestBlogs.length);
        }, 5000);
        return () => clearInterval(timer);
    }, [latestBlogs.length]);

    useEffect(() => {
        setCurrentPage(1);
        if (selectedCategory && contentSectionRef.current) {
            const yOffset = -155;
            const y = contentSectionRef.current.getBoundingClientRect().top + window.pageYOffset + yOffset;
            window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
        }
    }, [selectedCategory, searchQuery]);

    return (
        <main className="min-h-screen pt-34 sm:pt-36 md:pt-38 pb-0 bg-slate-50">
            <div className="mx-auto max-w-7xl px-6 lg:px-8 pb-16 md:pb-20">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-15 border-b border-slate-200 pb-8">
                    <div>
                        <h1 className="text-3xl sm:text-4xl font-extrabold font-inter text-slate-900 tracking-tight">
                            Insights & Resources
                        </h1>   
                        <p className="mt-2 text-slate-600">
                            Stay updated with the latest trends in technology, career growth, and educational innovation.
                        </p>
                    </div>

                    <div className="relative w-full md:w-80">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                            type="text"
                            placeholder="Search articles..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600 focus:border-transparent transition-all"
                        />
                    </div>
                </div>

                {/* Featured Blog Slideshow */}
                {latestBlogs.length > 0 && !selectedCategory && !searchQuery && (
                    <div className="mb-12">
                        <div className="relative overflow-hidden bg-white border border-slate-200/60 rounded-2xl shadow-sm flex flex-col md:flex-row min-h-[320px] md:h-[320px]">
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={currentSlide}
                                    initial={{ opacity: 0, x: 50 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -50 }}
                                    transition={{ duration: 0.5, ease: "easeInOut" }}
                                    className="absolute inset-0 flex flex-col md:flex-row h-full w-full"
                                >
                                    <div className="w-full md:w-1/2 flex flex-col justify-center p-6 md:p-10 lg:p-12 bg-white h-full">
                                        <div className="space-y-4">
                                            <span className="inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-semibold font-inter border border-slate-200 text-slate-500 bg-slate-50">
                                                {latestBlogs[currentSlide].title.toLowerCase().includes("basics") || latestBlogs[currentSlide].title.toLowerCase().includes("guide") ? "Ebook" : "Article"}
                                            </span>
                                            <Link href={`/blog/${latestBlogs[currentSlide].slug}`} className="block group">
                                                <h2 className="text-xl md:text-2xl lg:text-3xl font-extrabold font-inter text-slate-900 leading-tight group-hover:text-blue-600 transition-colors line-clamp-3">
                                                    {latestBlogs[currentSlide].title}
                                                </h2>
                                            </Link>
                                            <p className="text-xs text-slate-400 font-semibold font-inter">
                                                Last updated on {new Date(latestBlogs[currentSlide].publishedAt).toLocaleDateString("en-US", {
                                                    month: "short",
                                                    day: "numeric",
                                                    year: "numeric",
                                                })}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="relative w-full md:w-1/2 h-48 md:h-full overflow-hidden bg-slate-100 flex-shrink-0">
                                        <img
                                            src={latestBlogs[currentSlide].featureImage || "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?w=800&q=80"}
                                            alt={latestBlogs[currentSlide].title}
                                            className="w-full h-full object-cover"
                                        />
                                    </div>
                                </motion.div>
                            </AnimatePresence>
                        </div>

                        <div className="flex justify-center items-center gap-2 mt-4">
                            {latestBlogs.map((_, index) => (
                                <button
                                    key={index}
                                    onClick={() => setCurrentSlide(index)}
                                    className={`w-2.5 h-2.5 rounded-full transition-all duration-300 cursor-pointer ${currentSlide === index
                                            ? "bg-blue-600 w-5"
                                            : "bg-slate-300 hover:bg-slate-400"
                                        }`}
                                    aria-label={`Go to slide ${index + 1}`}
                                />
                            ))}
                        </div>
                    </div>
                )}

                {loading.blogs && allBlogs.length === 0 ? (
                    <div className="flex flex-col lg:flex-row gap-8">
                        <div className="w-full lg:w-72 flex-shrink-0 space-y-3">
                            {[...Array(8)].map((_, i) => (
                                <div key={i} className="h-10 rounded-xl bg-slate-200 animate-pulse" />
                            ))}
                        </div>
                        <div className="flex-grow grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                            {[...Array(6)].map((_, i) => (
                                <div key={i} className="h-80 rounded-2xl bg-slate-200 animate-pulse" />
                            ))}
                        </div>
                    </div>
                ) : (
                    <div ref={contentSectionRef} className="flex flex-col lg:flex-row gap-8 items-start scroll-mt-36">
                        <aside className="w-full lg:w-72 flex-shrink-0 bg-white rounded-2xl border border-slate-200/60 p-4 lg:sticky lg:top-36 shadow-sm">
                            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider px-3 mb-3">
                                Categories
                            </h2>
                            <nav className="flex lg:flex-col overflow-x-auto lg:overflow-x-visible gap-1.5 pb-2 lg:pb-0 scrollbar-none">
                                <button
                                    onClick={() => setSelectedCategory(null)}
                                    className={`flex items-center justify-between px-3 py-2.5 text-sm font-semibold rounded-xl transition-all whitespace-nowrap lg:w-full cursor-pointer ${selectedCategory === null
                                            ? "bg-blue-600 text-white shadow-md shadow-blue-100"
                                            : "text-slate-700 hover:bg-slate-100"
                                        }`}
                                >
                                    <span className="flex items-center gap-2">
                                        <BookOpen className="h-4 w-4" />
                                        <span>All Categories</span>
                                    </span>
                                    <span className={`text-[10px] ml-2 px-2 py-0.5 rounded-full font-bold ${selectedCategory === null ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                        {totalAllCount}
                                    </span>
                                </button>

                                {CATEGORIES.map((cat) => {
                                    const count = categoryCounts[cat.name] || 0;
                                    const Icon = categoryIconMap[cat.name.toLowerCase()] || FolderKanban;

                                    return (
                                        <button
                                            key={cat.name}
                                            onClick={() => setSelectedCategory(cat.name)}
                                            className={`flex items-center justify-between px-3 py-2.5 text-sm font-semibold rounded-xl transition-all whitespace-nowrap lg:w-full cursor-pointer ${selectedCategory === cat.name
                                                    ? "bg-blue-600 text-white shadow-md shadow-blue-100"
                                                    : "text-slate-700 hover:bg-slate-100"
                                                }`}
                                        >
                                            <span className="flex items-center gap-2 truncate max-w-[200px] lg:max-w-none">
                                                <Icon className="h-4 w-4 flex-shrink-0" />
                                                <span className="truncate">{cat.name}</span>
                                            </span>
                                            <span className={`text-[10px] ml-2 px-2 py-0.5 rounded-full font-bold ${selectedCategory === cat.name ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                                {count}
                                            </span>
                                        </button>
                                    );
                                })}
                            </nav>
                        </aside>

                        <div className="flex-grow w-full">
                            <AnimatePresence mode="wait">
                                {selectedCategory === null ? (
                                    <motion.div
                                        key="stacked"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        className="space-y-12"
                                    >
                                        {Object.keys(blogsByCategory).length === 0 ? (
                                            <div className="text-center py-20 bg-white rounded-2xl border border-slate-200/60 p-8 shadow-sm">
                                                <p className="text-slate-500">No matching articles found.</p>
                                            </div>
                                        ) : (
                                            CATEGORIES.map((cat) => {
                                                const blogs = blogsByCategory[cat.name] || [];
                                                if (blogs.length === 0) return null;

                                                return (
                                                    <div key={cat.name} className="space-y-6">
                                                        {/* Category Row Header */}
                                                        <div className="flex justify-between items-end border-b border-slate-200/60 pb-3">
                                                            <div className="flex items-center gap-2">
                                                                <h2 className="text-xl font-bold font-inter text-slate-900">
                                                                    {cat.name}
                                                                </h2>
                                                                <span className="text-xs font-semibold text-slate-400 font-inter bg-slate-100 px-2 py-0.5 rounded-full">
                                                                    {categoryCounts[cat.name] || 0}
                                                                </span>
                                                            </div>
                                                            <button
                                                                onClick={() => setSelectedCategory(cat.name)}
                                                                className="text-xs font-bold  text-blue-600 hover:text-blue-800 transition-colors uppercase tracking-wider cursor-pointer"
                                                            >
                                                                View All
                                                            </button>
                                                        </div>

                                                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                                                            {blogs.slice(0, 3).map((blog) => (
                                                                <BlogCard key={blog.id} blog={blog} />
                                                            ))}
                                                        </div>
                                                    </div>
                                                );
                                            })
                                        )}
                                    </motion.div>
                                ) : (
                                    <motion.div
                                        key="filtered"
                                        initial={{ opacity: 0 }}
                                        animate={{ opacity: 1 }}
                                        exit={{ opacity: 0 }}
                                        className="space-y-8"
                                    >
                                        <div className="flex items-center justify-between border-b border-slate-200/60 pb-4">
                                          
                                            <div className="flex items-center gap-2">
                                                <h2 className="text-lg font-bold font-inter text-slate-900">
                                                    {selectedCategory}
                                                </h2>
                                                <span className="text-xs font-semibold text-slate-400 font-inter bg-slate-100 px-2 py-0.5 rounded-full">
                                                    {filteredBlogs.length}
                                                </span>
                                            </div>
                                        </div>

                                        {paginatedBlogs.length === 0 ? (
                                            <div className="text-center py-20 bg-white rounded-2xl border border-slate-200/60 p-8 shadow-sm">
                                                <p className="text-slate-500">No articles found in this category.</p>
                                            </div>
                                        ) : (
                                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                                                {paginatedBlogs.map((blog) => (
                                                    <BlogCard key={blog.id} blog={blog} />
                                                ))}
                                            </div>
                                        )}

                                        {totalPages > 1 && (
                                            <div className="mt-12 flex justify-center items-center gap-2 pt-6 border-t border-slate-200/60">
                                                <Button
                                                    variant="outline"
                                                    disabled={currentPage === 1}
                                                    onClick={() => {
                                                        setCurrentPage(prev => Math.max(1, prev - 1));
                                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                                    }}
                                                    className="w-10 h-10 p-0 rounded-xl cursor-pointer"
                                                >
                                                    <ChevronLeft className="h-4 w-4" />
                                                </Button>

                                                <div className="flex items-center gap-2">
                                                    {[...Array(totalPages)].map((_, i) => {
                                                        const pageNum = i + 1;
                                                        return (
                                                            <Button
                                                                key={pageNum}
                                                                variant={currentPage === pageNum ? "default" : "outline"}
                                                                onClick={() => {
                                                                    setCurrentPage(pageNum);
                                                                    window.scrollTo({ top: 0, behavior: 'smooth' });
                                                                }}
                                                                className={`w-10 h-10 p-0 rounded-xl cursor-pointer ${currentPage === pageNum
                                                                        ? "bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-100 border-none"
                                                                        : ""
                                                                    }`}
                                                            >
                                                                {pageNum}
                                                            </Button>
                                                        );
                                                    })}
                                                </div>

                                                <Button
                                                    variant="outline"
                                                    disabled={currentPage === totalPages}
                                                    onClick={() => {
                                                        setCurrentPage(prev => Math.min(totalPages, prev + 1));
                                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                                    }}
                                                    className="w-10 h-10 p-0 rounded-xl cursor-pointer"
                                                >
                                                    <ChevronRight className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        )}
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </div>
                    </div>
                )}
            </div>
            <PlacementModule theme="light" />
        </main>
    );
}

function BlogCard({ blog }: { blog: Blog }) {
    const isEbook = blog.title.toLowerCase().includes("basics") || blog.title.toLowerCase().includes("guide");
    const labelText = isEbook ? "Ebook" : "Article";

    return (
        <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col h-full bg-white rounded-2xl border border-slate-200/60 shadow-sm overflow-hidden hover:shadow-md hover:border-slate-300/80 transition-all group"
        >
            <Link href={`/blog/${blog.slug}`} className="flex flex-col h-full cursor-pointer">
                {/* Card Image */}
                <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                    <img
                        src={blog.featureImage || "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?w=800&q=80"}
                        alt={blog.title}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                    />
                </div>

                {/* Card Body */}
                <div className="flex flex-col flex-grow p-5 justify-between">
                    <h3 className="text-base font-bold font-inter text-slate-800 leading-snug group-hover:text-blue-600 transition-colors mb-4 line-clamp-3">
                        {blog.title}
                    </h3>

                    {/* Bottom Row */}
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100 mt-auto">
                        <span className="inline-flex items-center px-3 py-0.5 rounded-full text-[11px] font-semibold font-inter border border-slate-200 text-slate-500 bg-slate-50">
                            {labelText}
                        </span>
                        <span className="text-[11px] font-semibold font-inter text-slate-400">
                            {new Date(blog.publishedAt).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                            })}
                        </span>
                    </div>
                </div>
            </Link>
        </motion.div>
    );
}
