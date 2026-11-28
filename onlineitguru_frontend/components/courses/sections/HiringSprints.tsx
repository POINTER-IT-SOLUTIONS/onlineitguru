"use client";

import React, { useRef } from 'react';
import { motion } from "framer-motion";
import { Briefcase, MapPin, Clock, UserCheck, ArrowLeft, ArrowRight } from "lucide-react";
import * as LucideIcons from "lucide-react";

const SPRINTS_DATA = [
    {
        company: "LawSikho",
        role: "Data Analyst",
        location: "Remote",
        type: "Full-time",
        experience: "Fresher",
        logo: "https://cdn.simpleicons.org/python/3776AB"
    },
    {
        company: "PayU",
        role: "Business Analyst",
        location: "Gurgaon",
        type: "Full-time",
        experience: "Experienced",
        logo: "https://cdn.simpleicons.org/python/3776AB"
    },
    {
        company: "Tech Mahindra",
        role: "AI Data Scientist",
        location: "Mohali",
        type: "Full-time",
        experience: "Experienced",
        logo: "https://cdn.simpleicons.org/python/3776AB"
    }
];
import { CourseDetail } from '@/store/homeStore';

const DYNAMIC_SPRINTS: Record<string, typeof SPRINTS_DATA> = {
    salesforce: [
        {
            company: "Accenture",
            role: "Salesforce Developer",
            location: "Bangalore",
            type: "Full-time",
            experience: "1-3 Years",
            logo: "https://cdn.simpleicons.org/accenture/A100FF"
        },
        {
            company: "Cognizant",
            role: "Salesforce Admin",
            location: "Hyderabad",
            type: "Full-time",
            experience: "Fresher",
            logo: "https://cdn.simpleicons.org/cognizant/0033A0"
        },
        {
            company: "Deloitte",
            role: "Salesforce Consultant",
            location: "Pune",
            type: "Full-time",
            experience: "Experienced",
            logo: "https://cdn.simpleicons.org/deloitte/86BC25"
        }
    ],
    ai: [
        {
            company: "Google",
            role: "AI Research Engineer",
            location: "Mountain View",
            type: "Full-time",
            experience: "Experienced",
            logo: "https://cdn.simpleicons.org/google/4285F4"
        },
        {
            company: "OpenAI",
            role: "LLM Researcher",
            location: "Remote",
            type: "Full-time",
            experience: "Experienced",
            logo: "https://upload.wikimedia.org/wikipedia/commons/4/4d/OpenAI_Logo.svg"
        },
        {
            company: "NVIDIA",
            role: "Deep Learning Engineer",
            location: "Bangalore",
            type: "Full-time",
            experience: "2+ Years",
            logo: "https://cdn.simpleicons.org/nvidia/76B900"
        }
    ],
    python: [
        {
            company: "Meta",
            role: "Backend Engineer (Python)",
            location: "Remote",
            type: "Full-time",
            experience: "Experienced",
            logo: "https://cdn.simpleicons.org/meta/0668E1"
        },
        {
            company: "Uber",
            role: "Data Engineer",
            location: "Hyderabad",
            type: "Full-time",
            experience: "Fresher",
            logo: "https://cdn.simpleicons.org/uber/000000"
        }
    ]
};

import { CourseSection } from '@/store/homeStore';

export default function HiringSprints({ course, sections }: { course: CourseDetail; sections?: CourseSection[] }) {
    const courseTitle = course.title.toLowerCase();

    // Look for a section in sections with code "com.sadguru.HiringSprints" or title "Hiring Sprints"
    const hiringSection = sections?.find(s =>
        (s.section as any)?.code === "com.sadguru.HiringSprints" ||
        s.title?.toLowerCase() === "hiring sprints"
    );

    if (!hiringSection) {
        return null;
    }

    let displayData: typeof SPRINTS_DATA = [];
    try {
        const parsed = JSON.parse(hiringSection.content || "[]");
        if (Array.isArray(parsed) && parsed.length > 0) {
            displayData = parsed.map(item => ({
                company: item.company || "",
                role: item.role || "",
                location: item.location || "",
                type: item.type || "",
                experience: item.experience || "",
                logo: item.logo || item.logoUrl || ""
            }));
        }
    } catch (e) {
        console.error("Error parsing dynamic hiring sprints", e);
    }

    if (displayData.length === 0) {
        return null;
    }

    const scrollContainerRef = useRef<HTMLDivElement>(null);

    const handleScroll = (direction: 'left' | 'right') => {
        if (scrollContainerRef.current) {
            const container = scrollContainerRef.current;
            const cardWidth = 340; // Approx card width + gap
            const scrollAmount = direction === 'left' ? -cardWidth : cardWidth;
            container.scrollBy({ left: scrollAmount, behavior: 'smooth' });
        }
    };

    // Helper to generate a clean, natural description paragraph matching the screenshot design style
    const getDescription = (sprint: typeof SPRINTS_DATA[0]) => {
        const expText = sprint.experience.toLowerCase().includes('year') || sprint.experience.toLowerCase().includes('experience')
            ? `candidates with ${sprint.experience}`
            : `${sprint.experience.toLowerCase()} candidates`;
        return `${sprint.company} is actively recruiting for a ${sprint.role} to join their team. This is a ${sprint.type.toLowerCase()} opportunity based in ${sprint.location}, suitable for ${expText}.`;
    };

    const renderCard = (sprint: typeof SPRINTS_DATA[0], i: number, isCarousel: boolean) => {
        const IconComponent = sprint.logo ? (LucideIcons as any)[sprint.logo] : null;
        return (
            <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className={`${isCarousel ? "w-[220px] sm:w-[240px] flex-shrink-0 min-h-[320px] flex-shrink-0  min-h-[260px]" : ""} bg-white rounded-3xl p-8 border border-slate-100 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.03)] hover:shadow-[0_10px_30px_-6px_rgba(0,0,0,0.06)] hover:-translate-y-1 transition-all duration-300 flex flex-col items-center text-center group`}
            >
                {/* Logo Container */}
                <div className="w-30 h-16 rounded-2xl flex items-center justify-center bg-slate-50 p-2.5 border border-slate-100 mb-6">
                    {IconComponent ? (
                        <IconComponent className="h-8 w-12 text-indigo-600 group-hover:scale-105 transition-transform duration-300" />
                    ) : sprint.logo ? (
                        <img
                            src={sprint.logo}
                            alt={sprint.company}
                            className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform duration-300"
                        />
                    ) : (
                        <span className="font-bold text-slate-400 text-lg">{sprint.company.substring(0, 2).toUpperCase()}</span>
                    )}
                </div>

                <h3 className="font-bold text-slate-900 text-lg font-inter mb-3">{sprint.role || sprint.company}</h3>

                <ul className="space-y-2 text-slate-600 text-sm font-medium flex flex-col items-center">
                    {sprint.location && (
                        <li className="flex items-center gap-1.5">
                            <span className="text-slate-400 font-bold">•</span>
                            <span>{sprint.location.replace(/^-\s*/, '')}</span>
                        </li>
                    )}
                    {sprint.type && (
                        <li className="flex items-center gap-1.5">
                            <span className="text-slate-400 font-bold">•</span>
                            <span>{sprint.type.replace(/^-\s*/, '')}</span>
                        </li>
                    )}
                    {sprint.experience && (
                        <li className="flex items-center gap-1.5">
                            <span className="text-slate-400 font-bold">•</span>
                            <span>{sprint.experience.replace(/^-\s*/, '')}</span>
                        </li>
                    )}
                </ul>
            </motion.div>
        );
    };

    return (
        <div className="space-y-5">
            <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4 pb-2">
                <div className="max-w-2xl space-y-1">
                    <h2 className="text-3xl font-bold text-slate-900 font-inter">
                        {hiringSection?.title || "Hiring Sprints"}
                    </h2>
                    <p className="text-sm text-slate-500 mt-1">
                        {(hiringSection as any)?.subTitle || (hiringSection as any)?.subtitle || "Our Hiring Sprints give you the chance to hear directly from Hiring Managers and Business Heads about job roles, projects, growth opportunities, and the recruitment process."}
                    </p>
                </div>
                <div className="flex items-center justify-between w-full md:w-auto gap-3 shrink-0">
                    <span className="text-xs font-semibold text-slate-500">
                        {displayData.length} {displayData.length === 1 ? 'Sprint' : 'Sprints'}
                    </span>
                    {/* Navigation Buttons */}
                    {displayData.length > 3 && (
                        <div className="flex items-center gap-1.5">
                            <button
                                onClick={() => handleScroll('left')}
                                className="h-8 w-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 transition-colors shadow-sm cursor-pointer"
                                aria-label="Scroll left"
                            >
                                <ArrowLeft className="h-4 w-4" />
                            </button>
                            <button
                                onClick={() => handleScroll('right')}
                                className="h-8 w-8 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center text-slate-600 transition-colors shadow-sm cursor-pointer"
                                aria-label="Scroll right"
                            >
                                <ArrowRight className="h-4 w-4" />
                            </button>
                        </div>
                    )}
                </div>
            </div>
            <div className=" rounded-[2.5rem]">
                {displayData.length > 3 ? (
                    <div
                        ref={scrollContainerRef}
                        className="flex gap-6 overflow-x-auto scroll-smooth pb-4 px-1 -mx-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] max-w-[calc(3*320px+2*24px+160px)]"
                    >
                        {displayData.map((sprint, i) => renderCard(sprint, i, true))}
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {displayData.map((sprint, i) => renderCard(sprint, i, false))}
                    </div>
                )}
            </div>
        </div>
    );
}
