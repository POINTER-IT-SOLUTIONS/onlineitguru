"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Star, ChevronLeft, ChevronRight, Linkedin, PenLine, AlertCircle, CheckCircle2, MessageSquare, ThumbsUp } from "lucide-react";
import { CourseDetail, useHomeStore } from "@/store/homeStore";
import { useAuthStore } from "@/store/auth-store";
import { extractLinkedinPhotoClient } from "@/lib/extractLinkedinPhoto";
import axiosClient from "@/lib/axios-client";

function ReviewCardAvatar({
    avatarUrl,
    name,
    gradClass,
    profileUrl
}: {
    avatarUrl?: string | null;
    name?: string;
    gradClass: string;
    profileUrl?: string | null;
}) {
    const displayName = (name || "Learner").trim();
    const [currentSrc, setCurrentSrc] = useState<string | null>(avatarUrl || null);
    const [hasAttemptedFresh, setHasAttemptedFresh] = useState(false);

    // Sync avatar state if avatarUrl or profileUrl changes
    useEffect(() => {
        setCurrentSrc(avatarUrl || null);
        setHasAttemptedFresh(false);
    }, [avatarUrl, profileUrl]);

    const initials = displayName
        .split(/\s+/)
        .map((p) => p[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "L";

    // Auto-fetch fresh photo if no currentSrc and a valid LinkedIn profile is known
    useEffect(() => {
        if (!currentSrc && profileUrl && profileUrl.includes("linkedin.com/in/") && !hasAttemptedFresh) {
            setHasAttemptedFresh(true);
            extractLinkedinPhotoClient(profileUrl)
                .then((photo) => {
                    if (photo) {
                        setCurrentSrc(photo);
                    }
                })
                .catch(() => {});
        }
    }, [currentSrc, profileUrl, hasAttemptedFresh]);

    const handleError = () => {
        if (!hasAttemptedFresh && profileUrl && profileUrl.includes("linkedin.com/in/")) {
            setHasAttemptedFresh(true);
            extractLinkedinPhotoClient(profileUrl)
                .then((photo) => {
                    if (photo) {
                        setCurrentSrc(photo);
                    } else {
                        setCurrentSrc(null);
                    }
                })
                .catch(() => {
                    setCurrentSrc(null);
                });
        } else {
            setCurrentSrc(null);
        }
    };

    if (currentSrc) {
        return (
            <img
                src={currentSrc}
                alt={displayName}
                onError={handleError}
                className="h-16 w-16 md:h-20 md:w-20 rounded-full object-cover border-2 border-white shadow bg-slate-100 flex-shrink-0"
            />
        );
    }

    return (
        <div className={`h-16 w-16 md:h-20 md:w-20 rounded-full bg-gradient-to-br ${gradClass} flex items-center justify-center text-white font-bold text-xl md:text-2xl shadow border-2 border-white select-none flex-shrink-0`}>
            {initials}
        </div>
    );
}

const resolveStudentProfileUrl = (r: any) => {
    const raw = r.reviewerProfileUrl || r.reviewer_profile_url || r.user_profile_url || r.user_linkedin_url || r.user?.profileUrl;
    if (raw && typeof raw === 'string' && raw.startsWith('http') && raw.includes('linkedin.com/in/') && !raw.includes('search')) {
        return raw;
    }
    return null;
};

export default function ReviewsSection({ course }: { course: CourseDetail }) {
    const { user } = useAuthStore();
    const { submitReview, fetchCourseReviewStats } = useHomeStore();
    const router = useRouter();
    const pathname = usePathname();

    const [reviewsList, setReviewsList] = useState<any[]>(course.reviews || []);
    const [isLoadingReviews, setIsLoadingReviews] = useState(false);

    // Live fetch reviews from backend endpoint to ensure newly approved reviews appear immediately
    const loadReviews = useCallback(async () => {
        const slug = (course?.slug || '').replace(/\.html$/i, '');
        if (!slug) return;
        try {
            setIsLoadingReviews(true);
            const res = await axiosClient.get(`/public/courses/${slug}/reviews`).catch(async () => {
                return await axiosClient.get(`/public/courses/${course.slug}/reviews`);
            });
            if (res.data?.success && Array.isArray(res.data.data)) {
                setReviewsList(res.data.data);
            }
        } catch (err) {
            // Keep existing reviews
        } finally {
            setIsLoadingReviews(false);
        }
    }, [course?.slug]);

    useEffect(() => {
        if (course.reviews && course.reviews.length > 0) {
            setReviewsList(course.reviews);
        }
        loadReviews();
    }, [course?.slug, course?.reviews, loadReviews]);

    useEffect(() => {
        if (typeof window !== "undefined" && window.location.hash === "#write-review") {
            const timer = setTimeout(() => {
                const el = document.getElementById("write-review");
                if (el) {
                    el.scrollIntoView({ behavior: "smooth", block: "center" });
                }
            }, 600);
            return () => clearTimeout(timer);
        }
    }, [user]);

    const [rating, setRating] = useState(5);
    const [reviewText, setReviewText] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [successMsg, setSuccessMsg] = useState("");
    const [errorMsg, setErrorMsg] = useState("");
    const [currentIndex, setCurrentIndex] = useState(0);

    // Only approved reviews should be shown, or reviews where status is null/undefined (legacy/seeded)
    const approvedReviews = (reviewsList || []).filter((r: any) => {
        const status = (r.status || 'approved').toString().toLowerCase();
        return status === 'approved';
    });

    const checkIsLinkedin = (r: any) => {
        const socialType = r.user?.socialType || r.socialType || r.user_socialType || r.social_type;
        const profileUrl = resolveStudentProfileUrl(r);
        return Boolean(socialType === "linkedin" || profileUrl);
    };

    // Sort newest reviews first so admin-approved reviews immediately show up at the top
    const sortedReviews = [...approvedReviews].sort((a: any, b: any) => {
        const aDate = new Date(a.createdAt || a.created_at || 0).getTime();
        const bDate = new Date(b.createdAt || b.created_at || 0).getTime();
        if (bDate !== aDate) {
            return bDate - aDate; // Newest first
        }
        return String(b.id || '').localeCompare(String(a.id || ''));
    });

    const reviews = sortedReviews;

    const GRAD = ["from-indigo-500 to-violet-600", "from-pink-500 to-rose-600", "from-amber-500 to-orange-600", "from-teal-500 to-emerald-600"];

    // Display 2 reviews per page (1 row x 2 columns)
    const ITEMS_PER_PAGE = 2;
    const totalPages = Math.max(1, Math.ceil(reviews.length / ITEMS_PER_PAGE));

    // Reset pagination index if it exceeds totalPages
    useEffect(() => {
        if (currentIndex >= totalPages) {
            setCurrentIndex(Math.max(0, totalPages - 1));
        }
    }, [totalPages, currentIndex]);

    const handlePrev = () => setCurrentIndex((prev) => Math.max(0, prev - 1));
    const handleNext = () => setCurrentIndex((prev) => Math.min(totalPages - 1, prev + 1));

    const visibleReviews = reviews.slice(currentIndex * ITEMS_PER_PAGE, (currentIndex + 1) * ITEMS_PER_PAGE);

    const handleSubmitReview = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;
        if (!reviewText.trim()) { setErrorMsg("Please write some review feedback."); return; }
        setIsSubmitting(true);
        setErrorMsg("");
        setSuccessMsg("");
        try {
            const res = await submitReview({
                courseId: course.id,
                rating,
                review: reviewText,
                userName: user.name || user.firstName || "Verified Learner",
                status: "pending"
            } as any);
            if (res.success) {
                setSuccessMsg("Your review has been submitted! It will appear once approved by admin.");
                setReviewText("");
                setRating(5);
                loadReviews();
                fetchCourseReviewStats();
            } else {
                setErrorMsg(res.data?.message || res.message || "Something went wrong. Please try again.");
            }
        } catch (error: any) {
            setErrorMsg(error.response?.data?.message || "Failed to submit review. Try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="space-y-6">
            {reviews.length > 0 ? (
                <>
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <h2 className="text-2xl md:text-3xl font-bold text-slate-900 font-inter">
                                Learner Reviews
                            </h2>
                            <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold">
                                {reviews.length} {reviews.length === 1 ? 'Review' : 'Reviews'}
                            </span>
                        </div>
                        {reviews.length > 0 && (
                            <div className="flex items-center gap-2 text-sm text-slate-500">
                                <span>Showing {currentIndex * ITEMS_PER_PAGE + 1}–{Math.min(reviews.length, (currentIndex + 1) * ITEMS_PER_PAGE)} of {reviews.length}</span>
                            </div>
                        )}
                    </div>

                    {/* Review cards grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {visibleReviews.map((r: any, i: number) => {
                            const avatarUrl = r.user?.avatar || r.user_avatar || r.avatar || r.reviewerAvatarUrl;
                            const isLinkedinUser = checkIsLinkedin(r);
                            const profileUrl = resolveStudentProfileUrl(r);
                            const reviewerName = r.user_name || r.userName || r.user?.name || r.user?.firstName || "Verified Student";
                            const role = r.role || (isLinkedinUser ? "LinkedIn Verified Learner" : "Verified Student");
                            const globalIndex = currentIndex * ITEMS_PER_PAGE + i;

                            return (
                                <div
                                    key={r.id || globalIndex}
                                    className="bg-white rounded-2xl shadow-sm flex flex-col overflow-hidden border border-slate-100 hover:shadow-md transition-shadow"
                                >
                                    {/* Card body */}
                                    <div className="p-6 flex flex-col gap-4 flex-1">
                                        {/* Avatar + name + stars row */}
                                        <div className="flex items-start gap-4">
                                            {/* Avatar */}
                                            <div className="relative flex-shrink-0">
                                                {profileUrl ? (
                                                    <a
                                                        href={profileUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="block hover:opacity-85 transition-opacity cursor-pointer"
                                                        title={`Visit ${reviewerName}'s LinkedIn Profile`}
                                                    >
                                                        <ReviewCardAvatar
                                                            avatarUrl={avatarUrl}
                                                            name={reviewerName}
                                                            gradClass={GRAD[globalIndex % GRAD.length]}
                                                            profileUrl={profileUrl}
                                                        />
                                                    </a>
                                                ) : (
                                                    <div className="block">
                                                        <ReviewCardAvatar
                                                            avatarUrl={avatarUrl}
                                                            name={reviewerName}
                                                            gradClass={GRAD[globalIndex % GRAD.length]}
                                                            profileUrl={profileUrl}
                                                        />
                                                    </div>
                                                )}
                                                {isLinkedinUser && profileUrl && (
                                                    <a
                                                        href={profileUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 shadow border border-slate-100 hover:scale-110 transition-all duration-200"
                                                        title={`Visit ${reviewerName}'s LinkedIn Profile`}
                                                    >
                                                        <div className="bg-[#0077b5] text-white p-0.5 rounded-[3px] flex items-center justify-center">
                                                            <Linkedin className="h-3 w-3 fill-current" />
                                                        </div>
                                                    </a>
                                                )}
                                            </div>

                                            {/* Name, role, stars */}
                                            <div className="flex-1 min-w-0">
                                                {profileUrl ? (
                                                    <a
                                                        href={profileUrl}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className="font-bold text-slate-900 text-base leading-tight hover:text-blue-600 transition-colors block cursor-pointer truncate"
                                                        title={`Visit ${reviewerName}'s LinkedIn Profile`}
                                                    >
                                                        {reviewerName}
                                                    </a>
                                                ) : (
                                                    <span className="font-bold text-slate-900 text-base leading-tight block truncate">
                                                        {reviewerName}
                                                    </span>
                                                )}
                                                <p className="text-xs md:text-sm text-slate-500 mt-0.5 truncate">{role}</p>
                                                <div className="flex items-center gap-1.5 mt-2">
                                                    <div className="flex items-center gap-0.5">
                                                        {[1, 2, 3, 4, 5].map((s) => {
                                                            const rVal = parseFloat(r.rating) || 5;
                                                            const fillPct = Math.max(0, Math.min(100, (rVal - (s - 1)) * 100));
                                                            return (
                                                                <div key={s} className="relative h-4 w-4">
                                                                    <Star className="absolute inset-0 h-4 w-4 text-slate-200 fill-slate-200" />
                                                                    {fillPct > 0 && (
                                                                        <div className="absolute inset-0 overflow-hidden" style={{ width: `${fillPct}%` }}>
                                                                            <Star className="h-4 w-4 text-yellow-400 fill-yellow-400" />
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                    <span className="text-xs font-bold text-slate-700">{parseFloat(r.rating || 5).toFixed(1)}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Review text */}
                                        <p className="text-sm text-slate-600 leading-relaxed flex-1 whitespace-pre-line">
                                            {r.review}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Pagination: arrows + dots */}
                    {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-4 pt-2">
                            <button
                                onClick={handlePrev}
                                disabled={currentIndex === 0}
                                className="h-9 w-9 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-500 hover:text-slate-800 hover:border-slate-300 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm cursor-pointer"
                                aria-label="Previous"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </button>

                            {/* Progress dots */}
                            <div className="flex items-center gap-2">
                                {Array.from({ length: totalPages }).map((_, idx) => (
                                    <button
                                        key={idx}
                                        onClick={() => setCurrentIndex(idx)}
                                        className={`h-1.5 rounded-full transition-all cursor-pointer ${idx === currentIndex
                                                ? "w-8 bg-blue-500"
                                                : "w-5 bg-slate-200 hover:bg-slate-300"
                                            }`}
                                        aria-label={`Go to page ${idx + 1}`}
                                    />
                                ))}
                            </div>

                            <button
                                onClick={handleNext}
                                disabled={currentIndex === totalPages - 1}
                                className="h-9 w-9 rounded-full border border-slate-200 bg-white flex items-center justify-center text-slate-500 hover:text-slate-800 hover:border-slate-300 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-sm cursor-pointer"
                                aria-label="Next"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>
                    )}
                </>
            ) : (
                <div className="text-center py-8 bg-slate-50 border border-dashed border-slate-200 rounded-3xl p-6">
                    <MessageSquare className="h-10 w-10 text-indigo-400 mx-auto mb-2 opacity-75" />
                    <h3 className="text-lg font-bold text-slate-800">No Reviews Yet</h3>
                    <p className="text-sm text-slate-500 mt-1">Be the first to share your learning experience with this course!</p>
                </div>
            )}

            {/* Write a review */}
            <div id="write-review" className="p-6 bg-slate-50 border border-slate-200 rounded-3xl">
                <div className="flex items-center gap-2 mb-4">
                    <PenLine className="h-5 w-5 text-indigo-600" />
                    <h3 className="text-lg font-bold text-slate-900 font-inter">Write a Review</h3>
                </div>

                {user ? (
                    <form onSubmit={handleSubmitReview} className="space-y-4">
                        {successMsg && (
                            <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl flex items-center gap-2 text-sm">
                                <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
                                <span>{successMsg}</span>
                            </div>
                        )}
                        {errorMsg && (
                            <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-xl flex items-center gap-2 text-sm">
                                <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0" />
                                <span>{errorMsg}</span>
                            </div>
                        )}
                        <div className="space-y-1.5">
                            <label className="text-sm font-semibold text-slate-700">Your Rating ({rating} Stars)</label>
                            <div className="flex items-center gap-1.5 flex-wrap">
                                {[5, 4.5, 4, 3.5, 3, 2.5, 2, 1.5, 1].map((starVal) => (
                                    <button
                                        key={starVal}
                                        type="button"
                                        onClick={() => setRating(starVal)}
                                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                            rating === starVal
                                                ? "bg-amber-50 border-amber-400 text-amber-700 shadow-sm"
                                                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                                        }`}
                                    >
                                        <Star className={`h-3.5 w-3.5 ${rating >= starVal ? "text-amber-400 fill-amber-400" : "text-slate-300"}`} />
                                        <span>{starVal}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label htmlFor="userReviewText" className="text-sm font-semibold text-slate-700">Review Comments</label>
                            <textarea
                                id="userReviewText"
                                value={reviewText}
                                onChange={(e) => setReviewText(e.target.value)}
                                placeholder="Describe your experience with this course..."
                                rows={4}
                                className="w-full p-4 bg-white border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm resize-none"
                                required
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-3 rounded-2xl text-sm transition-all flex items-center justify-center min-w-[120px] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                        >
                            {isSubmitting ? "Submitting..." : "Submit Review"}
                        </button>
                    </form>
                ) : (
                    <div className="text-center py-6 bg-white border border-slate-200 rounded-2xl p-6">
                        <p className="text-slate-600 text-sm font-medium mb-4">Want to share your experience? Please log in first.</p>
                        <button
                            onClick={() => router.push(`/login?next=${encodeURIComponent(pathname + '#write-review')}`)}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 py-2.5 rounded-2xl text-sm transition-all cursor-pointer"
                        >
                            Log in to write a review
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}