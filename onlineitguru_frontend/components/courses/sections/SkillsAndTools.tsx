"use client";

import React, { useState } from 'react';
import { motion } from "framer-motion";
import { CheckCircle2, Layout, Boxes, ChevronDown, ChevronUp } from "lucide-react";

import * as LucideIcons from "lucide-react";
import { CourseSection } from '@/store/homeStore';

const SKILLS_DATA = [
    "Python Programming", "Statistical Analysis", "Exploratory Data Analysis",
    "Machine Learning", "Deep Learning", "NLP Techniques",
    "Generative AI", "LLM Engineering", "Prompt Engineering",
    "Retrieval Augmented Generation (RAG)", "Vector Databases", "Agentic AI",
    "Model Fine-tuning", "API Integration", "AI Application Deployment"
];

const TOOLS_DATA = [
    { name: "Python", logo: "https://cdn.simpleicons.org/python/3776AB" },
    { name: "Scikit-learn", logo: "https://cdn.simpleicons.org/scikitlearn/F7931E" },
    { name: "NumPy", logo: "https://cdn.simpleicons.org/numpy/013243" },
    { name: "Pandas", logo: "https://cdn.simpleicons.org/pandas/150458" },
    { name: "Seaborn", logo: "https://cdn.simpleicons.org/python/3776AB" }, // Seaborn doesn't have a simpleicon, using python color
    { name: "Matplotlib", logo: "https://cdn.simpleicons.org/python/3776AB" },
    { name: "Plotly", logo: "https://cdn.simpleicons.org/plotly/3F4F75" },
    { name: "Keras", logo: "https://cdn.simpleicons.org/keras/D00000" },
    { name: "TensorFlow", logo: "https://cdn.simpleicons.org/tensorflow/FF6F00" },
    { name: "Gensim", logo: "https://cdn.simpleicons.org/python/3776AB" },
];

interface SkillsAndToolsProps {
    sections?: CourseSection[];
    courseName?: string;
}

export default function SkillsAndTools({ sections, courseName }: SkillsAndToolsProps) {
    const [showAllSkills, setShowAllSkills] = useState(false);
    const [showAllTools, setShowAllTools] = useState(false);

    const skillsSection = sections?.find(s =>
        s.view === "skills-and-tools" ||
        (s.section as any)?.code === "com.sadguru.SkillsAndTools" ||
        s.title?.toLowerCase().includes("skill") ||
        s.title?.toLowerCase().includes("tool")
    );

    if (!skillsSection) {
        return null;
    }

    let displaySkills: string[] = [];
    let displayTools: Array<{ name: string; logo: string }> = [];

    try {
        const parsed = JSON.parse(skillsSection.content || "[]");
        if (Array.isArray(parsed) && parsed.length > 0) {
            displaySkills = parsed
                .filter(item => item.itemType?.toLowerCase().startsWith("skill"))
                .map(item => item.itemName || item.name || "")
                .filter(Boolean);
            displayTools = parsed
                .filter(item => item.itemType?.toLowerCase().startsWith("tool"))
                .map(item => ({
                    name: item.itemName || item.name || "",
                    logo: item.logoUrl || item.logo || ""
                }))
                .filter(t => t.name);
        }
    } catch (e) {
        console.error("Error parsing dynamic skills and tools", e);
    }

    if (displaySkills.length === 0 && displayTools.length === 0) {
        return null;
    }

    const skillsLimit = 9;
    const toolsLimit = 15;

    const visibleSkills = showAllSkills ? displaySkills : displaySkills.slice(0, skillsLimit);
    const visibleTools = showAllTools ? displayTools : displayTools.slice(0, toolsLimit);

    return (
        <div className="space-y-5">
            <div className="mb-6">
                <h2 className="text-3xl font-bold text-slate-900 font-inter">
                    {skillsSection?.title || "Skills & Tools"}
                </h2>
                {((skillsSection as any)?.subTitle || (skillsSection as any)?.subtitle) && (
                    <p className="text-sm text-slate-500 mt-1">
                        {(skillsSection as any)?.subTitle || (skillsSection as any)?.subtitle}
                    </p>
                )}
            </div>

            {/* Skills Section */}
            {displaySkills.length > 0 && (
                <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="h-10 w-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                            <CheckCircle2 className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-slate-900 font-inter">{displaySkills.length}+ Skills Covered</h2>
                            <p className="text-sm text-slate-500 mt-1">Comprehensive skill-set for {courseName || "this course"}</p>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-y-4 gap-x-8">
                            {visibleSkills.map((skill, i) => (
                                <motion.div
                                    key={i}
                                    initial={{ opacity: 0, x: -10 }}
                                    whileInView={{ opacity: 1, x: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ delay: i * 0.05 }}
                                    className="flex items-center gap-3 group"
                                >
                                    <div className="h-5 w-5 rounded-full bg-emerald-50 flex items-center justify-center flex-shrink-0 group-hover:bg-emerald-100 transition-colors">
                                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                                    </div>
                                    <span className="text-sm font-medium text-slate-700 group-hover:text-slate-900 transition-colors">
                                        {skill}
                                    </span>
                                </motion.div>
                            ))}
                        </div>

                        {displaySkills.length > skillsLimit && (
                            <div className="mt-8 pt-6 border-t border-slate-100 flex justify-center">
                                <button
                                    type="button"
                                    onClick={() => setShowAllSkills(!showAllSkills)}
                                    className="text-sm font-bold  text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-1 group cursor-pointer"
                                >
                                    <span>{showAllSkills ? "View Less Skills" : "View More Skills"}</span>
                                    {showAllSkills ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Tools Section */}
            {displayTools.length > 0 && (
                <div className="space-y-4">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="h-10 w-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                            <Boxes className="h-5 w-5" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold text-slate-900 font-inter">{displayTools.length}+ Tools Covered</h2>
                            <p className="text-sm text-slate-500 mt-1">Master the industry-standard toolchain for {courseName || "this course"}</p>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm overflow-hidden">
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-8">
                            {visibleTools.map((tool, i) => {
                                const IconComponent = tool.logo ? (LucideIcons as any)[tool.logo] : null;
                                return (
                                    <motion.div
                                        key={i}
                                        initial={{ opacity: 0, y: 10 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true }}
                                        transition={{ delay: i * 0.05 }}
                                        className="flex flex-col items-center justify-center gap-3 group cursor-pointer"
                                    >
                                        <div className="h-16 w-24 flex items-center justify-center p-3 rounded-2xl bg-slate-50 border border-slate-100 group-hover:border-indigo-200 group-hover:bg-white group-hover:shadow-md transition-all duration-300">
                                            {IconComponent ? (
                                                <IconComponent className="h-8 w-8 text-indigo-600 group-hover:scale-110 transition-transform duration-300" />
                                            ) : tool.logo ? (
                                                <img
                                                    src={tool.logo}
                                                    alt={tool.name}
                                                    className="max-h-full max-w-full object-contain filter grayscale group-hover:grayscale-0 transition-all duration-300"
                                                />
                                            ) : (
                                                <Boxes className="h-8 w-8 text-indigo-400 group-hover:scale-110 transition-transform duration-300" />
                                            )}
                                        </div>
                                        <span className="text-xs font-bold text-slate-500 group-hover:text-indigo-600 transition-colors text-center">
                                            {tool.name}
                                        </span>
                                    </motion.div>
                                );
                            })}
                        </div>

                        {displayTools.length > toolsLimit && (
                            <div className="mt-8 pt-6 border-t border-slate-100 flex justify-center">
                                <button
                                    type="button"
                                    onClick={() => setShowAllTools(!showAllTools)}
                                    className="text-sm font-bold text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-1 group cursor-pointer"
                                >
                                    <span>{showAllTools ? "View Less Tools" : "View More Tools"}</span>
                                    {showAllTools ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
