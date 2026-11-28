"use client";

import React, { useEffect, useState } from 'react';
import { Star, Quote, Linkedin, ChevronLeft, ChevronRight } from 'lucide-react';
import { useHomeStore } from "@/store/homeStore";
import { extractLinkedinPhotoClient } from "@/lib/extractLinkedinPhoto";

function SectionHeader({ badge, title, subtitle }: { badge: string; title: React.ReactNode; subtitle: React.ReactNode }) {
  return (
    <div className="text-center mb-16">
      <span className="inline-block px-6 py-2 mb-6 text-sm font-semibold text-purple-400 bg-purple-500/10 border border-purple-500/30 rounded-full shadow-lg">
        {badge}
      </span>
      <h2 className="text-4xl md:text-5xl font-bold text-white mb-6 tracking-tight font-inter">
        Hear From <span className="bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">Our Graduates</span>
      </h2>
      <p className="text-slate-400 max-w-2xl mx-auto text-lg leading-relaxed font-medium font-inter">
        {subtitle}
      </p>
    </div>
  );
}

const DEFAULT_TESTIMONIALS = [
  {
    id: "dt-1",
    name: "Kommana Bhargav",
    role: "Red Hat OpenShift Administration",
    quote: "It is great to know about Docker, Red Hat Kubernetes, and clustered management through the practical OpenShift program. The live projects allowed me to gain the confidence to manage my deployment tasks.",
    rating: 5,
    avatarUrl: null,
    isLinkedin: true,
    reviewUrl: "https://www.linkedin.com/in/kommana-bhargav"
  },
  {
    id: "dt-2",
    name: "Amesh babu Doppalapudi",
    role: "Full Stack Cloud Engineer",
    quote: "OnlineITGuru's curriculum is top-notch. The instructors explain deeply and provide real-time scenario debugging which helped me crack interviews with multiple MNCs.",
    rating: 5,
    avatarUrl: null,
    isLinkedin: true,
    reviewUrl: "https://www.linkedin.com/in/amesh-babu-doppalapudi"
  },
  {
    id: "dt-3",
    name: "Rohit Kumar",
    role: "DevOps & Cloud Specialist",
    quote: "Hands-on lab sessions and 24/7 mentor support made learning complex AWS and Kubernetes architectures simple. Highly recommended for working professionals!",
    rating: 5,
    avatarUrl: null,
    isLinkedin: true,
    reviewUrl: "https://www.linkedin.com/in/rohit-kumar-a900a3272/"
  },
  {
    id: "dt-4",
    name: "Satish Kumar Thatipudi",
    role: "Data & Cloud Engineer",
    quote: "The live real-time projects and guidance on interview preparation were invaluable. Exceptional mentorship throughout the entire learning journey.",
    rating: 5,
    avatarUrl: null,
    isLinkedin: true,
    reviewUrl: "https://www.linkedin.com/in/satish-kumar-thatipudi-ba9822294/"
  },
  {
    id: "dt-5",
    name: "James Karivella",
    role: "Full Stack Cloud Engineer",
    quote: "OnlineITGuru's curriculum is top-notch. The instructors explain deeply and provide real-time scenario debugging which helped me crack interviews with multiple MNCs.",
    rating: 5,
    avatarUrl: null,
    isLinkedin: true,
    reviewUrl: "https://www.linkedin.com/in/james-karivella"
  },
  {
    id: "dt-6",
    name: "Nanduri Balajee",
    role: "Workday Consultant",
    quote: "I have enrolled in Workday training from OnlineITGuru. The trainer has deep knowledge on Workday and provided practical experience on every topic immediately. Helped me secure placement!",
    rating: 5,
    avatarUrl: null,
    isLinkedin: true,
    reviewUrl: "https://www.linkedin.com/in/nanduri-balajee"
  }
];

function TestimonialCard({
  name,
  role,
  quote,
  rating = 5,
  avatarUrl,
  reviewUrl
}: any) {
  const displayName = (name || "Learner").trim();
  const isExpiredLicdn = typeof avatarUrl === 'string' && avatarUrl.includes('media.licdn.com') && avatarUrl.includes('?e=') && !avatarUrl.includes('2147483647');
  const initialAvatar = isExpiredLicdn ? null : (avatarUrl || null);

  const [currentAvatar, setCurrentAvatar] = React.useState<string | null>(initialAvatar);
  const [hasAttemptedExtract, setHasAttemptedExtract] = React.useState(false);

  const initials = displayName
    .split(/\s+/)
    .map((p: string) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "L";

  const hasValidLinkedinUrl = Boolean(
    reviewUrl &&
    typeof reviewUrl === 'string' &&
    reviewUrl.startsWith('http') &&
    reviewUrl.includes('linkedin.com/in/') &&
    !reviewUrl.includes('search') &&
    !reviewUrl.includes('waitfor') &&
    !reviewUrl.includes('ssh -i')
  );
  const targetUrl = hasValidLinkedinUrl ? reviewUrl : null;
  const hasLink = Boolean(targetUrl);

  // Sync avatar state whenever avatarUrl or name prop changes
  React.useEffect(() => {
    setCurrentAvatar(avatarUrl || null);
    setHasAttemptedExtract(false);
  }, [avatarUrl, displayName]);

  // Directly fetch profile photo from LinkedIn if no valid avatar is available
  React.useEffect(() => {
    if (!currentAvatar && targetUrl && targetUrl.includes('linkedin.com/in/') && !hasAttemptedExtract) {
      setHasAttemptedExtract(true);
      extractLinkedinPhotoClient(targetUrl)
        .then((photo) => {
          if (photo) {
            setCurrentAvatar(photo);
          }
        })
        .catch(() => {});
    }
  }, [currentAvatar, targetUrl, hasAttemptedExtract]);

  const handleImgError = () => {
    if (!hasAttemptedExtract && targetUrl && targetUrl.includes('linkedin.com/in/')) {
      setHasAttemptedExtract(true);
      extractLinkedinPhotoClient(targetUrl)
        .then((photo) => {
          if (photo) {
            setCurrentAvatar(photo);
          } else {
            setCurrentAvatar(null);
          }
        })
        .catch(() => {
          setCurrentAvatar(null);
        });
    } else {
      setCurrentAvatar(null);
    }
  };

  const cardInner = (
    <div className="relative h-full p-5 md:p-6 rounded-3xl bg-white/5 backdrop-blur-xl border border-white/10 overflow-hidden transition-all duration-500 hover:bg-white/10 hover:border-purple-500/30 hover:shadow-2xl hover:shadow-purple-500/10 flex flex-col justify-between group">
      <div>
        {/* Top Header: Avatar + User Info + Star Rating */}
        <div className="flex items-start gap-4 mb-4">
          <div className="relative flex-shrink-0">
            {currentAvatar ? (
              <img
                src={currentAvatar}
                alt={displayName}
                onError={handleImgError}
                className="w-20 h-20 rounded-full object-cover border-2 border-indigo-500/50 shadow-md group-hover:border-purple-400 transition-colors"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white font-bold border-2 border-indigo-500/50 text-2xl shadow-md group-hover:border-purple-400 transition-colors">
                {initials}
              </div>
            )}
            <div className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-[#0077b5] flex items-center justify-center shadow-lg border border-slate-900 group-hover:scale-110 transition-transform">
              <Linkedin className="w-3 h-3 text-white fill-white" />
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1.5 mb-1">
              <h4 className="text-white font-bold text-base truncate group-hover:text-purple-400 transition-colors">
                {name}
              </h4>
              {hasLink && (
                <span className="inline-flex items-center gap-1 text-[#0077b5] group-hover:text-[#38a5e1] text-xs font-semibold flex-shrink-0 transition-colors">
                  <Linkedin className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 line-clamp-2 mb-2 font-medium leading-tight">
              {role}
            </p>
            {/* Star Rating below designation */}
            <div className="flex items-center gap-1">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`w-4 h-4 ${i < rating ? 'text-amber-400 fill-amber-400' : 'text-gray-600'}`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Review text content */}
        <p className="text-slate-300 leading-relaxed text-xs md:text-sm font-normal line-clamp-5">
          "{quote}"
        </p>
      </div>

      {/* Bottom accent bar matching reference style */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 via-indigo-500 to-blue-500 opacity-80 group-hover:opacity-100 transition-opacity" />
    </div>
  );

  if (hasLink) {
    return (
      <a
        href={targetUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`View ${name}'s verified LinkedIn review`}
        className="relative group w-full max-w-md md:max-w-none mx-auto h-full flex flex-col cursor-pointer"
      >
        {cardInner}
      </a>
    );
  }

  return (
    <div className="relative group w-full max-w-md md:max-w-none mx-auto h-full flex flex-col">
      {cardInner}
    </div>
  );
}

export default function Testimonials() {
  const fetchPublicLinkedinReviews = useHomeStore((s) => s.fetchPublicLinkedinReviews);
  const publicReviews = useHomeStore((s) => s.publicLinkedinReviews);

  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const itemsPerPage = 3;

  useEffect(() => {
    let isMounted = true;
    const loadReviews = async () => {
      setLoading(true);
      await fetchPublicLinkedinReviews(undefined, 30);
      if (isMounted) setLoading(false);
    };
    loadReviews();
    return () => { isMounted = false; };
  }, []);

  const displayTestimonials = React.useMemo(() => {
    if (!publicReviews || !Array.isArray(publicReviews) || publicReviews.length === 0) {
      return DEFAULT_TESTIMONIALS;
    }
    const mapped = publicReviews
      .filter((rev: any) => {
        const targetUrl = rev.reviewUrl || rev.reviewerProfileUrl || rev.user_profile_url || rev.user_linkedin_url || rev.user?.profileUrl;
        return typeof targetUrl === 'string' && targetUrl.startsWith('http') && targetUrl.includes('linkedin.com/in/') && !targetUrl.includes('search');
      })
      .map((rev: any) => {
        const authorName = rev.author_name || rev.authorName || rev.reviewerName || rev.reviewer_name || rev.name || "Verified Learner";
        const targetUrl = (rev.reviewUrl || rev.reviewerProfileUrl || rev.user_profile_url || rev.user_linkedin_url || rev.user?.profileUrl || "").trim();
        const rawAvatar = rev.author_avatar || rev.authorAvatar || rev.reviewerAvatarUrl || rev.reviewer_avatar_url || rev.userAvatar || rev.user_avatar || rev.avatar_url;

        return {
          id: rev.id || rev.author_name || rev.reviewer_name || rev.name,
          name: authorName,
          role: rev.author_title || rev.authorTitle || rev.reviewerHeadline || rev.reviewer_headline || rev.role || "Verified Professional",
          quote: rev.content || rev.reviewText || rev.review_text || rev.quote || rev.review,
          rating: Number(rev.rating || 5),
          avatarUrl: rawAvatar || null,
          isLinkedin: true,
          reviewUrl: targetUrl
        };
      });

    return mapped.length > 0 ? mapped : DEFAULT_TESTIMONIALS;
  }, [publicReviews]);

  const totalPages = Math.ceil(displayTestimonials.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentTestimonials = displayTestimonials.slice(startIndex, startIndex + itemsPerPage);

  const getVisiblePageNumbers = () => {
    if (totalPages <= 3) {
      return Array.from({ length: totalPages }, (_, i) => i + 1);
    }

    let startPage = currentPage;
    if (startPage + 2 > totalPages) {
      startPage = totalPages - 2;
    }
    if (startPage < 1) {
      startPage = 1;
    }

    return [startPage, startPage + 1, startPage + 2];
  };

  const visiblePages = getVisiblePageNumbers();

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  return (
    <section className="relative py-24 px-6 bg-gradient-to-b from-[#020617] via-[#0f172a] to-[#020617] overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-1/2 left-0 -translate-y-1/2 w-[600px] h-[600px] bg-purple-600/5 rounded-full blur-[120px] -z-10" />

      <div className="container mx-auto max-w-7xl relative z-10">
        <SectionHeader
          badge="Learner Reviews"
          title="Hear From Our Graduates"
          subtitle="Real verified reviews from students who took our courses."
        />

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-500" />
          </div>
        ) : displayTestimonials.length === 0 ? (
          <div className="text-center py-16 text-slate-400 font-medium bg-white/5 border border-white/10 rounded-3xl max-w-lg mx-auto backdrop-blur-xl">
            No LinkedIn reviews available yet.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 justify-items-center w-full min-h-[300px]">
              {currentTestimonials.map((testimonial, index) => (
                <TestimonialCard key={testimonial.id || index} {...testimonial} />
              ))}
            </div>

            {/* Centered Sliding Window Pagination Bar */}
            {totalPages > 1 && (
              <div className="mt-12 flex justify-center items-center">
                <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-2xl p-2.5 px-4 backdrop-blur-xl shadow-2xl">
                  <button
                    onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    aria-label="Previous Page"
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${currentPage === 1
                      ? "text-slate-600 bg-white/5 cursor-not-allowed border border-white/5"
                      : "text-white bg-white/10 hover:bg-purple-600/30 border border-white/10 active:scale-95 cursor-pointer"
                      }`}
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>

                  {visiblePages.map((pageNum) => (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={`w-9 h-9 rounded-xl text-sm font-bold transition-all cursor-pointer ${currentPage === pageNum
                        ? "bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-500/30 scale-105"
                        : "text-slate-400 hover:text-white hover:bg-white/10"
                        }`}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    aria-label="Next Page"
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all ${currentPage === totalPages
                      ? "text-slate-600 bg-white/5 cursor-not-allowed border border-white/5"
                      : "text-white bg-white/10 hover:bg-purple-600/30 border border-white/10 active:scale-95 cursor-pointer"
                      }`}
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
