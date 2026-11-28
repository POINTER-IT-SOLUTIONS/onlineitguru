


"use client";

import React from 'react';
import { motion } from "framer-motion";
import { TrendingUp, Briefcase, BarChart3, Target, CheckCircle2, ChevronRight, PieChart } from "lucide-react";
import { Button } from "@/components/ui/button";

import { CourseSection } from '@/store/homeStore';
import LeadCaptureModal from "@/components/modals/LeadCaptureModal";

const TOP_INDUSTRIES = [
    "Information Technology", "Finance", "Banking & Financial Services (BFSI)",
    "Insurance", "Healthcare & Life Sciences", "E-commerce", "Retail",
    "Marketing & Advertising", "Media & Entertainment", "Telecommunications",
    "Manufacturing", "EdTech", "Consulting & Professional Services",
    "Transportation & Logistics", "Cybersecurity & Fraud Analytics"
];

const TARGET_ROLES = [
    "Generative AI Engineer", "LLM Engineer", "NLP Engineer",
    "AI Application Developer", "AI Automation Engineer",
    "AI Solutions Architect", "Deep Learning Engineer",
    "AI Product Engineer", "Prompt Engineer", "AI/ML Engineer",
    "Data Scientist (AI/LLM)", "RAG Engineer / Vector DB Engineer",
    "Agentic AI Workflow Engineer", "Machine Learning Developer",
    "Chatbot/Conversational AI Developer"
];

interface JobOutlookProps {
    sections?: CourseSection[];
    course?: { id?: string; title?: string };
}

export default function JobOutlook({ sections, course }: JobOutlookProps) {
    const [isOpen, setIsOpen] = React.useState(false);

    const outlookSection = sections?.find(s =>
        (s.section as any)?.code === "com.sadguru.JobOutlook" ||
        s.title?.toLowerCase() === "job outlook"
    );

    if (!outlookSection) {
        return null;
    }

    let growthRate = "";
    let growthDesc = "";
    let opportunities = "";
    let opportunitiesDesc = "";
    let minSalary = "";
    let avgSalary = "";
    let maxSalary = "";
    let salaryDesc = "";
    let displayIndustries: string[] = [];
    let displayRoles: string[] = [];

    try {
        const parsed = JSON.parse(outlookSection.content || "[]");
        if (Array.isArray(parsed) && parsed.length > 0) {
            const data = parsed[0];
            growthRate = data.growthRate || "";
            growthDesc = data.growthDesc || "";
            opportunities = data.opportunities || "";
            opportunitiesDesc = data.opportunitiesDesc || "";
            minSalary = data.minSalary || "";
            avgSalary = data.avgSalary || "";
            maxSalary = data.maxSalary || "";
            salaryDesc = data.salaryDesc || "";
            if (data.industries) {
                displayIndustries = data.industries.split(",").map((s: string) => s.trim()).filter(Boolean);
            }
            if (data.targetRoles) {
                displayRoles = data.targetRoles.split(",").map((s: string) => s.trim()).filter(Boolean);
            }
        }
    } catch (e) {
        console.error("Error parsing dynamic job outlook", e);
    }

    if (!growthRate && !opportunities && displayIndustries.length === 0 && displayRoles.length === 0) {
        return null;
    }
    return (
        <section className="space-y-6">
            <div className="mb-2">
                <h2 className="text-3xl font-bold text-slate-900 font-inter">
                    {outlookSection?.title || "Job Outlook"}
                </h2>
                {((outlookSection as any)?.subTitle || (outlookSection as any)?.subtitle) ? (
                    <p className="text-sm text-slate-500 mt-1">
                        {((outlookSection as any)?.subTitle || (outlookSection as any)?.subtitle)}
                    </p>
                ) : (
                    <p className="text-sm text-slate-500 mt-1">
                        Explore the career growth, average salary packages, and target roles in this industry.
                    </p>
                )}
            </div>

            <div className="bg-white rounded-3xl p-4 sm:p-8 border border-slate-200 shadow-sm overflow-hidden relative group">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50/50 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />

                <div className="relative z-10 grid lg:grid-cols-2 gap-8 lg:gap-12">
                    {/* Left Side: Growth & Stats */}
                    <div className="space-y-6">
                        <div>
                            <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                                <TrendingUp className="h-5 w-5 text-indigo-600" />
                                Industry Growth
                            </h3>
                            <div className="space-y-4">
                                <div className="flex gap-4">
                                    <div className="h-12 w-12 rounded-xl bg-orange-100 flex items-center justify-center text-orange-600 flex-shrink-0">
                                        <Briefcase className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <p className="text-xl font-bold text-slate-900">{growthRate}</p>
                                        <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                                            {growthDesc}
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-4">
                                    <div className="h-12 w-12 rounded-xl bg-amber-100 flex items-center justify-center text-amber-600 flex-shrink-0">
                                        <TrendingUp className="h-6 w-6" />
                                    </div>
                                    <div>
                                        <p className="text-xl font-bold text-slate-900">{opportunities}</p>
                                        <p className="text-sm text-slate-500 mt-1 leading-relaxed">
                                            {opportunitiesDesc}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
                                <PieChart className="h-5 w-5 text-indigo-600" />
                                Top Industries
                            </h3>
                            <div className="bg-indigo-50/80 border border-indigo-100 rounded-2xl p-3.5 sm:p-5">
                                <div className="flex flex-wrap gap-2 items-center">
                                    {displayIndustries.map((industry, i) => (
                                        <span key={i} className="inline-block px-3 py-1.5 sm:px-4 sm:py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 leading-tight hover:border-indigo-300 transition-colors shadow-xs max-w-full text-left sm:text-center whitespace-normal break-words">
                                            {industry}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Right Side: Salary & Roles */}
                    <div className="space-y-6">
                        <div>
                            <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                                <BarChart3 className="h-5 w-5 text-indigo-600" />
                                Average Annual Salary
                            </h3>
                            <div className="bg-slate-50/50 rounded-2xl p-4 sm:p-6 border border-slate-100">
                                <div className="flex items-end justify-between h-44 gap-2 sm:gap-4 mb-4 pt-6">
                                    {[
                                        { label: "Min", val: minSalary, h: "40%", color: "bg-cyan-400" },
                                        { label: "Average", val: avgSalary, h: "100%", color: "bg-cyan-500" },
                                        { label: "Max", val: maxSalary, h: "70%", color: "bg-cyan-600" },
                                    ].map((bar, i) => (
                                        <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end min-w-0">
                                            <span className="text-[9px] sm:text-xs font-bold text-slate-800 text-center leading-tight break-words px-1 max-w-full">{bar.val}</span>
                                            <motion.div
                                                initial={{ height: "0%" }}
                                                whileInView={{ height: bar.h }}
                                                viewport={{ once: true }}
                                                transition={{ duration: 1, ease: "easeOut", delay: i * 0.1 }}
                                                className={`w-6 sm:w-12 ${bar.color} rounded-t-lg shadow-lg shadow-cyan-500/20`}
                                            />
                                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{bar.label}</span>
                                        </div>
                                    ))}
                                </div>
                                <div className="py-2.5 px-4 bg-blue-50 border border-blue-100 rounded-xl text-center">
                                    <p className="text-sm font-semibold text-blue-800">{salaryDesc}</p>
                                </div>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                                <Target className="h-5 w-5 text-indigo-600" />
                                Target Roles
                            </h3>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 gap-x-6">
                                {displayRoles.map((role, i) => (
                                    <div key={i} className="flex items-center gap-2 group">
                                        <CheckCircle2 className="h-4 w-4 text-emerald-500 flex-shrink-0 group-hover:scale-110 transition-transform" />
                                        <span className="text-xs font-medium text-slate-600 group-hover:text-slate-900 transition-colors">
                                            {role}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer CTA */}
                <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <p className="text-lg md:text-xl font-bold text-slate-800 font-inter text-center sm:text-left">Know about your future prospect?</p>
                    <Button className="bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold px-8 py-2.5 rounded-full shadow-md active:scale-95 transition-all text-sm sm:text-base cursor-pointer w-full sm:w-auto"
                        onClick={() => setIsOpen(true)}>
                        Get in Touch
                    </Button>
                </div>
            </div>
            <LeadCaptureModal
                isOpen={isOpen}
                onOpenChange={setIsOpen}
                title="Talk to Advisor"
                subtitle="Fill the form and our team will reach out to you"
                buttonText="Talk to Advisor"
                source="job_outlook_modal"
                defaultCourseId={course?.id}
                defaultCourseName={course?.title}
            />
        </section>
    );
}
