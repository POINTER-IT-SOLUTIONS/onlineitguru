"use client";

import { useEffect, useRef, useState } from "react";
import {
    BookOpen, Layers, Video, Calendar, HelpCircle,
    Star, Award, ChevronRight, Lock, PlayCircle,
    CheckCircle2, Users, MapPin, Clock3,
    BarChart2, TrendingUp, Zap, MessageSquare,
    BadgeCheck, Phone, Download,
    Monitor, Layout, Target, ListChecks, Briefcase,
    Headphones, MonitorCloud
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CourseDetail, CourseSection, useHomeStore } from "@/store/homeStore";
import OfferCountdown from "./OfferCountdown";
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import LeadCaptureModal from "@/components/modals/LeadCaptureModal";

// ── Section Components ──────────────────────────────────────────────────────
import OverviewSection from "./sections/OverviewSection";
import SyllabusSection from "./sections/SyllabusSection";
import ProjectsSection from "./sections/ProjectsSection";
import EnrollmentSection from "./sections/EnrollmentSection";
import FaqSection from "./sections/FaqSection";
import ReviewsSection from "./sections/ReviewsSection";
import CertificationSection from "./sections/CertificationSection";
import SkillsAndTools from "./sections/SkillsAndTools";
import HiringSprints from "./sections/HiringSprints";
import JobOutlook from "./sections/JobOutlook";
import ObjectivesSection from "./sections/ObjectivesSection";
import { useRouter } from "next/navigation";

interface Props {
    course: CourseDetail;
    sections: CourseSection[];
}

const FIXED_NAV_ITEMS = [
    { id: "syllabus", label: "Course Curriculum", icon: BookOpen },
    { id: "handsonprojects", label: "Hands-on Projects", icon: MonitorCloud  },
    { id: "skills", label: "Skills & Tools", icon: ListChecks },
    { id: "upcomingcohort", label: "Upcoming Cohort", icon: Calendar },
    { id: "outlook", label: "Job Outlook", icon: TrendingUp },
    { id: "hiring", label: "Hiring Sprints", icon: Briefcase },
    { id: "certification", label: "Certification", icon: Award },
    { id: "reviews", label: "Learner Reviews", icon: Star },
];

export default function CourseContentPanel({ course, sections, }: Props) {
    const [activeId, setActiveId] = useState("syllabus");
    const [isDemoOpen, setIsDemoOpen] = useState(false);
    const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
    const containerRef = useRef<HTMLDivElement>(null);
    const router = useRouter();
    const globalOffer = useHomeStore((s) => s.globalOffer);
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

    const navItems = FIXED_NAV_ITEMS.filter(item => {
        const secList = sections || [];
        if (item.id === "syllabus") {
            const matchingSecs = secList.filter(s =>
                s.view === 'title-rich-description' ||
                s.title?.toLowerCase().includes('syllab') ||
                (s as any).linked_section_title?.toLowerCase().includes('syllab') ||
                s.section?.title?.toLowerCase().includes('syllab')
            );
            const syllabusApiSection = matchingSecs.find(s => {
                try {
                    const parsed = s.content && typeof s.content === 'string' ? JSON.parse(s.content) : s.content;
                    return Array.isArray(parsed) && parsed.length > 0;
                } catch { return false; }
            });
            return !!syllabusApiSection;
        }
        if (item.id === "handsonprojects") {
            const projectApiSection = secList.find(s =>
                s.view === 'title-description-card' ||
                s.title?.toLowerCase().includes('projects')
            );
            if (!projectApiSection) return false;
            try {
                const parsed = projectApiSection.content && typeof projectApiSection.content === 'string' ? JSON.parse(projectApiSection.content) : projectApiSection.content;
                return Array.isArray(parsed) && parsed.length > 0;
            } catch { return false; }
        }
        if (item.id === "skills") {
            const skillsSection = secList.find(s =>
                s.view === "skills-and-tools" ||
                (s.section as any)?.code === "com.sadguru.SkillsAndTools" ||
                s.title?.toLowerCase().includes("skill") ||
                s.title?.toLowerCase().includes("tool")
            );
            if (!skillsSection) return false;
            try {
                const parsed = skillsSection.content && typeof skillsSection.content === 'string' ? JSON.parse(skillsSection.content) : skillsSection.content;
                return Array.isArray(parsed) && parsed.length > 0;
            } catch { return false; }
        }
        if (item.id === "upcomingcohort") {
            const batchSection = secList.find(s => s.view === 'schedule-card-list' || s.title?.toLowerCase().includes('batch') || s.title?.toLowerCase().includes('cohort'));
            return !!batchSection;
        }
        if (item.id === "outlook") {
            const outlookSection = secList.find(s =>
                (s.section as any)?.code === "com.sadguru.JobOutlook" ||
                s.title?.toLowerCase() === "job outlook"
            );
            if (!outlookSection) return false;
            try {
                const parsed = outlookSection.content && typeof outlookSection.content === 'string' ? JSON.parse(outlookSection.content) : outlookSection.content;
                return Array.isArray(parsed) && parsed.length > 0;
            } catch { return false; }
        }
        if (item.id === "hiring") {
            const hiringSection = secList.find(s =>
                (s.section as any)?.code === "com.sadguru.HiringSprints" ||
                s.title?.toLowerCase() === "hiring sprints"
            );
            if (!hiringSection) return false;
            try {
                const parsed = hiringSection.content && typeof hiringSection.content === 'string' ? JSON.parse(hiringSection.content) : hiringSection.content;
                return Array.isArray(parsed) && parsed.length > 0;
            } catch { return false; }
        }
        if (item.id === "reviews") {
            return true;
        }
        if (item.id === "certification") {
            return true;
        }
        return true;
    }).map(item => ({
        ...item,
        label: item.label
    }));

    /* ── Scroll-spy via IntersectionObserver ── */
    useEffect(() => {
        const observers: IntersectionObserver[] = [];
        navItems.forEach(({ id }) => {
            const el = sectionRefs.current[id];
            if (!el) return;
            const obs = new IntersectionObserver(
                ([entry]) => { if (entry.isIntersecting) setActiveId(id); },
                { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
            );
            obs.observe(el);
            observers.push(obs);
        });
        return () => observers.forEach((o) => o.disconnect());
    }, [navItems]);

    /* ── Smooth scroll on nav click ── */
    const scrollTo = (id: string) => {
        const el = sectionRefs.current[id];
        if (!el) return;
        const offset = 120; // navbar + sticky nav height
        const top = el.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: "smooth" });
    };

    const priceNum = Number(course.price || (course as any).selfPacedPrice || 0);
    const originalPriceNum = Number(course.livePrice || (course as any).liveOnlinePrice || 0);

    return (
        <section className=" border-t border-slate-100">
            <div className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
                <div className="flex gap-0 lg:gap-12 relative">

                    {/* ─── LEFT: Sticky Sidebar ─── */}
                    <aside className="hidden lg:block w-72 flex-shrink-0">
                        <div className="sticky top-20 py-10">

                            {/* Nav list */}
                            <nav className="rounded-lg overflow-hidden shadow-sm bg-white border border-slate-100">
                                <ul className="divide-y divide-slate-100">
                                    {navItems.map(({ id, label, icon: Icon }) => {
                                        const active = activeId === id;
                                        return (
                                            <li key={id} className="relative">
                                                {active && (
                                                    <span className="absolute left-0 top-0 bottom-0 w-1 bg-indigo-600 rounded-r-full" />
                                                )}
                                                <button
                                                    onClick={() => scrollTo(id)}
                                                    className={cn(
                                                        "w-full flex items-center gap-3.5 px-5 py-4 text-sm font-semibold transition-all duration-200 group cursor-pointer",
                                                        active ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-50 hover:text-indigo-600"
                                                    )}
                                                >
                                                    <Icon className={cn("h-4 w-4 flex-shrink-0 transition-colors", active ? "text-indigo-600" : "text-slate-400 group-hover:text-indigo-500")} />
                                                    <span className="text-left">{label}</span>
                                                    <ChevronRight className={cn("ml-auto h-4 w-4 transition-all flex-shrink-0", active ? "text-indigo-500 translate-x-0.5" : "text-slate-300 group-hover:text-indigo-400 group-hover:translate-x-0.5")} />
                                                </button>
                                            </li>
                                        );
                                    })}
                                </ul>
                            </nav>

                            {/* Enrollment / Offer Card */}
                            {activeOffer && activeOffer.discountPercentage > 0 ? (
                                <div className="mt-6 bg-white border border-gray-100 rounded-2xl p-5 shadow-sm space-y-4 text-slate-800 relative overflow-hidden">
                                    <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
                                        <Clock3 className="h-24 w-24 text-rose-500" />
                                    </div>
                                    <div className="space-y-2 text-center relative z-10">
                                        <h5 className="text-xs font-black uppercase tracking-wider bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent animate-pulse">
                                            {activeOffer.message || `Enroll today and save ${activeOffer.discountPercentage}% off on your course tuition fees.`}
                                        </h5>
                                    </div>
                                    {activeOffer.toDate && (
                                        <OfferCountdown toDate={activeOffer.toDate} variant="purple" />
                                    )}
                                    <Button
                                        className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold py-5 rounded-xl shadow-[0_4px_15px_rgba(99,102,241,0.3)] border-0 active:scale-95 transition-all cursor-pointer"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            const selfPacedDiscountPct = activeOffer.discountPercentage;
                                            const discountedSelfPacedPrice = Math.round(priceNum * (1 - selfPacedDiscountPct / 100));
                                            router.push(`/enroll?courseId=${course.id}&price=${discountedSelfPacedPrice}&title=${encodeURIComponent(course.title)}&priceType=self_paced&originalPrice=${priceNum}&discount=${selfPacedDiscountPct}&slug=${course.slug || ''}`);
                                        }}
                                    >
                                        Enroll Now
                                    </Button>
                                </div>
                            ) : (
                                <div className="mt-6 bg-white border border-gray-100 rounded-2xl p-5 shadow-sm space-y-4 text-slate-800 relative overflow-hidden">
                                    <div className="space-y-1 text-center">
                                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Self-Paced Training</p>
                                        <p className="text-2xl font-black text-slate-900 font-inter">₹{priceNum.toLocaleString("en-IN")}</p>
                                    </div>
                                    <Button
                                        className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold py-5 rounded-xl shadow-[0_4px_15px_rgba(99,102,241,0.3)] border-0 active:scale-95 transition-all cursor-pointer"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            router.push(`/enroll?courseId=${course.id}&price=${priceNum}&title=${encodeURIComponent(course.title)}&priceType=self_paced&originalPrice=${priceNum}&discount=0&slug=${course.slug || ''}`);
                                        }}
                                    >
                                        Enroll Now
                                    </Button>
                                </div>
                            )}
                        </div>
                    </aside>

                    {/* ─── RIGHT: Scrollable Sections ─── */}
                    <div ref={containerRef} className="flex-1 min-w-0 py-4 space-y-0">
                        {/* Course Overview rendered statically at the top as an introduction */}
                        <div className="pb-8 border-b border-slate-100 mb-8 pt-4">
                            <OverviewSection course={course} />
                        </div>

                        {navItems.map(({ id }, idx) => (
                            <section
                                key={id}
                                id={id}
                                ref={(el) => { sectionRefs.current[id] = el; }}
                                className={cn(
                                    "scroll-section pb-8",
                                    idx < navItems.length - 1 ? "border-b border-slate-100 mb-8" : ""
                                )}
                            >
                                {id === "syllabus" && <SyllabusSection course={course} sections={sections || course?.sections || []} />}
                                {id === "handsonprojects" && <ProjectsSection course={course} sections={sections || course?.sections || []} />}
                                {id === "skills" && <SkillsAndTools sections={sections || course?.sections || []} courseName={course.title} />}
                                {id === "upcomingcohort" && <EnrollmentSection course={course} sections={sections || course?.sections || []} />}
                                {id === "outlook" && <JobOutlook sections={sections || course?.sections || []} course={course} />}
                                {id === "hiring" && <HiringSprints course={course} sections={sections || course?.sections || []} />}
                                {id === "reviews" && <ReviewsSection course={course} />}
                                {id === "certification" && <CertificationSection course={course} />}
                            </section>
                        ))}
                    </div>
                </div>
            </div>

            {/* Mobile bottom tab bar */}
            <div className="lg:hidden fixed bottom-12 inset-x-0 z-40 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 shadow-2xl px-3 py-2 flex items-center justify-center">
                <div className="flex items-center overflow-x-auto no-scrollbar gap-1 min-w-0 flex-1 justify-around py-0.5">
                    {navItems.map(({ id, label, icon: Icon }) => {
                        const active = activeId === id;
                        return (
                            <button
                                key={id}
                                onClick={() => scrollTo(id)}
                                className={cn(
                                    "flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 text-[10px] font-semibold flex-shrink-0 transition-all rounded-lg cursor-pointer",
                                    active ? "text-indigo-400 bg-white/10" : "text-slate-400 hover:text-white"
                                )}
                            >
                                <Icon className="h-3.5 w-3.5" />
                                <span className="whitespace-nowrap">{label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            <LeadCaptureModal
                isOpen={isDemoOpen}
                onOpenChange={setIsDemoOpen}
                title="Book a Demo"
                subtitle="Fill the form and our team will reach out to you"
                buttonText="Book Free Demo"
                source="sidebar_demo_modal"
                defaultCourseId={course.id}
                defaultCourseName={course.title}
            />
        </section>
    );
}
