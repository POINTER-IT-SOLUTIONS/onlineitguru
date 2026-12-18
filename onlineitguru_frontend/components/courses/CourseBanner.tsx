
"use client";

import { Star, Award, Clock, Download, Laptop, Users, Play, Home, ChevronRight, Video, Smartphone, MonitorCloud, Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CourseDetail, useHomeStore } from "@/store/homeStore";
import Link from "next/link";
import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import EnrollModal from "./EnrollModal";
import LeadCaptureModal from "@/components/modals/LeadCaptureModal";
import { useAdminStore } from "@/store/adminStore";

import OfferCountdown from "./OfferCountdown";
import { extractLinkedinPhotoClient } from "@/lib/extractLinkedinPhoto";

function formatHeroBatchDate(dateStr: string) {
    if (!dateStr) return "Date TBA";
    try {
        const date = new Date(dateStr);
        if (!isNaN(date.getTime())) {
            return date.toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
            });
        }
    } catch {}
    return dateStr;
}

interface CourseBannerProps {
    course: CourseDetail;
}

function getYouTubeId(urlOrId: string | null | undefined): string | null {
    if (!urlOrId) return null;
    const trimmed = urlOrId.trim();
    if (!trimmed.includes("/") && !trimmed.includes("?")) {
        return trimmed;
    }
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = trimmed.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
}

function BannerAvatarItem({
    avatarUrl,
    profileUrl,
    name,
    className,
    style
}: {
    avatarUrl?: string | null;
    profileUrl?: string | null;
    name?: string;
    className?: string;
    style?: React.CSSProperties;
}) {
    const [imgSrc, setImgSrc] = useState<string | null>(avatarUrl || null);
    const [hasAttempted, setHasAttempted] = useState(false);

    // Sync imgSrc if avatarUrl changes
    useEffect(() => {
        setImgSrc(avatarUrl || null);
        setHasAttempted(false);
    }, [avatarUrl]);

    const displayName = (name || "Learner").trim();
    const initials = displayName
        .split(/\s+/)
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "L";

    // Auto-fetch profile photo from LinkedIn if not provided
    useEffect(() => {
        if (!imgSrc && profileUrl && profileUrl.includes("linkedin.com/in/") && !hasAttempted) {
            setHasAttempted(true);
            extractLinkedinPhotoClient(profileUrl)
                .then((photo) => {
                    if (photo) {
                        setImgSrc(photo);
                    }
                })
                .catch(() => {});
        }
    }, [imgSrc, profileUrl, hasAttempted]);

    const handleError = () => {
        if (!hasAttempted && profileUrl && profileUrl.includes("linkedin.com/in/")) {
            setHasAttempted(true);
            extractLinkedinPhotoClient(profileUrl)
                .then((photo) => {
                    if (photo) {
                        setImgSrc(photo);
                    } else {
                        setImgSrc(null);
                    }
                })
                .catch(() => {
                    setImgSrc(null);
                });
        } else {
            setImgSrc(null);
        }
    };

    if (imgSrc) {
        return (
            <img
                src={imgSrc}
                alt={displayName}
                onError={handleError}
                className={className}
                style={style}
            />
        );
    }

    return (
        <div
            className={`${className} bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white text-[10px] font-bold select-none`}
            style={style}
        >
            {initials}
        </div>
    );
}

export default function CourseBanner({ course }: CourseBannerProps) {
    const router = useRouter();
    const [showDemo, setShowDemo] = useState(false);
    const [showEnroll, setShowEnroll] = useState(false);
    const [isFreeTrialOpen, setIsFreeTrialOpen] = useState(false);
    const [isHeroDemoOpen, setIsHeroDemoOpen] = useState(false);
    const [apiBatches, setApiBatches] = useState<any[]>([]);

    // Stats mapping from API data
    const stats = [
        { icon: Clock, value: course.duration || "40+", label: "Hours" },
        { icon: Laptop, value: course.assignments ? `${course.assignments}` : "18", label: "Hands-on labs" },
        { icon: MonitorCloud, value: course.liveProjects ? `${course.liveProjects}` : "2", label: "Hands-on Projects" },
    ];

    const globalOffer = useHomeStore((s) => s.globalOffer);
    const courseReviewStats = useHomeStore((s) => s.courseReviewStats);
    const fetchCourseReviewStats = useHomeStore((s) => s.fetchCourseReviewStats);
    const fetchPublicBatches = useAdminStore((s) => s.fetchPublicBatches);

    useEffect(() => {
        fetchCourseReviewStats();
    }, [fetchCourseReviewStats]);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const items = await fetchPublicBatches(100);
                if (cancelled || !items?.length) return;
                const relevant = items
                    .filter((b: any) => b.courseId === course.id || !b.courseId)
                    .sort((a: any, b: any) => {
                        if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
                        return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
                    });
                setApiBatches(relevant);
            } catch {
                // Keep hero usable without batches
            }
        })();
        return () => {
            cancelled = true;
        };
    }, [course.id, fetchPublicBatches]);

    const heroCohort = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const upcoming = [...apiBatches]
            .filter((b: any) => {
                if (!b?.startDate || b.isActive === false) return false;
                const batchDate = new Date(b.startDate);
                if (isNaN(batchDate.getTime())) return false;
                batchDate.setHours(0, 0, 0, 0);
                // Include today's cohort so evening start times still show
                return batchDate.getTime() >= today.getTime();
            })
            .sort(
                (a: any, b: any) =>
                    new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
            )[0];
        if (!upcoming) return null;
        let timingStr = upcoming.timing || "";
        if (timingStr && !/IST/i.test(timingStr)) {
            timingStr = `${timingStr} (IST)`;
        }
        return {
            date: formatHeroBatchDate(upcoming.startDate),
            time: timingStr || "Timings TBA",
            weekLabel: upcoming.name || "Weekend",
        };
    }, [apiBatches]);

    const effectiveGlobalOffer = (course as any)?.globalOffer || globalOffer;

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
                    message: courseOffer.message || "LIMITED PERIOD OFFER",
                    toDate: courseOffer.toDate
                };
            }
        }

        if (effectiveGlobalOffer) {
            const start = new Date(effectiveGlobalOffer.fromDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(effectiveGlobalOffer.toDate);
            end.setHours(23, 59, 59, 999);
            if (now >= start && now <= end) {
                return {
                    discountPercentage: Number(effectiveGlobalOffer.price || effectiveGlobalOffer.discountPercentage || 0),
                    message: effectiveGlobalOffer.message || "LIMITED PERIOD OFFER",
                    toDate: effectiveGlobalOffer.toDate
                };
            }
        }
        return null;
    })();

    const originalSelfPaced = Number(course.price || (course as any).selfPacedPrice || 0);
    const selfPacedDiscounted = activeOffer && activeOffer.discountPercentage > 0
        ? Math.round(originalSelfPaced * (1 - activeOffer.discountPercentage / 100))
        : originalSelfPaced;

    const hasDiscount = activeOffer !== null && (activeOffer?.discountPercentage || 0) > 0;

    const displayPrice = selfPacedDiscounted.toLocaleString("en-IN");
    const originalPriceStr = originalSelfPaced.toLocaleString("en-IN");
    const discountPercent = activeOffer ? activeOffer.discountPercentage : 0;

    return (
        <section className="relative bg-indigo-50 text-slate-900 pt-28 md:pt-32 pb-6 lg:pb-8 overflow-x-hidden">

            {/* ── Diagonal Dark Background Shape — tablet/desktop (lg+) ── */}
            <div
                aria-hidden="true"
                className="hidden lg:block absolute inset-0 pointer-events-none"
                style={{
                    zIndex: 0,
                    backgroundColor: "#0f172a",
                    clipPath: "polygon(70% 0%, 100% 0%, 100% 100%, 58% 100%)",
                }}
            />

            <div className="mx-auto max-w-7xl px-6 lg:px-8 relative z-10">
                {/* Breadcrumb */}
                <nav className="flex items-center gap-1.5 text-xs text-slate-500 flex-wrap mt-[10px] mb-2">
                    <Link href="/" className="hover:text-slate-900 transition-colors flex items-center gap-1">
                        <Home className="h-3 w-3" /> Home
                    </Link>
                    <ChevronRight className="h-3 w-3" />
                    <Link href="/courses" className="hover:text-slate-900 transition-colors">Courses</Link>
                    <ChevronRight className="h-3 w-3" />
                    <span className="text-slate-700 line-clamp-1 max-w-xs">{course.title}</span>
                </nav>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
                    {/* ─── Left: Course Info ─── */}
                    <div className="lg:col-span-2 space-y-2.5">
                        {/* Badges */}
                        <div className="flex flex-wrap gap-2">
                            <Badge className="bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1">
                                {course.category?.title || "Technology"}
                            </Badge>
                        </div>

                        {/* Title */}
                        <h1 className="text-2xl sm:text-2xl lg:text-3xl xl:text-[2.35rem] font-bold tracking-tight font-inter leading-tight text-slate-900 max-w-full break-words">
                            {course.title}
                        </h1>

                        {/* Description */}
                        <p className="text-sm sm:text-base text-slate-600 leading-5 sm:leading-6 max-w-full font-medium break-words">
                            {course.subtitle || course.description?.substring(0, 160) + "..."}
                        </p>
                        {(() => {
                            const approvedReviews = (course.reviews || []).filter((r: any) => (r.status || '').toLowerCase() === 'approved');
                            const totalRatingSum = approvedReviews.reduce((sum: number, r: any) => sum + (parseFloat(r.rating) || 0), 0);
                            const stats = courseReviewStats[course.id] || (course.slug ? courseReviewStats[course.slug] : null) || (course.title ? courseReviewStats[course.title.toLowerCase().trim()] : null);
                            const courseRatingNum = parseFloat(String(course.rating));

                            // Real user-submitted ratings take priority over static admin course rating
                            const avgRatingVal = approvedReviews.length > 0
                                ? (totalRatingSum / approvedReviews.length)
                                : (stats && stats.totalReviews > 0 && stats.avgRating > 0
                                    ? stats.avgRating
                                    : (!isNaN(courseRatingNum) && courseRatingNum > 0 ? courseRatingNum : 4.8));
                            const avgRatingFormatted = avgRatingVal.toFixed(1);

                            const totalReviewsCount = stats && stats.totalReviews > 0
                                ? Math.max(stats.totalReviews, approvedReviews.length)
                                : (approvedReviews.length > 0 ? approvedReviews.length : (course.reviews?.length || 0));

                            // Actual reviews for this particular course
                            const courseReviewers = approvedReviews.map((r: any) => ({
                                avatarUrl: r.avatar || r.userAvatar || r.userImage || r.image || r.user_avatar,
                                profileUrl: r.reviewerProfileUrl || r.user_profile_url || r.user_linkedin_url || r.user?.profileUrl,
                                name: r.userName || r.user_name || r.name || "Learner"
                            }));

                            // Default fallback when the course has 0 reviews
                            const defaultFallbackLearners = [
                                {
                                    avatarUrl: null,
                                    profileUrl: "https://www.linkedin.com/in/kommana-bhargav",
                                    name: "Learner"
                                }
                            ];

                            // Show only the actual reviews for this course (if 1 show 1, up to 4 if multiple), or default if 0
                            const displayedLearners = courseReviewers.length > 0
                                ? courseReviewers.slice(0, 4)
                                : defaultFallbackLearners;

                            return (
                                <div className="flex flex-wrap items-center gap-3">
                                  
                                    <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-bold rounded-full">
                                        <Users className="w-3.5 h-3.5 text-amber-400"/>
                                        {course.totalLearners?.toLocaleString() || "7,584"}+ Learners
                                    </div>
                                    <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-500/20 border border-amber-500/30 text-amber-400 text-xs font-bold rounded-full">
                                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                        <span>{avgRatingFormatted}</span>
                                        <span className="text-amber-300/80">({totalReviewsCount.toLocaleString()} {totalReviewsCount === 1 ? 'Review' : 'Reviews'})</span>
                                    </div>
                                     {/* Overlapping Profile Avatars + Members Icon */}
                                    <div className="flex items-center -space-x-3 mr-1">
                                        {displayedLearners.map((learner, idx) => (
                                            <BannerAvatarItem
                                                key={idx}
                                                avatarUrl={learner.avatarUrl}
                                                profileUrl={learner.profileUrl}
                                                name={learner.name}
                                                className="w-8 h-8 rounded-full border-2 border-slate-900 object-cover flex-shrink-0 shadow-md relative"
                                                style={{ zIndex: (displayedLearners.length + 1) - idx }}
                                            />
                                        ))}
                                        <div className="w-8 h-8 rounded-full border-2 border-slate-900 bg-slate-950 text-white flex items-center justify-center flex-shrink-0 shadow-md relative z-0">
                                            <Users className="w-4 h-4 text-blue-400" />
                                        </div>
                                    </div>
                                </div>
                            );
                        })()}

                        {/* Stats: 2+1 mobile+tablet, 3-row desktop (xl+); play centered mobile / beside lg+ */}
                        <div className="w-full">
                            <div className="flex flex-row flex-wrap items-start gap-2.5 w-full">
                                <div className="flex flex-col gap-4 w-fit max-w-full min-w-0">
                                    {/* Mobile + tablet: 2 + 1, boxes sized to content */}
                                    <div className="flex flex-col gap-2.5 w-fit max-w-full xl:hidden">
                                        <div className="flex flex-row flex-wrap gap-2.5">
                                            {stats.slice(0, 2).map(({ icon: Icon, value, label }, i) => (
                                                <div
                                                    key={i}
                                                    className="flex items-center gap-2.5 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl shadow-sm w-fit"
                                                >
                                                    <div className="h-7 w-7 rounded-lg bg-slate-100 flex items-center justify-center text-indigo-600 shrink-0">
                                                        <Icon className="h-3.5 w-3.5" />
                                                    </div>
                                                    <div className="flex flex-col min-w-0">
                                                        <span className="text-base font-semibold text-slate-900 leading-none">{value}</span>
                                                        <span className="text-[10px] text-slate-500 tracking-widest font-bold mt-1 truncate">{label}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                        {stats[2] && (() => {
                                            const { icon: Icon, value, label } = stats[2];
                                            return (
                                                <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl shadow-sm w-fit">
                                                    <div className="h-7 w-7 rounded-lg bg-slate-100 flex items-center justify-center text-indigo-600 shrink-0">
                                                        <Icon className="h-3.5 w-3.5" />
                                                    </div>
                                                    <div className="flex flex-col min-w-0">
                                                        <span className="text-base font-semibold text-slate-900 leading-none">{value}</span>
                                                        <span className="text-[10px] text-slate-500 tracking-widest font-bold mt-1 truncate">{label}</span>
                                                    </div>
                                                </div>
                                            );
                                        })()}
                                    </div>

                                    {/* Desktop only: 3 content-sized boxes in a row */}
                                    <div className="hidden xl:flex flex-row flex-wrap items-center gap-2.5 w-fit">
                                        {stats.map(({ icon: Icon, value, label }, i) => (
                                            <div
                                                key={i}
                                                className="flex items-center gap-2.5 px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl shadow-sm w-fit"
                                            >
                                                <div className="h-7 w-7 rounded-lg bg-slate-100 flex items-center justify-center text-indigo-600 shrink-0">
                                                    <Icon className="h-3.5 w-3.5" />
                                                </div>
                                                <div className="flex flex-col min-w-0">
                                                    <span className="text-base font-semibold text-slate-900 leading-none">{value}</span>
                                                    <span className="text-[10px] text-slate-500 tracking-widest font-bold mt-1 truncate">{label}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Hero Upcoming Cohort — same width as stats block above */}
                                    {heroCohort && (
                                        <div className="p-[calc(0.875rem+5px)] rounded-2xl bg-white border border-slate-200 shadow-sm w-full">
                                            <div className="flex justify-between items-start gap-2">
                                                <div className="flex flex-col gap-1 min-w-0">
                                                    <span className="text-[11px] font-black text-indigo-500 uppercase tracking-widest">
                                                        Upcoming Cohort
                                                    </span>
                                                    <span className="text-sm sm:text-base font-extrabold text-slate-900">{heroCohort.date}</span>
                                                    <div className="flex items-center gap-1.5 text-xs text-slate-600">
                                                        <Clock3 className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                                                        <span className="font-semibold">{heroCohort.time}</span>
                                                    </div>
                                                </div>
                                                <div className="flex flex-col items-stretch gap-1.5 shrink-0">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100">
                                                            {heroCohort.weekLabel}
                                                        </span>
                                                        <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-orange-50 text-orange-600 border border-orange-100">
                                                            Fast Filling
                                                        </span>
                                                    </div>
                                                    <Button
                                                        onClick={() => setIsHeroDemoOpen(true)}
                                                        className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 w-full text-white font-bold text-xs px-3 py-2 h-auto rounded-xl transition-all shadow-[0_4px_15px_rgba(99,102,241,0.2)] border-0 active:scale-95 cursor-pointer"
                                                    >
                                                        Book a demo
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-col items-center gap-1.5 w-full ml-0 mt-2 lg:w-auto lg:ml-10 xl:ml-16 lg:mt-0 lg:self-center lg:-mt-[7px] shrink-0">
                                    <button
                                        onClick={() => setShowDemo(true)}
                                        className="relative h-16 w-16 flex items-center justify-center group"
                                        aria-label="Watch intro video"
                                    >
                                        <span className="absolute inset-0 rounded-full bg-purple-500/30 animate-ping" style={{ animationDuration: '1.8s' }} />
                                        <span className="absolute inset-[-6px] rounded-full bg-purple-500/15 animate-ping" style={{ animationDuration: '2.4s', animationDelay: '0.5s' }} />
                                        <span className="absolute inset-0 rounded-full animate-spin" style={{ animationDuration: '3s', background: 'conic-gradient(from 0deg, #a855f7, #ec4899, #6366f1, #a855f7)', padding: '2px' }}>
                                            <span className="block w-full h-full rounded-full bg-[#0f172a]" />
                                        </span>
                                        <span className="absolute inset-0 rounded-full bg-gradient-to-tr from-purple-500/30 to-purple-500/30 blur-md animate-pulse" />
                                        <span className="relative z-10 h-11 w-11 rounded-full bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform duration-300">
                                            <Play className="h-5 w-5 text-white fill-white translate-x-0.5" />
                                        </span>
                                    </button>
                                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center">Watch Intro Video</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ─── Right: Enrollment Card — tablet + desktop (lg+) ─── */}
                    <div className="hidden lg:block relative z-10 lg:-mt-6">
                        <div className="relative bg-[#0f172a]/95 backdrop-blur-xl text-white rounded-2xl p-4 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.5)] border border-white/10 overflow-hidden group max-w-[330px] ml-auto">


                            <div className="space-y-2.5">
                                <div>
                                    <p className="text-[13px] font-black tracking-[0.15em] bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent uppercase flex justify-center mb-2 ">Self-Paced Learning</p>
                                    <div className="flex items-baseline gap-2 flex-wrap">
                                        <span className="text-3xl font-black font-inter text-white">₹{displayPrice}</span>
                                        {discountPercent > 0 && (
                                            <>
                                                <span className="text-base text-slate-500 line-through font-medium">₹{originalPriceStr}</span>
                                                <span className="text-xs font-black text-rose-400 bg-rose-400/10 px-2 py-0.5 rounded-full border border-rose-400/20">
                                                    {discountPercent}% OFF
                                                </span>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {activeOffer && activeOffer.toDate && (
                                    <OfferCountdown toDate={activeOffer.toDate} variant="purple" />
                                )}

                                <Button
                                    onClick={() => router.push(`/enroll?courseId=${course.id}&price=${displayPrice}&title=${encodeURIComponent(course.title)}&priceType=self_paced&originalPrice=${originalSelfPaced}&discount=${discountPercent}&slug=${course.slug || ''}`)}
                                    className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-black text-sm py-4 rounded-xl shadow-[0_10px_20px_-10px_rgba(99,102,241,0.4)] transition-all active:scale-[0.98] uppercase tracking-wider"
                                >
                                    Enroll Now
                                </Button>

                                <div className="pt-2 border-t border-white/5">
                                    <ul className="space-y-1.5">
                                        {[
                                            { icon: Video, text: `${course.duration || "40"} hours high-quality videos` },
                                            { icon: MonitorCloud, text: `${course.liveProjects || "2"} Hands-on projects` },
                                            { icon: Download, text: `${course.assignments || "21"} Hands-on labs` },
                                            { icon: Clock, text: "Lifetime LMS Access and 24x7 support" },
                                            { icon: Smartphone, text: "Access on your computer or mobile" },
                                            { icon: Award, text: "Get certificate on course completion" },
                                        ].map((item, i) => (
                                            <li key={i} className="flex items-center gap-2 text-xs text-slate-300 font-medium group/item">
                                                <div className="flex-shrink-0 h-5 w-5 rounded-lg bg-white/5 flex items-center justify-center text-purple-400/80 group-hover/item:bg-purple-500/10 group-hover/item:text-purple-300 transition-colors">
                                                    <item.icon className="h-3 w-3" />
                                                </div>
                                                <span className="text-sm font-medium leading-tight text-purple-200/90">{item.text}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <Button
                                    onClick={() => setIsFreeTrialOpen(true)}
                                    variant="outline"
                                    size="sm"
                                    className="w-full border-white/40 bg-white text-slate-900 font-bold py-3 rounded-xl transition-all text-[13px] cursor-pointer hover:bg-slate-100 hover:text-slate-900"
                                >
                                    Get Free Trial
                                </Button>


                            </div>
                        </div>
                    </div>

                    {/* ─── Mobile Enrollment Card — same design as desktop ─── */}
                    <div className="lg:hidden relative z-10 flex justify-center">
                        <div className="relative bg-[#0f172a]/95 backdrop-blur-xl text-white rounded-2xl p-4 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.5)] border border-white/10 overflow-hidden group w-full max-w-[330px]">
                            <div className="space-y-2.5">
                                <div>
                                    <p className="text-[13px] font-black tracking-[0.15em] bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent uppercase flex justify-center mb-2">
                                        Self-Paced Learning
                                    </p>
                                    <div className="flex items-baseline gap-2 flex-wrap">
                                        <span className="text-3xl font-black font-inter text-white">₹{displayPrice}</span>
                                        {discountPercent > 0 && (
                                            <>
                                                <span className="text-base text-slate-500 line-through font-medium">₹{originalPriceStr}</span>
                                                <span className="text-xs font-black text-rose-400 bg-rose-400/10 px-2 py-0.5 rounded-full border border-rose-400/20">
                                                    {discountPercent}% OFF
                                                </span>
                                            </>
                                        )}
                                    </div>
                                </div>

                                {activeOffer && activeOffer.toDate && (
                                    <OfferCountdown toDate={activeOffer.toDate} variant="purple" />
                                )}

                                <Button
                                    onClick={() => router.push(`/enroll?courseId=${course.id}&price=${displayPrice}&title=${encodeURIComponent(course.title)}&priceType=self_paced&originalPrice=${originalSelfPaced}&discount=${discountPercent}&slug=${course.slug || ''}`)}
                                    className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-black text-sm py-4 rounded-xl shadow-[0_10px_20px_-10px_rgba(99,102,241,0.4)] transition-all active:scale-[0.98] uppercase tracking-wider"
                                >
                                    Enroll Now
                                </Button>

                                <div className="pt-2 border-t border-white/5">
                                    <ul className="space-y-1.5">
                                        {[
                                            { icon: Video, text: `${course.duration || "40"} hours high-quality videos` },
                                            { icon: MonitorCloud, text: `${course.liveProjects || "2"} Hands-on projects` },
                                            { icon: Download, text: `${course.assignments || "21"} Hands-on labs` },
                                            { icon: Clock, text: "Lifetime LMS Access and 24x7 support" },
                                            { icon: Smartphone, text: "Access on your computer or mobile" },
                                            { icon: Award, text: "Get certificate on course completion" },
                                        ].map((item, i) => (
                                            <li key={i} className="flex items-center gap-2 text-xs text-slate-300 font-medium group/item">
                                                <div className="flex-shrink-0 h-5 w-5 rounded-lg bg-white/5 flex items-center justify-center text-purple-400/80 group-hover/item:bg-purple-500/10 group-hover/item:text-purple-300 transition-colors">
                                                    <item.icon className="h-3 w-3" />
                                                </div>
                                                <span className="text-sm font-medium leading-tight text-purple-200/90">{item.text}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                <Button
                                    onClick={() => setIsFreeTrialOpen(true)}
                                    variant="outline"
                                    size="sm"
                                    className="w-full border-white/40 bg-white text-slate-900 font-bold py-3 rounded-xl transition-all text-[13px] cursor-pointer hover:bg-slate-100 hover:text-slate-900"
                                >
                                    Get Free Trial
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Demo Modal */}
            <AnimatePresence>
                {showDemo && (
                    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setShowDemo(false)}
                            className="absolute inset-0 bg-black/90 backdrop-blur-sm"
                        />
                        <motion.div
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.9 }}
                            className="relative w-full max-w-4xl aspect-video bg-black rounded-3xl overflow-hidden shadow-2xl"
                        >
                            <button
                                onClick={() => setShowDemo(false)}
                                className="absolute top-4 right-4 w-10 h-10 bg-white/10 hover:bg-white/20 text-white rounded-full flex items-center justify-center z-10 transition-colors"
                            >
                                <X className="w-6 h-6" />
                            </button>
                            {getYouTubeId(course.youtubeDemo) ? (
                                <iframe
                                    className="w-full h-full"
                                    src={`https://www.youtube.com/embed/${getYouTubeId(course.youtubeDemo)}?autoplay=1`}
                                    title="YouTube video player"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                />
                            ) : (
                                <div className="w-full h-full flex flex-col items-center justify-center text-white p-8 text-center">
                                    <Play className="w-20 h-20 text-indigo-500 mb-6" />
                                    <h3 className="text-2xl font-bold">Demo Video Not Available</h3>
                                    <p className="text-gray-400 mt-2">Please contact support for a live demonstration of {course.title}.</p>
                                </div>
                            )}
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
            <EnrollModal isOpen={showEnroll} onClose={() => setShowEnroll(false)} price={displayPrice} courseTitle={course.title} courseId={course.id} />

            <LeadCaptureModal
                isOpen={isFreeTrialOpen}
                onOpenChange={setIsFreeTrialOpen}
                title="Get Free Trial"
                subtitle="Fill the form and our team will reach out to you"
                buttonText="Get Free Trial"
                source="free_trial_modal"
                defaultCourseId={course.id}
                defaultCourseName={course.title}
                selfPaced={true}
                livePrice={selfPacedDiscounted}
            />
            <LeadCaptureModal
                isOpen={isHeroDemoOpen}
                onOpenChange={setIsHeroDemoOpen}
                title="Book a Demo"
                subtitle="Fill the form and our team will reach out to you"
                buttonText="Book Free Demo"
                source="hero_cohort_demo_modal"
                defaultCourseId={course.id}
                defaultCourseName={course.title}
            />
        </section>
    );
}
