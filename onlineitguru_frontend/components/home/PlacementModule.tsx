"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import LeadCaptureModal from "@/components/modals/LeadCaptureModal";

const partners = [
    { name: "Google", logo: "/logos/google.svg" },
    { name: "Microsoft", logo: "/logos/microsoft.svg" },
    { name: "Amazon", logo: "/logos/amazon.svg" },
    { name: "Meta", logo: "/logos/meta.svg" },
    { name: "Netflix", logo: "/logos/netflix.svg" },
    { name: "Apple", logo: "/logos/apple.svg" },
];

const stats = [
    { label: "Partner Companies", value: "200+" },
    { label: "Highest Package", value: "$120K" },
    { label: "Average Hike", value: "75%" },
    { label: "Placement Rate", value: "98%" },
];

interface PlacementModuleProps {
    theme?: "light" | "dark";
    courseId?: string;
    courseName?: string;
    livePrice?: number;
}

export default function PlacementModule({
    theme = "dark",
    courseId,
    courseName,
    livePrice
}: PlacementModuleProps) {
    const isLight = theme === "light";
    const [isOpen, setIsOpen] = useState(false);

    return (
        <section className={isLight
            ? "py-16 md:py-20 bg-indigo-50 text-slate-800 overflow-hidden relative border-t border-b border-indigo-100/60"
            : "py-24 bg-[#020617] text-white overflow-hidden relative"
        }>
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className={isLight
                    ? "absolute top-[-10%] right-[-10%] w-[600px] h-[600px] bg-indigo-100/40 rounded-full blur-[120px]"
                    : "absolute top-[-10%] right-[-10%] w-[600px] h-[600px] bg-pink-600/10 rounded-full blur-[120px]"
                } />
                <div className={isLight
                    ? "absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] bg-purple-100/40 rounded-full blur-[120px]"
                    : "absolute bottom-[-10%] left-[-10%] w-[600px] h-[600px] bg-purple-600/10 rounded-full blur-[120px]"
                } />
            </div>

            <div className="mx-auto max-w-7xl px-6 lg:px-8 relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-18 items-center">
                    <div>

                        <h2 className={isLight
                            ? "inline-block px-4 py-1.5 mb-4 text-sm font-semibold text-purple-600 bg-purple-100 border border-purple-200 rounded-full"
                            : "inline-block px-6 py-2 mb-6 text-sm font-semibold text-purple-400 bg-purple-500/10 border border-purple-500/30 rounded-full shadow-lg"
                        }>
                            Why Choose Us
                        </h2>

                        <p className={isLight
                            ? "mt-2 text-3xl font-bold tracking-tight sm:text-3xl font-inter text-slate-900 md:whitespace-nowrap"
                            : "mt-2 text-3xl font-bold tracking-tight sm:text-3xl font-inter text-white md:whitespace-nowrap"
                        }>
                            Master Your Future with <span className={isLight
                                ? "bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent"
                                : "bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent"
                            }>OnlineITGuru</span>
                        </p>
                        <p className={isLight ? "mt-6 text-lg leading-8 text-slate-600 font-inter" : "mt-6 text-lg leading-8 text-slate-300 font-inter"}>
                            We don&apos;t just provide courses; we build careers. From expert-led live training to dedicated placement support, discover why thousands of professionals trust us for their digital transformation journey.
                        </p>

                        <div className="mt-10 grid grid-cols-2 gap-8">
                            {stats.map((stat) => (
                                <div key={stat.label}>
                                    <p className={isLight ? "text-3xl font-bold font-inter text-indigo-600" : "text-3xl font-bold font-inter text-white"}>{stat.value}</p>
                                    <p className={isLight ? "text-sm text-slate-500 uppercase tracking-wide font-medium font-inter" : "text-sm text-slate-400 uppercase tracking-wide font-medium font-inter"}>{stat.label}</p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className={isLight
                        ? "bg-white p-8 rounded-3xl border border-slate-200/60 shadow-lg shadow-indigo-500/5 relative overflow-hidden"
                        : "bg-white/5 p-8 rounded-3xl backdrop-blur-md border border-white/10 shadow-2xl relative overflow-hidden"
                    }>
                            <div className={isLight
                                ? "absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"
                                : "absolute top-0 right-0 w-32 h-32 bg-purple-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"
                            } />

                            <p className={isLight
                                ? "text-center text-[12px] font-bold tracking-[0.2em] text-purple-600 mb-10"
                                : "text-center text-[12px] font-bold tracking-[0.2em] text-purple-400 mb-10"
                            }>
                                Reliable Career Partners
                            </p>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                                {partners.map((partner) => (
                                    <div key={partner.name} className={isLight
                                        ? "flex flex-col items-center justify-center grayscale hover:grayscale-0 transition-all duration-500 opacity-70 hover:opacity-100 group"
                                        : "flex flex-col items-center justify-center grayscale hover:grayscale-0 transition-all duration-500 opacity-40 hover:opacity-100 group"
                                    }>
                                        <div className={isLight
                                            ? "h-14 w-full bg-slate-50/80 text-slate-800 rounded-2xl flex items-center justify-center text-sm font-semibold border border-slate-100 shadow-sm group-hover:border-purple-500/30 group-hover:bg-purple-50/50 group-hover:text-purple-600 transition-all"
                                            : "h-14 w-full bg-white/5 rounded-2xl flex items-center justify-center text-xs font-bold border border-white/5 group-hover:border-purple-500/30 group-hover:bg-white/10 group-hover:text-purple-400 transition-all"
                                        }>
                                            {partner.name}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="mt-8 flex justify-center">
                                <button
                                    onClick={() => setIsOpen(true)}
                                    className="w-full h-12 sm:h-14 rounded-2xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold text-sm sm:text-base md:text-lg px-4 flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.99] transition-all cursor-pointer shadow-lg shadow-purple-500/20 border-0"
                                >
                                    <span className="whitespace-nowrap">Request Free Demo</span>
                                    <Send className="w-4 h-4 shrink-0" />
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

            <LeadCaptureModal
                isOpen={isOpen}
                onOpenChange={setIsOpen}
                title="Get Started Today"
                subtitle="Fill the form and our team will reach out to you"
                buttonText="Book Free Demo"
                source={courseId ? "course_placement_form" : "home"}
                defaultCourseId={courseId}
                defaultCourseName={courseName}
                livePrice={livePrice}
            />
        </section>
    );
}
