

"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Calendar, Clock3, Zap, CheckCircle2, Users, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CourseDetail, CourseSection, useHomeStore } from "@/store/homeStore";
import EnrollModal from "../EnrollModal";
import LeadCaptureModal from "@/components/modals/LeadCaptureModal";
import { useAdminStore } from "@/store/adminStore";

// Helper to parse JSON content safely with global section fallback
function parseSectionContent(sec: any) {
    if (!sec) return [];
    let content = [];
    try {
        if (sec.content) {
            if (typeof sec.content === 'string') {
                if (sec.content.trim() !== "" && sec.content !== "[]") {
                    content = JSON.parse(sec.content);
                }
            } else if (Array.isArray(sec.content)) {
                content = sec.content;
            }
        }
    } catch { }
    if ((!Array.isArray(content) || content.length === 0) && sec.section?.content) {
        try {
            if (typeof sec.section.content === 'string') {
                if (sec.section.content.trim() !== "" && sec.section.content !== "[]") {
                    content = JSON.parse(sec.section.content);
                }
            } else if (Array.isArray(sec.section.content)) {
                content = sec.section.content;
            }
        } catch { }
    }
    return Array.isArray(content) ? content : [];
}

function formatDate(dateStr: string) {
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
    } catch { }
    return dateStr;
}

export default function EnrollmentSection({ course, sections }: { course: CourseDetail; sections: CourseSection[] }) {
    const router = useRouter();
    const [showEnroll, setShowEnroll] = useState(false);
    const [isDemoOpen, setIsDemoOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<"online" | "corporate">("online");
    const [apiBatches, setApiBatches] = useState<any[]>([]);
    const [IsOpen, setIsOpen] = useState(false)

    const { fetchPublicBatches } = useAdminStore();
    const globalOffer = useHomeStore((s) => s.globalOffer);

    useEffect(() => {
        async function fetchBatches() {
            try {
                const items = await fetchPublicBatches(100);

                if (items && items.length > 0) {
                    const relevantBatches = items.filter((b: any) =>
                        b.courseId === course.id || !b.courseId
                    );

                    relevantBatches.sort((a: any, b: any) => {
                        if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
                        return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
                    });

                    setApiBatches(relevantBatches);
                }
            } catch (e) {
                console.error("Failed to fetch upcoming batches", e);
            }
        }
        fetchBatches();
    }, [course.id, fetchPublicBatches]);

    const batchSection = sections.find(s => s.view === 'schedule-card-list' || s.title.toLowerCase().includes('batch'));
    const rawBatches = parseSectionContent(batchSection);
    // Filter out uninitialized or placeholder batches
    const dynamicBatches = rawBatches.filter((b: any) => {
        if (!b) return false;
        return (b.date && String(b.date).trim() !== "") || (b.time && String(b.time).trim() !== "");
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const formattedApiBatches = apiBatches.map(b => {
        let isExpired = false;
        if (b.startDate) {
            try {
                const batchDate = new Date(b.startDate);
                if (!isNaN(batchDate.getTime())) {
                    batchDate.setHours(0, 0, 0, 0);
                    isExpired = batchDate.getTime() <= today.getTime();
                }
            } catch { }
        }
        let timingStr = b.timing || "";
        if (timingStr && !/IST/i.test(timingStr)) {
            timingStr = `${timingStr} (IST)`;
        }
        return {
            date: b.startDate,
            type: b.name,
            time: timingStr,
            seats: 20,
            mode: b.timezone || "Asia/Kolkata",
            status: (b.isActive && !isExpired) ? "Open" : "Closed",
            week_label: b.name
        };
    });

    const rawDisplayBatches = formattedApiBatches.length > 0 ? formattedApiBatches : dynamicBatches;

    const displayBatches = rawDisplayBatches.filter((b: any) => {
        if (!b.date) return true;
        try {
            const batchDate = new Date(b.date);
            if (isNaN(batchDate.getTime())) return true;
            batchDate.setHours(0, 0, 0, 0);
            return batchDate.getTime() > today.getTime();
        } catch {
            return true;
        }
    });

    if (displayBatches.length === 0) {
        return null;
    }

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
                    liveDiscountPercentage: courseOffer.livePrice !== null && courseOffer.livePrice !== undefined ? Number(courseOffer.livePrice) : null,
                    message: courseOffer.message
                };
            }
        }

        if (globalOffer) {
            const start = new Date(globalOffer.fromDate);
            start.setHours(0, 0, 0, 0);
            const end = new Date(globalOffer.toDate);
            end.setHours(23, 59, 59, 999);
            if (now >= start && now <= end) {
                return {
                    discountPercentage: Number(globalOffer.price || globalOffer.discountPercentage || 0),
                    liveDiscountPercentage: globalOffer.livePrice !== null && globalOffer.livePrice !== undefined ? Number(globalOffer.livePrice) : null,
                    message: globalOffer.message
                };
            }
        }
        return null;
    })();

    const livePriceVal = Number(course.livePrice || (course as any).liveOnlinePrice || 0);
    const liveDiscount = (activeOffer?.liveDiscountPercentage !== null && activeOffer?.liveDiscountPercentage !== undefined)
        ? activeOffer.liveDiscountPercentage
        : (activeOffer?.discountPercentage || 0);

    const liveDiscountedVal = activeOffer
        ? Math.round(livePriceVal * (1 - liveDiscount / 100))
        : livePriceVal;

    const hasDiscount = activeOffer !== null && liveDiscount > 0;

    const price = liveDiscountedVal.toLocaleString("en-IN");
    const originalPrice = livePriceVal.toLocaleString("en-IN");

    return (
        <div className="space-y-5">
            {/* Header and Tab Control */}
            <div className="text-center md:text-left space-y-4">

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <h2 className="text-3xl md:text-3xl font-bold text-slate-900 font-inter">
                        Instructor-Led Online Training
                    </h2>
                    <div className="inline-flex p-1.5 bg-white backdrop-blur-sm rounded-full border border-slate-200 self-center md:self-auto">
                        <button
                            onClick={() => setActiveTab("online")}
                            className={`px-6 py-2.5 text-sm font-bold rounded-full transition-all duration-300 ${activeTab === "online"
                                ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-md shadow-indigo-500/10"
                                : "text-slate-600 hover:text-slate-900"
                                }`}
                        >
                            Online Classroom
                        </button>
                        <button
                            onClick={() => setActiveTab("corporate")}
                            className={`px-6 py-2.5 text-sm font-bold rounded-full transition-all duration-300 ${activeTab === "corporate"
                                ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-md shadow-indigo-500/10"
                                : "text-slate-600 hover:text-slate-900"
                                }`}
                        >
                            Corporate Training
                        </button>
                    </div>
                </div>
            </div>

            {/* Tab Panels */}
            <div className="transition-all duration-300">
                {activeTab === "online" ? (
                    <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-50/50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 group-hover:bg-indigo-100/50 transition-colors" />
                        <div className="relative z-10 grid md:grid-cols-2 gap-8 items-stretch">
                            {/* Left Side: Cohorts */}
                            <div className="flex flex-col justify-between h-full space-y-5">
                                <div className="space-y-4">
                                    <div>
                                        <h4 className="text-lg font-bold uppercase tracking-wider text-indigo-600 pb-2">Next Cohorts</h4>
                                        <p className="text-slate-500 text-sm leading-relaxed">
                                            Join a live cohort, learn with industry experts, and advance your career.
                                        </p>
                                    </div>

                                    <div className="space-y-3">

                                        {displayBatches.slice(0, 3).map((b: any, i: number) => (
                                            <div key={i} className="p-3.5 px-4 rounded-2xl bg-slate-50 border border-slate-100 hover:border-indigo-300 hover:bg-white hover:shadow-md transition-all duration-300">
                                                <div className="flex justify-between items-start mb-3 gap-3">
                                                    <div className="flex flex-col gap-1">
                                                        <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-0.5">COHORT 0{i + 1}</span>
                                                        <span className="text-base font-extrabold text-slate-900">{formatDate(b.date)}</span>
                                                    </div>
                                                    <div className="flex items-center gap-2.5">
                                                        <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-indigo-50 text-indigo-600 border border-indigo-100">
                                                            {b.week_label || b.type || "Weekday"}
                                                        </span>
                                                        <span className="px-2 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
                                                            {b.status || "Filling Fast"}
                                                        </span>
                                                    </div>
                                                </div>
                                                <div className="flex items-center gap-2 text-xs text-slate-600">
                                                    <Clock3 className="h-3.5 w-3.5 text-indigo-400" />
                                                    <span className="font-semibold">{b.time || "Timings TBA"}</span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="pt-4 border-t border-slate-100">
                                    <Button
                                        onClick={() => setIsDemoOpen(true)}
                                        className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold py-5 rounded-xl transition-all shadow-[0_4px_15px_rgba(99,102,241,0.2)] border-0 active:scale-95 cursor-pointer"
                                    >
                                        Book a demo
                                    </Button>
                                </div>
                            </div>

                            {/* Right Side: Complete Live Program Card */}
                            <div className="bg-gradient-to-br from-[#0f1f45] to-[#1a3270] rounded-2xl p-8 text-white relative overflow-hidden shadow-xl flex flex-col justify-between h-full border border-indigo-500/20">
                                <div className="absolute top-0 right-0 p-8 opacity-10">
                                    <Zap className="h-32 w-32 rotate-12" />
                                </div>
                                <div className="relative z-10 flex flex-col justify-between h-full space-y-6">
                                    <div>
                                        <div className="flex items-center gap-2 mb-4">
                                            <span className="px-3 py-1 bg-indigo-500/30 border border-indigo-400/30 rounded-full text-[10px] font-bold uppercase tracking-widest text-indigo-200">
                                                Best Value
                                            </span>
                                        </div>
                                        <h3 className="text-xl font-bold mb-2 font-inter">Live Program Highlights</h3>
                                        <p className="text-indigo-200/80 text-xs mb-6 leading-relaxed">
                                            Full access to live training, real-world projects, and lifetime support.
                                        </p>
                                        <ul className="space-y-3 mb-6">
                                            {["Industry-relevant curriculum", "Hands-on projects and labs", "Resume and interview support", "Job assistance"].map((f, i) => (
                                                <li key={i} className="flex items-center gap-2.5 text-sm text-indigo-100 font-semibold">
                                                    <CheckCircle2 className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                                                    {f}
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                    <div>
                                        <div className="flex items-baseline gap-3 mb-6 flex-wrap">
                                            <span className="text-3xl font-black font-inter text-white">₹{price}</span>
                                            {hasDiscount && (
                                                <>
                                                    <span className="text-lg text-slate-400 line-through font-medium">₹{originalPrice}</span>
                                                    <span className="text-xs font-black text-rose-400 bg-rose-400/10 px-2 py-0.5 rounded-full border border-rose-400/20">
                                                        {liveDiscount}% OFF
                                                    </span>
                                                </>
                                            )}
                                        </div>
                                        <Button
                                            onClick={() => router.push(`/enroll?courseId=${course.id}&price=${price}&title=${encodeURIComponent(course.title)}&priceType=live_online&originalPrice=${livePriceVal}&discount=${liveDiscount}&slug=${course.slug || ''}`)}
                                            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-black text-sm py-7 rounded-2xl shadow-xl transition-all active:scale-95 uppercase tracking-wider cursor-pointer border-0"
                                        >
                                            ENROLL NOW
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div className="bg-gradient-to-br from-[#0f1f45] to-[#1a3270] rounded-3xl p-10 text-white relative overflow-hidden border border-white/10">
                        <div className="absolute top-0 right-0 p-10 opacity-10">
                            <Users className="h-40 w-40" />
                        </div>
                        <div className="relative z-10 grid md:grid-cols-2 gap-10 items-center">
                            <div>
                                <h3 className="text-3xl font-bold font-inter mb-4">Corporate Training</h3>
                                <p className="text-slate-400 text-lg mb-6 leading-relaxed">
                                    Upskill your team with customized training programs tailored to your company's specific needs and goals.
                                </p>
                                <ul className="space-y-4 mb-8">
                                    {["Customized Curriculum", "Flexible Scheduling", "Group Discounts", "Post-Training Support"].map((f, i) => (
                                        <li key={i} className="flex items-center gap-3 text-slate-300 font-medium">
                                            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                                            {f}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                            <div className="flex flex-col items-center justify-center bg-white/5 backdrop-blur-md rounded-2xl p-8 border border-white/10">
                                <MessageSquare className="h-12 w-12 text-indigo-400 mb-4" />
                                <h4 className="text-xl font-bold mb-2">Need a custom plan?</h4>
                                <p className="text-slate-400 text-sm text-center mb-8">Our learning experts will help you design the perfect training roadmap for your organization.</p>
                                <Button
                                    onClick={() => setIsOpen(true)}
                                    className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold py-6 rounded-xl shadow-[0_4px_15px_rgba(99,102,241,0.3)] border-0 active:scale-95 transition-all cursor-pointer"
                                >
                                    Request a Quote
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <EnrollModal isOpen={showEnroll} onClose={() => setShowEnroll(false)} price={price} courseTitle={course.title} courseId={course.id} />
            <LeadCaptureModal
                isOpen={IsOpen}
                onOpenChange={setIsOpen}
                title="Corporate Training"
                subtitle="Fill the form and our corporate team will reach out to you"
                buttonText="Request Corporate Quote"
                isCorporate={true}
                source="corporate_training_modal"
                defaultCourseId={course.id}
                defaultCourseName={course.title}
            />
            <LeadCaptureModal
                isOpen={isDemoOpen}
                onOpenChange={setIsDemoOpen}
                title="Book a Demo"
                subtitle="Fill the form and our team will reach out to you"
                buttonText="Book Free Demo"
                source="cohort_demo_modal"
                defaultCourseId={course.id}
                defaultCourseName={course.title}
            />
        </div>
    );
}
