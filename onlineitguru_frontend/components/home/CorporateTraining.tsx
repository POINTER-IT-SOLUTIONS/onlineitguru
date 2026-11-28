"use client";

import React, { useState } from "react";
import { Building2, CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import LeadCaptureModal from "@/components/modals/LeadCaptureModal";

const benefits = [
    "Customized training programs for your team",
    "Dedicated account manager & support",
    "Flexible scheduling & delivery modes",
    "Progress tracking & analytics dashboard",
    "Industry-recognized certifications",
    "Post-training assessment & reporting",
];

interface CorporateTrainingProps {
    badge?: string;
    title?: React.ReactNode;
    subtitle?: React.ReactNode;
    showBenefits?: boolean;
}

export default function CorporateTraining({ badge, title, subtitle, showBenefits = true }: CorporateTrainingProps) {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <section className="py-20 bg-indigo-50 overflow-hidden relative border-t border-b border-indigo-100/60">
            <div className="max-w-7xl mx-auto px-6 lg:px-8">
                <div className="grid lg:grid-cols-2 gap-16 items-center">
                    <div>
                        <div>
                            <span className="inline-block px-4 py-1.5 mb-4 text-sm font-semibold text-purple-600 bg-purple-100 border border-purple-200 rounded-full">
                                {badge || "Corporate Training"}
                            </span>
                            <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold text-slate-900 mt-3 font-inter leading-[1.35] tracking-tight">
                                {title || "Future-Ready Workforce Training Solutions"}
                            </h2>
                            <p className="mt-4 text-slate-500 text-lg leading-relaxed font-inter">
                                {subtitle || "Upskill your workforce with tailored programs designed to meet your business objectives and keep your team ahead of industry trends."}
                            </p>

                            {showBenefits && (
                                <div className="mt-8 space-y-3">
                                    {benefits.map((item) => (
                                        <div key={item} className="flex items-start gap-3">
                                            <CheckCircle2 className="w-5 h-5 text-purple-600 mt-0.5 flex-shrink-0" />
                                            <span className="text-slate-600 text-sm sm:text-base">{item}</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <Button
                                onClick={() => setIsOpen(true)}
                                className="mt-8 w-64 h-14 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold shadow-[0_5px_25px_rgba(99,102,241,0.3)] hover:shadow-[0_8px_30px_rgba(99,102,241,0.4)] border-0 active:scale-95 transition-all group"
                            >
                                Get a Custom Quote
                                <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                            </Button>
                        </div>
                    </div>

                    <div className="relative">
                        <div className="absolute -inset-4 bg-gradient-to-br from-purple-600/10 to-blue-600/10 rounded-3xl blur-xl" />
                        <div className="relative rounded-2xl shadow-lg border border-indigo-200/60 overflow-hidden aspect-[3/2] bg-indigo-50">
                            <div
                                className="w-full h-full bg-cover bg-center"
                                style={{ backgroundImage: "url('https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&q=80')" }}
                            />
                        </div>
                        <div className="absolute -bottom-5 -right-5 bg-white rounded-2xl shadow-xl p-5 border border-slate-100 hidden sm:block">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center shadow-lg shadow-purple-500/10">
                                    <Building2 className="w-6 h-6 text-white" aria-hidden="true" />
                                </div>
                                <div>
                                    <p className="text-2xl font-bold text-purple-600">200+</p>
                                    <p className="text-xs text-slate-500 font-medium">Corporate Partners</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <LeadCaptureModal
                isOpen={isOpen}
                onOpenChange={setIsOpen}
                title="Get a Custom Quote"
                subtitle="Fill the form and our corporate team will reach out to you"
                buttonText="Request a Quote"
                isCorporate={true}
                source="corporate_training_modal"
            />
        </section>
    );
}
