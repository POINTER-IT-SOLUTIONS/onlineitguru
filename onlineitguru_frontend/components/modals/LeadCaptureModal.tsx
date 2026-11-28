"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Sparkles, 
  CheckCircle2, 
  Star, 
  ShieldCheck, 
  GraduationCap,
  Linkedin
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import ContactForm from "@/components/contact/ContactForm";
import { useHomeStore } from "@/store/homeStore";
import { extractLinkedinPhotoClient } from "@/lib/extractLinkedinPhoto";

export interface LeadCaptureModalProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  subtitle?: string;
  buttonText?: string;
  source?: string;
  defaultCourseId?: string;
  defaultCourseName?: string;
  selfPaced?: boolean;
  livePrice?: number;
  isCorporate?: boolean;
  showCourseSelect?: boolean;
  onSuccess?: () => void;
}

// Format all-caps names (e.g. "SIDHI NAGA SAI VASANTH ROBBI" -> "Sidhi Naga Sai Vasanth R.")
function formatLearnerName(name: string): string {
  if (!name) return "Verified Learner";
  const trimmed = name.trim();
  if (trimmed === trimmed.toUpperCase()) {
    const words = trimmed.toLowerCase().split(/\s+/).map(w => w.charAt(0).toUpperCase() + w.slice(1));
    if (words.length > 3) {
      return `${words.slice(0, 3).join(" ")} ${words[words.length - 1].charAt(0)}.`;
    }
    return words.join(" ");
  }
  return trimmed;
}

// Clean overly long roles/courses so they fit neatly in one line
function formatRole(role: string): string {
  if (!role) return "IT Professional";
  const cleaned = role
    .replace(/\s*(Online Training Program|Online Training|Program|Certification Training|Training)\s*/gi, " ")
    .trim();
  if (cleaned.length > 32) {
    return cleaned.slice(0, 30) + "...";
  }
  return cleaned;
}

export interface ModalReview {
  id: string;
  name: string;
  role: string;
  quote: string;
  rating: number;
  avatarUrl?: string | null;
  reviewUrl?: string | null;
}

const DEFAULT_REVIEWS: ModalReview[] = [
  {
    id: "rev-1",
    name: "Amesh babu Doppalapudi",
    role: "Agentic AI Course Online with Certification Training",
    quote: "I found it very easy to move from ordinary LLM wrappers to multi-agent systems with the help of agentic ai CrewAI courses. The practical aspects of stateful orchestration and tool integration I learned have assured me entirely to start working on projects.",
    rating: 5,
    avatarUrl: null,
    reviewUrl: "https://www.linkedin.com/in/amesh-babu-doppalapudi"
  },
  {
    id: "rev-2",
    name: "Kommana Bhargav",
    role: "Red Hat OpenShift Administration",
    quote: "It is great to know about Docker, Red Hat Kubernetes, and clustered management through the practical OpenShift program. The live projects gave me immense confidence to manage deployment tasks and clear MNC interviews.",
    rating: 5,
    avatarUrl: null,
    reviewUrl: "https://www.linkedin.com/in/kommana-bhargav"
  },
  {
    id: "rev-3",
    name: "Rohit Kumar",
    role: "DevOps & Cloud Specialist",
    quote: "Hands-on lab sessions and 24/7 mentor support made complex AWS & Kubernetes architectures simple. Highly recommended for working pros!",
    rating: 5,
    avatarUrl: null,
    reviewUrl: "https://www.linkedin.com/in/rohit-kumar-a900a3272/"
  },
  {
    id: "rev-4",
    name: "Satish Kumar Thatipudi",
    role: "Data & Cloud Engineer",
    quote: "The live real-time projects and guidance on interview preparation were invaluable throughout my career transition. Exceptional mentorship!",
    rating: 5,
    avatarUrl: null,
    reviewUrl: "https://www.linkedin.com/in/satish-kumar-thatipudi-ba9822294/"
  },
  {
    id: "rev-5",
    name: "James Karivella",
    role: "Full Stack Cloud Architect",
    quote: "Good to learn about Docker and Kubernetes with practical devops training. 1-on-1 mentorship completely transformed my interview confidence.",
    rating: 5,
    avatarUrl: null,
    reviewUrl: "https://www.linkedin.com/in/james-karivella"
  },
  {
    id: "rev-6",
    name: "Nanduri Balajee",
    role: "Workday Consultant",
    quote: "The trainer has deep knowledge on Workday and provided practical experience on every topic immediately. Secured placement quickly!",
    rating: 5,
    avatarUrl: null,
    reviewUrl: "https://www.linkedin.com/in/nanduri-balajee"
  }
];

function ReviewCardItem({ card, isHighlighted }: { card: ModalReview; isHighlighted: boolean }) {
  const displayName = (card.name || "Learner").trim();
  const isExpiredLicdn = typeof card.avatarUrl === 'string' && card.avatarUrl.includes('media.licdn.com') && card.avatarUrl.includes('?e=') && !card.avatarUrl.includes('2147483647');
  const initialAvatar = isExpiredLicdn ? null : (card.avatarUrl || null);

  const [currentAvatar, setCurrentAvatar] = useState<string | null>(initialAvatar);
  const [hasAttemptedExtract, setHasAttemptedExtract] = useState(false);

  const initials = displayName
    .split(/\s+/)
    .map((p: string) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "L";

  const hasValidLinkedinUrl = Boolean(
    card.reviewUrl &&
    typeof card.reviewUrl === 'string' &&
    card.reviewUrl.startsWith('http') &&
    card.reviewUrl.includes('linkedin.com/in/') &&
    !card.reviewUrl.includes('search') &&
    !card.reviewUrl.includes('waitfor') &&
    !card.reviewUrl.includes('ssh -i')
  );
  const targetUrl = hasValidLinkedinUrl ? card.reviewUrl : null;
  const hasLink = Boolean(targetUrl);

  useEffect(() => {
    setCurrentAvatar(initialAvatar);
    setHasAttemptedExtract(false);
  }, [card.avatarUrl, displayName]);

  useEffect(() => {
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

  return (
    <div
      className={`w-full h-[148px] rounded-2xl p-3.5 flex flex-col justify-between transition-all duration-500 shrink-0 select-none relative overflow-hidden ${
        isHighlighted
          ? "bg-gradient-to-br from-[#0f1d3d] via-[#142650] to-[#0c1630] border-2 border-cyan-400 shadow-[0_8px_30px_rgba(6,182,212,0.28)] ring-1 ring-cyan-400/40 text-white"
          : "bg-[#0b1328]/95 border border-slate-700/60 shadow-lg text-slate-200 opacity-85"
      }`}
    >
      {/* Top Header: Avatar + User Info + Star Rating + LinkedIn Icon */}
      <div className="flex items-start gap-3">
        {/* Avatar with circular LinkedIn badge */}
        <div className="relative shrink-0">
          {currentAvatar ? (
            <img
              src={currentAvatar}
              alt={displayName}
              onError={handleImgError}
              className="w-12 h-12 rounded-full object-cover border-2 border-indigo-500/60 shadow-md"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white font-bold border-2 border-indigo-500/60 text-sm shadow-md">
              {initials}
            </div>
          )}
          <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-[#0077b5] flex items-center justify-center shadow border border-slate-900">
            <Linkedin className="w-2.5 h-2.5 text-white fill-white" />
          </div>
        </div>

        {/* User Info & Rating */}
        <div className="min-w-0 flex-1">
          <h4 className="text-white font-bold text-xs sm:text-sm truncate leading-snug">
            {card.name}
          </h4>
          <p className="text-[10px] sm:text-[11px] text-slate-400 line-clamp-1 font-medium mt-0.5 leading-tight">
            {card.role}
          </p>
          {/* Star Rating directly below designation */}
          <div className="flex items-center gap-0.5 mt-1">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`w-3 h-3 ${
                  i < (card.rating || 5)
                    ? "fill-amber-400 text-amber-400"
                    : "fill-slate-600 text-slate-600"
                }`}
              />
            ))}
          </div>
        </div>

        {/* LinkedIn icon at top right */}
        <div className="shrink-0 text-[#0077b5]">
          {hasLink ? (
            <a
              href={targetUrl!}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="hover:text-cyan-400 transition-colors inline-block"
            >
              <Linkedin className="w-3.5 h-3.5 fill-current" />
            </a>
          ) : (
            <Linkedin className="w-3.5 h-3.5 fill-current opacity-80" />
          )}
        </div>
      </div>

      {/* Review quote content */}
      <p className="text-[11px] sm:text-xs text-slate-300 leading-snug line-clamp-3 font-normal mt-1.5">
        &ldquo;{card.quote}&rdquo;
      </p>

      {/* Bottom accent gradient line matching reference */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 via-indigo-500 to-blue-500 opacity-90" />
    </div>
  );
}

export default function LeadCaptureModal({
  isOpen,
  onOpenChange,
  title = "Get Started Today",
  subtitle = "Fill the form and our team will reach out to you",
  buttonText,
  source = "modal",
  defaultCourseId,
  defaultCourseName,
  selfPaced,
  livePrice,
  isCorporate = false,
  showCourseSelect = false,
  onSuccess
}: LeadCaptureModalProps) {
  // Fetch real reviews from store (same as Home page)
  const fetchPublicLinkedinReviews = useHomeStore((s) => s.fetchPublicLinkedinReviews);
  const publicReviews = useHomeStore((s) => s.publicLinkedinReviews);

  useEffect(() => {
    if (isOpen && (!publicReviews || publicReviews.length === 0)) {
      fetchPublicLinkedinReviews(undefined, 30);
    }
  }, [isOpen, publicReviews, fetchPublicLinkedinReviews]);

  // Combine real store reviews with defaults
  const reviewsList = useMemo(() => {
    if (publicReviews && Array.isArray(publicReviews) && publicReviews.length > 0) {
      const mapped = publicReviews
        .filter((rev: any) => {
          const content = rev.content || rev.reviewText || rev.review_text || rev.quote || rev.review;
          return content && content.trim().length > 15;
        })
        .map((rev: any, index: number) => ({
          id: rev.id ? String(rev.id) : `store-rev-${index}`,
          name: formatLearnerName(rev.author_name || rev.authorName || rev.reviewerName || rev.reviewer_name || "Verified Learner"),
          role: formatRole(rev.author_title || rev.authorTitle || rev.reviewerHeadline || rev.role || "Placed IT Professional"),
          quote: rev.content || rev.reviewText || rev.review_text || rev.quote || rev.review,
          rating: Number(rev.rating || 5),
          avatarUrl: rev.author_avatar || rev.authorAvatar || rev.reviewerAvatarUrl || rev.avatarUrl || null,
          reviewUrl: rev.reviewUrl || rev.reviewerProfileUrl || rev.profileUrl || null
        }));
      if (mapped.length >= 3) return mapped;
    }
    return DEFAULT_REVIEWS;
  }, [publicReviews]);

  // Unified 4-card gliding queue state:
  // [incoming (above top), slot1 (active), slot2 (secondary), exiting (below bottom)]
  const [cardQueue, setCardQueue] = useState<{
    incoming: ModalReview;
    slot1: ModalReview;
    slot2: ModalReview;
    exiting: ModalReview;
  }>(() => ({
    incoming: (reviewsList[2 % reviewsList.length] || DEFAULT_REVIEWS[2]) as ModalReview,
    slot1: (reviewsList[0] || DEFAULT_REVIEWS[0]) as ModalReview,
    slot2: (reviewsList[1 % reviewsList.length] || DEFAULT_REVIEWS[1]) as ModalReview,
    exiting: (reviewsList[1 % reviewsList.length] || DEFAULT_REVIEWS[1]) as ModalReview,
  }));

  const [currentCounter, setCurrentCounter] = useState(1);
  const [isSliding, setIsSliding] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const nextIndexRef = useRef(3);
  const reviewsListRef = useRef(reviewsList);

  useEffect(() => {
    reviewsListRef.current = reviewsList;
  }, [reviewsList]);

  // Keep queue fresh if live reviews populate
  useEffect(() => {
    if (reviewsList && reviewsList.length >= 2) {
      setCardQueue({
        incoming: (reviewsList[2 % reviewsList.length] || DEFAULT_REVIEWS[2]) as ModalReview,
        slot1: (reviewsList[0] || DEFAULT_REVIEWS[0]) as ModalReview,
        slot2: (reviewsList[1 % reviewsList.length] || DEFAULT_REVIEWS[1]) as ModalReview,
        exiting: (reviewsList[1 % reviewsList.length] || DEFAULT_REVIEWS[1]) as ModalReview,
      });
      nextIndexRef.current = 3 % reviewsList.length;
    }
  }, [reviewsList]);

  // Smooth continuous slide from top to bottom every 3.8s
  useEffect(() => {
    if (!isOpen || isPaused) return;

    const timer = setInterval(() => {
      // 1. Start smooth downward slide
      setIsSliding(true);

      // 2. Complete slide after 700ms and advance queue
      setTimeout(() => {
        const list = reviewsListRef.current;
        if (!list || list.length === 0) return;

        const currNext = nextIndexRef.current;
        const nextReview = (list[currNext % list.length] || DEFAULT_REVIEWS[0]) as ModalReview;

        setCardQueue((prev) => ({
          incoming: nextReview,
          slot1: prev.incoming,
          slot2: prev.slot1,
          exiting: prev.slot2,
        }));

        nextIndexRef.current = (currNext + 1) % list.length;
        setCurrentCounter((prev) => (prev % list.length) + 1);
        setIsSliding(false);
      }, 700);
    }, 3800);

    return () => clearInterval(timer);
  }, [isOpen, isPaused]);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent 
        className="max-w-[96vw] md:max-w-5xl lg:max-w-[1040px] xl:max-w-[1080px] p-0 overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-2xl bg-white text-slate-800 max-h-[92vh] flex flex-col"
        showCloseButton={true}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>

        <div className="grid grid-cols-1 md:grid-cols-12 overflow-y-auto flex-1">
          {/* Left Column: Direct Dialog Panel Surface with Website Midnight Theme */}
          <div className="md:col-span-5 lg:col-span-5 bg-gradient-to-b from-[#020617] via-[#070e24] to-[#020617] p-6 sm:p-7 md:p-8 text-white flex flex-col justify-between relative overflow-hidden border-r border-white/10">
            {/* Ambient Website Aura Glows (Purple & Blue) */}
            <div className="absolute -top-24 -left-24 w-60 h-60 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -right-24 w-60 h-60 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />

            {/* Top Branding & Headers */}
            <div className="relative z-10 mb-2 shrink-0">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center p-1 shadow-sm">
                    <Image 
                      src="/itguru-icon.png" 
                      alt="OnlineITGuru" 
                      width={22} 
                      height={22}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <span className="font-bold text-xs tracking-wider text-white font-inter">
                    Online<span className="text-cyan-400">IT</span>Guru
                  </span>
                </div>
              </div>

              {/* User Customized Headline */}
              <div className="mb-2.5">
                <h2 className="text-lg sm:text-xl font-semibold tracking-tight text-white leading-tight">
                  Build Skills.Get Certified.Get Hired.
                </h2>
                <p className="text-[11px] text-slate-300/80 leading-normal mt-1">
                  Industry-aligned courses with guaranteed placement support. Learn from top experts, build real-world projects, and land your dream job in tech.
                </p>
                {defaultCourseName && (
                  <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300 text-[11px] font-semibold">
                    <GraduationCap className="w-3 h-3" />
                    <span className="truncate max-w-[210px]">{defaultCourseName}</span>
                  </div>
                )}
              </div>

              {/* Status Header */}
              <div className="flex items-center justify-between text-[10px] font-bold tracking-wider uppercase text-cyan-300 pt-2 pb-1.5 border-t border-white/10 mb-2">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3 h-3 text-cyan-400" /> 
                  Live Student Feedback
                </span>
                <span className="flex items-center gap-1 text-[9px] text-emerald-300 lowercase font-medium bg-emerald-500/10 px-1.5 py-0.5 rounded-full border border-emerald-400/20">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  live
                </span>
              </div>
            </div>

            {/* Middle: The Two Cards (Spacious, physically gliding down without stopping midway or clipping) */}
            <div 
              className="relative z-10 flex-1 my-1.5 select-none overflow-hidden h-[308px]"
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
            >
              {/* Soft feather edges at top and bottom */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-gradient-to-b from-[#020617] to-transparent z-20" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2 bg-gradient-to-t from-[#020617] to-transparent z-20" />

              {/* Single unified conveyor track: glides down +160px smoothly */}
              <div
                className="absolute inset-x-0 flex flex-col gap-3"
                style={{
                  top: -160,
                  transform: isSliding ? "translateY(160px)" : "translateY(0px)",
                  transition: isSliding ? "transform 700ms cubic-bezier(0.22, 1, 0.36, 1)" : "none",
                  willChange: "transform"
                }}
              >
                {/* 1. Incoming Card: Slides from top into Slot 1 */}
                <ReviewCardItem card={cardQueue.incoming} isHighlighted={isSliding} />

                {/* 2. Slot 1 Card: Slides from Slot 1 into Slot 2 */}
                <ReviewCardItem card={cardQueue.slot1} isHighlighted={!isSliding} />

                {/* 3. Slot 2 Card: Slides from Slot 2 out the bottom */}
                <ReviewCardItem card={cardQueue.slot2} isHighlighted={false} />

                {/* 4. Exiting Card: Buffer at bottom */}
                <ReviewCardItem card={cardQueue.exiting} isHighlighted={false} />
              </div>
            </div>
          </div>

          {/* Right Column: Lead Capture Form */}
          <div className="md:col-span-7 lg:col-span-7 p-6 sm:p-8 md:p-10 flex flex-col justify-center bg-slate-50/70">
            {/* Header Text */}
            <div className="mb-5">
              <div className="flex items-center gap-2.5 mb-1.5">
                <h3 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight font-inter">
                  {title}
                </h3>
                <span className="h-2.5 w-2.5 rounded-full bg-cyan-500 animate-pulse border border-white" />
              </div>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                {subtitle}
              </p>
            </div>

            {/* Form */}
            <ContactForm
              showTitle={false}
              showCourseSelect={showCourseSelect}
              compact={true}
              theme="light"
              source={source}
              defaultCourseId={defaultCourseId}
              defaultCourseName={defaultCourseName}
              selfPaced={selfPaced}
              livePrice={livePrice}
              isCorporate={isCorporate}
              buttonText={buttonText || (isCorporate ? "Request Corporate Quote" : "Book Free Demo")}
              className="p-0 bg-transparent border-0 shadow-none max-w-full"
              onSuccess={() => {
                onSuccess?.();
                onOpenChange(false);
              }}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
