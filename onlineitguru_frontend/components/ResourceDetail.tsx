"use client";

import React, { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Copy, Check, ChevronRight, Eye, ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useHomeStore, Blog } from "@/store/homeStore";
import OfferCountdown from "@/components/courses/OfferCountdown";

import LeadCaptureModal from "@/components/modals/LeadCaptureModal";
import PlacementModule from "@/components/home/PlacementModule";

// ─── Categories Configuration (for matching category breadcrumbs) ───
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

function safeMatchKeyword(text: string, kw: string): boolean {
    if (!text || !kw) return false;
    const lowerText = text.toLowerCase();
    const lowerKw = kw.toLowerCase();

    if (/[^a-z0-9]/i.test(lowerKw)) {
        return lowerText.includes(lowerKw);
    }

    if (lowerKw.length <= 3) {
        return new RegExp(`\\b${lowerKw}\\b`, 'i').test(lowerText);
    }

    return lowerText.includes(lowerKw);
}

function getBlogCategoryName(blog: any, categories: any[] = []): string {
    if (!blog) return "Others";

    // 1. Direct Category object or string from DB
    if (blog.category) {
        const catTitle = typeof blog.category === 'object' ? (blog.category.title || blog.category.name) : blog.category;
        if (catTitle && typeof catTitle === 'string') {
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

    // 2. Direct categoryName or category_name from backend
    const directCatName = blog.categoryName || blog.category_name;
    if (directCatName && typeof directCatName === 'string') {
        const dbCatClean = directCatName.toLowerCase().trim();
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
        return directCatName;
    }

    // 3. Category ID lookup in DB categories
    const catId = blog.categoryId || blog.category_id;
    if (catId && categories && categories.length > 0) {
        const found = categories.find((c: any) => String(c.id) === String(catId));
        if (found) {
            const foundTitle = found.title || found.name;
            if (foundTitle) {
                const titleClean = foundTitle.toLowerCase().trim();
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
                return foundTitle;
            }
        }
    }

    const title = (blog.title || "").toLowerCase();
    const keywords = (blog.keywords || "").toLowerCase();
    const titleCombined = `${title} ${keywords}`;

    // 4. Prioritize Title & Keywords match
    for (const cat of CATEGORIES) {
        if (cat.keywords.some(kw => safeMatchKeyword(titleCombined, kw))) {
            return cat.name;
        }
    }

    // 5. Fallback: Search the content body
    const contentText = (blog.content || "").toLowerCase().substring(0, 1000);
    for (const cat of CATEGORIES) {
        if (cat.keywords.some(kw => safeMatchKeyword(contentText, kw))) {
            return cat.name;
        }
    }

    return "Others"; // fallback
}

interface Props {
    slug: string;
    type: "blog" | "tutorial" | "interview-question";
    initialPost?: any;
}

interface TocItem {
    id: string;
    text: string;
    level: number;
}

function cleanHeadingText(text: string): string {
    return text
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/&apos;/gi, "'")
        .replace(/&[a-z0-9#]+;/gi, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

function isSignOffOrDecor(text: string): boolean {
    const normalized = text.toLowerCase().replace(/[^a-z0-9]/g, ' ').trim();
    const signOffKeywords = [
        'best of luck',
        'good luck',
        'all the best',
        'happy learning',
        'thank you',
        'thanks for reading',
        'wish you',
    ];
    if (signOffKeywords.some(kw => normalized.includes(kw))) {
        return true;
    }
    const lettersOrDigits = text.replace(/[^a-zA-Z0-9]/g, '');
    return lettersOrDigits.length === 0;
}

function isQuestionOrHeadingPattern(cleanText: string): boolean {
    const trimmed = cleanText.trim();
    if (!trimmed || trimmed.length > 200) return false;
    if (isSignOffOrDecor(trimmed)) return false;

    // Matches patterns like: 1)., 1., Q1, Q1., Question 1, 1), 1:
    const startsWithNumberOrQ = /^\s*(\d+[\.\)]|Q\d+|Q\s*[\.\d]|Question\s*\d+|\d+\s*[-:]|Q\s*[:-])/i.test(trimmed);
    if (startsWithNumberOrQ) return true;

    // Matches question mark ending
    if (trimmed.endsWith('?')) return true;

    return false;
}

function parseContentAndToc(content: string) {
    if (!content) return { processedContent: "", toc: [] as TocItem[] };

    const tocList: TocItem[] = [];
    let idx = 0;

    // 1. Check for standard HTML h2-h3 heading tags first
    const hMatchList = [...content.matchAll(/<(h[2-3])([^>]*)>([\s\S]*?)<\/\1>/gi)];
    const validHHeadings = hMatchList.filter(h => {
        const cleanText = cleanHeadingText(h[3]);
        return cleanText && !isSignOffOrDecor(cleanText);
    });

    let processed = content;

    if (validHHeadings.length > 0) {
        processed = content.replace(/<(h[2-3])([^>]*)>([\s\S]*?)<\/\1>/gi, (match, tag, attrs, text) => {
            const id = `heading-${idx++}`;
            const level = parseInt(tag.substring(1), 10);
            const cleanText = cleanHeadingText(text);
            if (cleanText && !isSignOffOrDecor(cleanText)) {
                tocList.push({ id, text: cleanText, level });
            }
            if (/id=["']/i.test(attrs)) return match;
            return `<${tag}${attrs} id="${id}" class="scroll-mt-20">${text}</${tag}>`;
        });
    } else {
        // 2. Fallback for Interview Questions / Tutorials using <p><strong>1). Question?</strong></p> or bare <strong>1. Question?</strong>
        const matchedSet = new Set<string>();

        // Match <p><strong>Question?</strong></p>
        processed = content.replace(/<p([^>]*)>\s*<(strong|b)([^>]*)>([\s\S]*?)<\/\2>\s*<\/p>/gi, (match, pAttrs, bTag, bAttrs, text) => {
            if (/<a\b/i.test(text) || /href=/i.test(bAttrs)) return match;
            const cleanText = cleanHeadingText(text);
            if (isQuestionOrHeadingPattern(cleanText)) {
                const id = `heading-${idx++}`;
                tocList.push({ id, text: cleanText, level: 2 });
                matchedSet.add(cleanText);
                return `<p${pAttrs} id="${id}" class="scroll-mt-20"><${bTag}${bAttrs}>${text}</${bTag}></p>`;
            }
            return match;
        });

        // Match bare <strong>Question?</strong> outside <p> (skipping inline link <a> tags)
        processed = processed.replace(/(?<!<a[^>]*>)[\r\n\s]*<(strong|b)([^>]*)>([\s\S]*?)<\/\1>/gi, (match, tag, attrs, text) => {
            if (/<a\b/i.test(text) || /href=/i.test(attrs)) return match;
            const cleanText = cleanHeadingText(text);
            if (!matchedSet.has(cleanText) && isQuestionOrHeadingPattern(cleanText)) {
                const id = `heading-${idx++}`;
                tocList.push({ id, text: cleanText, level: 2 });
                matchedSet.add(cleanText);
                return `<${tag}${attrs} id="${id}" class="scroll-mt-20">${text}</${tag}>`;
            }
            return match;
        });
    }

    processed = processed.replace(/href=["'](?!https?:\/\/|\/|#|mailto:|tel:)([^"']+)["']/gi, 'href="/$1"');

    // Keep h2 section headings and h3 subheadings (levels <= 3)
    const filteredToc = tocList.filter(item => item.level <= 3);

    return { processedContent: processed, toc: filteredToc };
}

export default function ResourceDetail({ slug, type, initialPost }: Props) {
    const fetchResourceBySlug = useHomeStore((s) => s.fetchResourceBySlug);
    const router = useRouter();
    const globalOffer = useHomeStore((s) => s.globalOffer);
    const fetchGlobalOffer = useHomeStore((s) => s.fetchGlobalOffer);
    const fetchAll = useHomeStore((s) => s.fetchAll);
    const categories = useHomeStore((s) => s.categories);
    const fetchCategories = useHomeStore((s) => s.fetchCategories);

    useEffect(() => {
        if (!globalOffer) {
            if (fetchGlobalOffer) fetchGlobalOffer();
            fetchAll();
        }
    }, [globalOffer, fetchGlobalOffer, fetchAll]);

    useEffect(() => {
        if (!categories || categories.length === 0) {
            fetchCategories();
        }
    }, [categories, fetchCategories]);

    const activeOffer = (() => {
        const now = new Date();
        now.setHours(0, 0, 0, 0);

        // Fallback target: 2 days ahead at 23:59:59 so the countdown timer always has an active duration
        const fallbackTarget = new Date();
        fallbackTarget.setDate(fallbackTarget.getDate() + 2);
        fallbackTarget.setHours(23, 59, 59, 999);
        const fallbackToDate = fallbackTarget.toISOString();

        if (globalOffer) {
            const start = globalOffer.fromDate ? new Date(globalOffer.fromDate) : null;
            if (start) start.setHours(0, 0, 0, 0);
            const end = globalOffer.toDate ? new Date(globalOffer.toDate) : null;
            if (end) end.setHours(23, 59, 59, 999);

            const isStarted = !start || isNaN(start.getTime()) || now >= start;
            const isNotExpired = !end || isNaN(end.getTime()) || now <= end;

            if (isStarted && isNotExpired) {
                const discount = Number(globalOffer.price || globalOffer.discountPercentage || 0);
                return {
                    discountPercentage: discount > 0 ? discount : 20,
                    message: globalOffer.message || "LIMITED PERIOD OFFER",
                    toDate: globalOffer.toDate || fallbackToDate
                };
            }
        }

        // Guaranteed fallback so the offer card is ALWAYS shown every time
        return {
            discountPercentage: 20,
            message: "LIMITED PERIOD OFFER - FLAT 20% OFF",
            toDate: fallbackToDate
        };
    })();

    const [post, setPost] = useState<any>(initialPost || null);
    const [loading, setLoading] = useState(!initialPost);
    const [copied, setCopied] = useState(false);
    const [isBookDemoOpen, setIsBookDemoOpen] = useState(false);

    useEffect(() => {
        if (initialPost) {
            setPost(initialPost);
            setLoading(false);
        }
    }, [initialPost]);

    // Cross-tab instant auto-refresh when admin publishes or edits content
    useEffect(() => {
        const handleStorageChange = (e: StorageEvent) => {
            if (e.key === 'onlineitguru_cache_bust') {
                router.refresh();
            }
        };
        window.addEventListener('storage', handleStorageChange);
        return () => window.removeEventListener('storage', handleStorageChange);
    }, [router]);

    // Recommended items fetch & store state
    const blogs = useHomeStore((s) => s.blogs);
    const tutorials = useHomeStore((s) => s.tutorials);
    const interviewQuestions = useHomeStore((s) => s.interviewQuestions);
    const fetchBlogs = useHomeStore((s) => s.fetchBlogs);
    const fetchTutorials = useHomeStore((s) => s.fetchTutorials);
    const fetchInterviewQuestions = useHomeStore((s) => s.fetchInterviewQuestions);

    const [sliderIndex, setSliderIndex] = useState(0);

    useEffect(() => {
        if (type === "blog" && blogs.length === 0) {
            fetchBlogs();
        } else if (type === "tutorial" && tutorials.length === 0) {
            fetchTutorials();
        } else if (type === "interview-question" && interviewQuestions.length === 0) {
            fetchInterviewQuestions();
        }
    }, [type, blogs.length, tutorials.length, interviewQuestions.length]);

    const getRecommendedItems = () => {
        const list = type === "blog" ? blogs : type === "tutorial" ? tutorials : interviewQuestions;
        const otherItems = list.filter((item: any) => item.slug !== slug);
        if (otherItems.length === 0) return [];

        const currentTitle = (post?.title || slug.replace(/-/g, ' ')).toLowerCase();
        const stopWords = new Set([
            'interview', 'questions', 'answers', 'tutorial', 'tutorials',
            'course', 'training', 'online', 'with', 'and', 'for', 'the',
            'guide', 'basics', 'introduction', 'what', 'how', 'in', 'to',
            'overview', 'getting', 'started', 'fundamentals', 'advanced',
            'complete', 'architecture', 'features', 'definition', 'components',
            'types', 'examples', 'using'
        ]);

        const knownTechs = [
            'salesforce', 'aws', 'selenium', 'devops', 'azure', 'python',
            'java', 'docker', 'kubernetes', 'pega', 'servicenow', 'workday',
            'sql', 'tableau', 'power bi', 'informatica', 'big data', 'cyber security',
            'cyber', 'security', 'qtp', 'etl', 'cognos', 'javascript', 'angular',
            'react', 'node', 'ruby on rails', 'rails', 'ruby', 'linux', 'maven', 'itil', 'sap', 'hadoop',
            'mulesoft', 'testing', 'analytics', 'php', 'django', 'flask', 'laravel', 'spring', 'c#', 'dotnet'
        ];

        // 1. Identify primary technology key
        let matchedTech = knownTechs.find(tech => safeMatchKeyword(currentTitle, tech));
        const subjectWords = currentTitle
            .replace(/[^a-z0-9\s]/g, ' ')
            .split(/\s+/)
            .filter((w: string) => w.length >= 2 && !stopWords.has(w));

        if (!matchedTech && subjectWords.length > 0) {
            matchedTech = subjectWords[0];
        }

        // Collect items ensuring unique order
        const result: any[] = [];
        const addedIds = new Set<string>();

        const addItem = (item: any) => {
            const id = item.id || item.slug;
            if (id && !addedIds.has(id)) {
                addedIds.add(id);
                result.push(item);
            }
        };

        // 1. Filter items strictly matching technology/subject
        const strictMatches = otherItems.filter((item: any) => {
            const itemTitle = (item.title || '').toLowerCase();
            if (matchedTech) {
                if (itemTitle.includes(matchedTech)) return true;
                if (matchedTech === 'devops' && ['docker', 'kubernetes', 'jenkins', 'linux', 'maven', 'aws'].some(k => itemTitle.includes(k))) return true;
                if (matchedTech === 'aws' && ['ec2', 's3', 'vpc', 'iam', 'route 53', 'cloudwatch', 'lambda', 'rds'].some(k => itemTitle.includes(k))) return true;
                return false;
            }
            return subjectWords.some((w: string) => itemTitle.includes(w));
        });

        strictMatches.forEach(addItem);

        // 2. Category match fallback / top-up if less than 4 items
        if (result.length < 4) {
            const currentCatId = post?.categoryId || (typeof post?.category === 'object' ? post?.category?.id : post?.category);
            const currentCatSlug = typeof post?.category === 'object' ? post?.category?.slug : (post?.categorySlug || '');
            const currentCatTitle = typeof post?.category === 'object' ? post?.category?.title : (typeof post?.category === 'string' ? post?.category : '');
            const calculatedCategory = getBlogCategoryName(post || { title: currentTitle }, categories);

            const categoryMatches = otherItems.filter((item: any) => {
                const itemCatId = item.categoryId || (typeof item.category === 'object' ? item.category?.id : item.category);
                const itemCatSlug = typeof item.category === 'object' ? item.category?.slug : (item.categorySlug || '');
                const itemCatTitle = typeof item.category === 'object' ? item.category?.title : (typeof item.category === 'string' ? item.category : '');
                const itemCalculatedCat = getBlogCategoryName(item, categories);

                return (
                    (currentCatId && itemCatId && String(currentCatId) === String(itemCatId)) ||
                    (currentCatSlug && itemCatSlug && currentCatSlug.toLowerCase() === itemCatSlug.toLowerCase()) ||
                    (currentCatTitle && itemCatTitle && currentCatTitle.toLowerCase() === itemCatTitle.toLowerCase()) ||
                    (calculatedCategory && itemCalculatedCat && calculatedCategory.toLowerCase() === itemCalculatedCat.toLowerCase())
                );
            });

            categoryMatches.forEach(addItem);
        }

        // 3. Fallback top-up from general list to ensure at least 4 items are displayed
        if (result.length < 4) {
            otherItems.forEach(addItem);
        }

        return result;
    };

    const recommendedItems = getRecommendedItems();

    useEffect(() => {
        if (!post || post.slug !== slug) {
            const load = async () => {
                const data = await fetchResourceBySlug(type === 'blog' ? 'blogs' : type + 's', slug);
                setPost(data);
                if (data) {
                    useHomeStore.setState({
                        activeResource: {
                            title: data.title,
                            type: type,
                            slug: slug,
                            category: getBlogCategoryName(data, categories)
                        }
                    });
                }
                setLoading(false);
                setSliderIndex(0);
            };
            load();
        } else if (post) {
            useHomeStore.setState({
                activeResource: {
                    title: post.title,
                    type: type,
                    slug: slug,
                    category: getBlogCategoryName(post, categories)
                }
            });
            setLoading(false);
        }
        return () => {
            useHomeStore.setState({ activeResource: null });
        };
    }, [slug, type, fetchResourceBySlug, initialPost]);

    const { processedContent, toc } = parseContentAndToc(post?.content || "");

    const copyToClipboard = () => {
        navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    if (loading && !post) {
        return (
            <div className="min-h-screen pt-40 sm:pt-44 flex justify-center bg-slate-50">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
            </div>
        );
    }


    if (!post) {
        return (
            <div className="min-h-screen pt-40 sm:pt-44 text-center bg-slate-50">
                <h1 className="text-2xl font-bold">Resource not found</h1>
                <Link href={`/${type === 'blog' ? 'blog' : type + 's'}`} className="text-indigo-600 hover:underline mt-4 inline-block">
                    Back to list
                </Link>
            </div>
        );
    }

    const categoryName = getBlogCategoryName(post, categories);

    return (
        <main className="min-h-screen pt-32 sm:pt-34 lg:pt-36 pb-0 bg-slate-50 w-full">
            {/* ── Breadcrumbs Navigation Bar ── */}
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mb-6 w-full">
                <nav className="flex flex-wrap items-center gap-y-1.5 gap-x-2 text-xs font-semibold text-slate-500">
                    <Link href="/" className="hover:text-indigo-600 transition-colors">Home</Link>
                    <ChevronRight className="h-3 w-3 text-slate-400" />
                    <Link
                        href={type === 'blog' ? '/blog' : type === 'tutorial' ? '/tutorials' : '/interview-questions'}
                        className="hover:text-indigo-600 transition-colors capitalize"
                    >
                        {type === 'blog' ? 'Resources' : type.replace('-', ' ') + 's'}
                    </Link>
                    <ChevronRight className="h-3 w-3 text-slate-400" />
                    <span className="text-slate-400 truncate max-w-[200px] sm:max-w-none">{categoryName}</span>
                    <ChevronRight className="h-3 w-3 text-slate-400 animate-pulse" />
                    <span className="text-slate-900 font-bold truncate max-w-[200px] sm:max-w-none">{post.title}</span>
                </nav>
            </div>

            {/* ── Two Column Layout ── */}
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex gap-8 items-start mb-16 md:mb-20">

                {/* 1. Left Column: Sticky Sidebar with Offer and Table of Contents */}
                <aside className="w-72 flex-shrink-0 hidden xl:flex flex-col gap-6 sticky top-36 lg:top-40 z-20">
                    {/* Highlighted Offer Countdown Timer Card (Only when active offer exists) */}
                    {activeOffer && activeOffer.discountPercentage > 0 && (
                        <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4 text-slate-800 relative overflow-hidden">
                            <div className="space-y-2 text-center relative z-10">
                                <h5 className="text-[13px] font-bold uppercase tracking-wide text-[#7c3aed] text-center font-inter leading-snug px-1">
                                    {activeOffer.message}
                                </h5>
                            </div>
                            {activeOffer.toDate && (
                                <OfferCountdown toDate={activeOffer.toDate} variant="purple" />
                            )}
                            <Button
                                className="w-full bg-[#3b82f6] hover:bg-[#2563eb] text-white font-bold py-3.5 rounded-full shadow-lg shadow-blue-500/20 border-0 active:scale-95 transition-all cursor-pointer text-sm font-inter"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsBookDemoOpen(true);
                                }}
                            >
                                Get Offer
                            </Button>
                        </div>
                    )}

                    {/* Table of Contents */}
                    {toc.length > 0 && (
                        <div className="bg-white border border-slate-200/60 rounded-2xl p-5 shadow-sm">
                            <h3 className="text-sm font-bold text-slate-950 mb-4 border-b border-slate-100 pb-2">
                                Table of Contents
                            </h3>
                            <nav className="space-y-2.5">
                                {toc.map((item) => (
                                    <button
                                        key={item.id}
                                        onClick={() => {
                                            const el = document.getElementById(item.id);
                                            if (el) {
                                                const headerEl = document.getElementById('fixed-header-bar');
                                                const headerHeight = headerEl ? headerEl.getBoundingClientRect().height : 120;
                                                const yOffset = -(headerHeight + 20);
                                                const y = el.getBoundingClientRect().top + window.pageYOffset + yOffset;
                                                window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
                                            }
                                        }}
                                        className={
                                            type === 'tutorial' || type === 'interview-question'
                                                // Tutorials/Interview Questions: always flush-left, flat list —
                                                // no per-heading-level indentation.
                                                ? "block text-left text-[13px] leading-relaxed transition-colors font-medium text-slate-700 hover:text-indigo-600 cursor-pointer"
                                                : `block text-left text-[13px] leading-relaxed transition-colors font-medium cursor-pointer ${item.level === 3
                                                    ? "pl-4 text-slate-500 hover:text-indigo-600"
                                                    : item.level === 4
                                                        ? "pl-6 text-slate-400 hover:text-indigo-600 text-xs"
                                                        : item.level >= 5
                                                            ? "pl-8 text-slate-400 hover:text-indigo-600 text-xs font-normal"
                                                            : "text-slate-700 hover:text-indigo-600"
                                                }`
                                        }
                                    >
                                        {item.text}
                                    </button>
                                ))}
                            </nav>
                        </div>
                    )}
                </aside>

                {/* 2. Main Column: Details & Content */}
                <div className="flex-1 min-w-0 w-full space-y-12">
                    {/* Mobile Offer Countdown Card (Only when active offer exists) */}
                    {activeOffer && activeOffer.discountPercentage > 0 && (
                        <div className="xl:hidden bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4 text-slate-800 relative overflow-hidden">
                            <div className="space-y-2 text-center relative z-10">
                                <h5 className="text-[13px] font-bold uppercase tracking-wide text-[#7c3aed] text-center font-inter leading-snug px-1">
                                    {activeOffer.message}
                                </h5>
                            </div>
                            {activeOffer.toDate && (
                                <OfferCountdown toDate={activeOffer.toDate} variant="purple" />
                            )}
                            <Button
                                className="w-full bg-[#3b82f6] hover:bg-[#2563eb] text-white font-bold py-3.5 rounded-full shadow-lg shadow-blue-500/20 border-0 active:scale-95 transition-all cursor-pointer text-sm font-inter"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setIsBookDemoOpen(true);
                                }}
                            >
                                Get Offer
                            </Button>
                        </div>
                    )}

                    <article className="bg-white border border-slate-200/60 rounded-2xl p-4 sm:p-10 shadow-sm overflow-hidden w-full">

                        {/* Header */}
                        <div className="space-y-4 mb-6">
                            <Badge className="bg-indigo-50 text-indigo-700 hover:bg-indigo-50 border border-indigo-200/60 font-bold text-xs uppercase px-3 py-1">
                                {categoryName}
                            </Badge>
                            <h1 className="text-2xl sm:text-4xl font-bold font-inter text-slate-950 leading-snug">
                                {post.title}
                            </h1>

                            {/* Meta row */}
                            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100 text-sm">
                                <div className="flex items-center gap-3">
                                    <div>
                                        <p className="text-xs text-slate-400 font-semibold">
                                            Last updated on {post.publishedAt && !isNaN(new Date(post.publishedAt).getTime())
                                                ? new Date(post.publishedAt).toLocaleDateString("en-US", {
                                                    month: "short",
                                                    day: "numeric",
                                                    year: "numeric"
                                                })
                                                : "Jun 15, 2020"}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-6">
                                    {/* Share / Copy */}
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-slate-500">Copy Link:</span>
                                        <button
                                            onClick={copyToClipboard}
                                            title="Copy Link"
                                            className="h-8 w-8 rounded-lg hover:bg-slate-100 flex items-center justify-center text-slate-500 hover:text-indigo-600 transition-colors border border-slate-150 cursor-pointer"
                                        >
                                            {copied ? <Check className="h-4 w-4 text-green-600" /> : <Copy className="h-4 w-4" />}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Feature Image */}
                        <div className="relative aspect-video rounded-2xl overflow-hidden mb-8 bg-slate-100 border border-slate-200/60 w-full">
                            <img
                                src={post.featureImage || "https://images.unsplash.com/photo-1486312338219-ce68d2c6f44d?w=800&q=80"}
                                alt={post.title}
                                width={800}
                                height={450}
                                loading="eager"
                                fetchPriority="high"
                                className="w-full h-full object-cover"
                            />
                        </div>

                        {/* Content HTML */}
                        <div
                            className="prose prose-slate max-w-none text-slate-700 leading-relaxed font-inter 
                                   prose-headings:font-inter prose-headings:text-slate-900 prose-headings:font-bold prose-headings:scroll-mt-48
                                   prose-h2:text-2xl prose-h2:mt-8 prose-h2:mb-4
                                   prose-p:mb-5 prose-p:leading-8 prose-a:text-blue-600 prose-a:font-semibold prose-a:no-underline hover:prose-a:underline
                                   prose-ul:list-disc prose-ul:pl-6 prose-ul:mb-5 prose-li:mb-2"
                            dangerouslySetInnerHTML={{ __html: processedContent || "<p><i>Content loading...</i></p>" }}
                        />
                    </article>

                    {/* ── Recommended Reads Section (Aligned with article content) ── */}
                    {recommendedItems.length > 0 && (
                        <div className="mt-12 space-y-8">
                            <h2 className="text-3xl font-bold font-inter text-slate-900 tracking-tight">
                                {type === 'blog'
                                    ? 'Recommended Reads'
                                    : type === 'tutorial'
                                        ? 'Related Tutorials'
                                        : 'Related Interview Questions'}
                            </h2>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {recommendedItems.slice(sliderIndex, sliderIndex + 3).map((item: any) => {
                                    // Format published date
                                    const formattedDate = item.publishedAt && !isNaN(new Date(item.publishedAt).getTime())
                                        ? new Date(item.publishedAt).toLocaleDateString("en-US", {
                                            day: "numeric",
                                            month: "short",
                                            year: "numeric",
                                        })
                                        : "Jun 15, 2020";

                                    // Simulate views based on title characters code sum or simple function if views aren't in data
                                    const simulatedViews = (item.title.length * 9723) % 450000 + 12450;

                                    const itemLink = type === 'blog' ? `/blog/${item.slug}` : type === 'tutorial' ? `/tutorials/${item.slug}` : `/interview-questions/${item.slug}`;

                                    return (
                                        <Link
                                            key={item.id}
                                            href={itemLink}
                                            className="bg-white border border-slate-100 hover:border-indigo-100 hover:shadow-lg transition-all duration-300 rounded-2xl p-6 flex flex-col justify-between h-56 shadow-[0_4px_25px_-5px_rgba(0,0,0,0.02)] group cursor-pointer"
                                        >
                                            <h3 className="font-bold text-slate-800 text-[14px] leading-snug line-clamp-3 group-hover:text-indigo-600 transition-colors">
                                                {item.title}
                                            </h3>
                                            <div className="space-y-2.5">
                                                <div className="flex items-center gap-1.5 text-slate-400">
                                                    <Eye className="h-4 w-4" />
                                                    <span className="text-xs font-semibold">{simulatedViews.toLocaleString()}</span>
                                                </div>
                                                <p className="text-xs font-bold text-slate-400">{formattedDate}</p>
                                            </div>
                                        </Link>
                                    );
                                })}
                            </div>

                            {/* Slider Navigation controls */}
                            {recommendedItems.length > 3 && (
                                <div className="flex items-center justify-center gap-6 pt-4">
                                    <button
                                        onClick={() => setSliderIndex(prev => Math.max(0, prev - 1))}
                                        disabled={sliderIndex === 0}
                                        className={`p-2 transition-all cursor-pointer ${sliderIndex === 0
                                                ? "text-slate-200 cursor-not-allowed"
                                                : "text-[#2563eb] hover:scale-105 active:scale-95"
                                            }`}
                                        aria-label="Previous page"
                                    >
                                        <ArrowLeft className="h-6 w-6 stroke-[2.5px]" />
                                    </button>

                                    {/* Progress Bar indicator */}
                                    <div className="w-24 h-1.5 bg-slate-200 rounded-full relative overflow-hidden">
                                        <div
                                            className="h-full bg-[#2563eb] rounded-full absolute top-0 transition-all duration-300"
                                            style={{
                                                width: `${(3 / recommendedItems.length) * 100}%`,
                                                left: `${(sliderIndex / recommendedItems.length) * 100}%`
                                            }}
                                        />
                                    </div>

                                    <button
                                        onClick={() => setSliderIndex(prev => Math.min(recommendedItems.length - 3, prev + 1))}
                                        disabled={sliderIndex >= recommendedItems.length - 3}
                                        className={`p-2 transition-all cursor-pointer ${sliderIndex >= recommendedItems.length - 3
                                                ? "text-slate-200 cursor-not-allowed"
                                                : "text-[#2563eb] hover:scale-105 active:scale-95"
                                            }`}
                                        aria-label="Next page"
                                    >
                                        <ArrowRight className="h-6 w-6 stroke-[2.5px]" />
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <LeadCaptureModal
                isOpen={isBookDemoOpen}
                onOpenChange={setIsBookDemoOpen}
                title="Get Offer"
                subtitle="Fill out the form and our team will get in touch with you shortly"
                buttonText="Get Offer"
                source={`get_offer_${type}`}
            />
            <PlacementModule theme="light" />
        </main>
    );
}