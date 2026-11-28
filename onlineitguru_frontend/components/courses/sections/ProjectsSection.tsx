"use client";

import React, { useState } from "react";
import { BarChart2, TrendingUp, Zap, Layers, FolderGit2, ChevronLeft, ChevronRight } from "lucide-react";
import { CourseDetail, CourseSection } from "@/store/homeStore";

const iconMap = [BarChart2, TrendingUp, Zap, Layers];
const colorPresets = [
    { bg: "bg-indigo-50", text: "text-indigo-600", border: "border-indigo-100", accentColor: "#dbeafe" }, // Soft sky blue quarter-circle
    { bg: "bg-purple-50", text: "text-purple-600", border: "border-purple-100", accentColor: "#fae8ff" }, // Soft pink/purple quarter-circle
    { bg: "bg-pink-50", text: "text-pink-600", border: "border-pink-100", accentColor: "#fce7f3" },   // Soft rose/pink quarter-circle (Expert Trainers theme)
    { bg: "bg-violet-50", text: "text-violet-600", border: "border-violet-100", accentColor: "#ede9fe" }  // Soft violet/indigo quarter-circle (Lifetime LMS Access theme)
];

function parseSectionContent(sec: any) {
    if (!sec) return [];
    try {
        if (sec.content) {
            if (typeof sec.content === 'string') {
                if (sec.content.trim() !== "" && sec.content !== "[]") {
                    return JSON.parse(sec.content);
                }
            } else if (Array.isArray(sec.content)) {
                return sec.content;
            }
        }
    } catch { }
    return [];
}

function ProjectCard({ p, projectIndex }: { p: any; projectIndex: number }) {
    const [isExpanded, setIsExpanded] = useState(false);
    const ProjectIcon = iconMap[projectIndex % iconMap.length] || FolderGit2;
    const stylePreset = colorPresets[projectIndex % colorPresets.length];

    const title = p.itemTitle || p.title || "Capstone Project";
    const description = p.itemDescription || p.description || "";
    const projectTags = p.tags ? String(p.tags).split('|') : ["Industry Case Study"];
    const isLongText = description.length > 140;

    return (
        <div className="relative overflow-hidden rounded-3xl border border-slate-100 p-6 hover:shadow-xl transition-all duration-300 bg-white flex flex-col justify-between h-full group">
            {/* Top-Right Soft Quarter-Circle Curve */}
            <div
                aria-hidden="true"
                className="absolute top-0 right-0 w-20 h-20 md:w-24 md:h-24 rounded-bl-full pointer-events-none transition-transform duration-500 group-hover:scale-105 z-0 opacity-80"
                style={{ backgroundColor: stylePreset.accentColor }}
            />

            <div className="relative z-10">
                {/* Logo Aside Title */}
                <div className="flex items-start gap-3 mb-3 pr-12">
                    <div className={`h-10 w-10 shrink-0 rounded-xl flex items-center justify-center ${stylePreset.bg} ${stylePreset.text} group-hover:scale-105 transition-transform mt-0.5`}>
                        <ProjectIcon className="h-5 w-5" />
                    </div>
                    <h4 className="font-bold text-slate-900 text-sm leading-snug pt-0.5">{title}</h4>
                </div>

                <p className={`text-xs text-slate-500 leading-relaxed mb-2.5 ${!isExpanded ? "line-clamp-4" : ""}`}>
                    {description}
                </p>
                {isLongText && (
                    <div className="flex justify-end mb-3">
                        <button
                            type="button"
                            onClick={() => setIsExpanded(!isExpanded)}
                            className="text-[11px] font-bold text-purple-600 hover:text-purple-700 transition-colors inline-flex items-center gap-1 cursor-pointer"
                        >
                            {isExpanded ? "View Less" : "...View More"}
                        </button>
                    </div>
                )}
            </div>
            <div className="relative z-10 flex gap-2 flex-wrap mt-2">
                {projectTags.map((tag: string) => (
                    <span key={tag} className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${stylePreset.bg} ${stylePreset.text} border ${stylePreset.border}`}>
                        {tag}
                    </span>
                ))}
            </div>
        </div>
    );
}

export default function ProjectsSection({ course, sections = [] }: { course: CourseDetail; sections: CourseSection[] }) {
    // Locate projects section block via title metadata matching
    const projectApiSection = sections.find(s =>
        s.view === 'title-description-card' ||
        s.title?.toLowerCase().includes('projects')
    );

    const dynamicProjects = parseSectionContent(projectApiSection);
    const [startIndex, setStartIndex] = useState(0);

    if (dynamicProjects.length === 0) {
        return null;
    }

    const handleNext = () => {
        setStartIndex((prev) => (prev + 2 < dynamicProjects.length ? prev + 2 : 0));
    };

    const handlePrev = () => {
        setStartIndex((prev) => {
            if (prev - 2 >= 0) return prev - 2;
            const remainder = dynamicProjects.length % 2;
            const newIndex = remainder === 0
                ? dynamicProjects.length - 2
                : dynamicProjects.length - remainder;
            return Math.max(0, newIndex);
        });
    };

    const displayProjects = dynamicProjects.slice(startIndex, startIndex + 2);

    return (
        <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="mb-2">
                    <h2 className="text-3xl font-bold text-slate-900 font-inter">
                        {projectApiSection?.title || "Industry-Grade Projects"}
                    </h2>
                    {((projectApiSection as any)?.subTitle || (projectApiSection as any)?.subtitle) ? (
                        <p className="text-sm text-slate-500 mt-1">
                            {((projectApiSection as any)?.subTitle || (projectApiSection as any)?.subtitle)}
                        </p>
                    ) : (
                        <p className="text-sm text-slate-500 mt-1">
                            Build {course.liveProjects || dynamicProjects.length} real-world projects to power your portfolio
                        </p>
                    )}
                </div>
                {/* Arrow buttons if there are more than 2 projects */}
                {dynamicProjects.length > 2 && (
                    <div className="flex items-center gap-2.5 shrink-0 self-end sm:self-center">
                        <button
                            type="button"
                            onClick={handlePrev}
                            className="w-10 h-10 rounded-full border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-650 hover:text-slate-800 transition-all flex items-center justify-center shadow-sm hover:shadow-md cursor-pointer"
                            aria-label="Previous project"
                        >
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                            type="button"
                            onClick={handleNext}
                            className="w-10 h-10 rounded-full border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-650 hover:text-slate-800 transition-all flex items-center justify-center shadow-sm hover:shadow-md cursor-pointer"
                            aria-label="Next project"
                        >
                            <ChevronRight className="w-5 h-5" />
                        </button>
                    </div>
                )}
            </div>
            <div className="grid sm:grid-cols-2 gap-4 items-start">
                {displayProjects.map((p: any, i: number) => {
                    const projectIndex = startIndex + i;
                    return (
                        <ProjectCard key={projectIndex} p={p} projectIndex={projectIndex} />
                    );
                })}
            </div>
        </div>
    );
}