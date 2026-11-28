"use client";

import React, { useRef } from "react";
import { motion } from "framer-motion";
import { Building2, CheckCircle2, ArrowRight, ShieldCheck, Laptop, Users, Target, BookOpen, Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import ContactForm from "@/components/contact/ContactForm";

const stats = [
    { value: "200+", label: "Corporate Partners", description: "Global enterprises and fast-growing startups" },
    { value: "98%", label: "Satisfaction Rate", description: "Consistently rated excellent by HR & teams" },
    { value: "50+", label: "Tech Stacks", description: "Salesforce, AWS, Azure, MERN, AI, DevOps & more" },
    { value: "15K+", label: "Professionals Trained", description: "Empowered with hands-on technical skills" },
];

const corporateFeatures = [
    {
        icon: Laptop,
        title: "Hands-on Sandbox Labs",
        description: "Your employees learn by doing. We set up real-world cloud labs and sandbox environments tailored to your workflows."
    },
    {
        icon: Target,
        title: "Customized Syllabus",
        description: "Don't pay for what you don't need. We customize course content specifically to match your internal project tech stack."
    },
    {
        icon: Users,
        title: "Flexible Delivery Formats",
        description: "Choose between interactive live online training, self-paced learning, or hybrid cohorts tailored to your team's schedule."
    },
    {
        icon: ShieldCheck,
        title: "Dedicated Support & SLA",
        description: "Enjoy enterprise-grade support with a dedicated customer success manager, prompt SLAs, and active student mentorship."
    },
];

const benefits = [
    "Customized training programs for your team",
    "Dedicated account manager & support",
    "Flexible scheduling & delivery modes",
    "Progress tracking & analytics dashboard",
    "Industry-recognized certifications",
    "Post-training assessment & reporting",
];

export default function CorporateTrainingClient() {
    const formRef = useRef<HTMLDivElement>(null);

    const scrollToForm = () => {
        formRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    return (
        <main className="min-h-screen bg-[#020617] text-white relative overflow-hidden">
            {/* Background decorative elements */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-[10%] left-[-15%] w-[800px] h-[800px] bg-purple-600/10 rounded-full blur-[140px]" />
                <div className="absolute bottom-[20%] right-[-15%] w-[800px] h-[800px] bg-indigo-600/10 rounded-full blur-[140px]" />
            </div>

            {/* Hero Section */}
            <section className="relative pt-36 pb-20 px-6 lg:px-8">
                <div className="max-w-7xl mx-auto text-center">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6 }}
                        className="space-y-6"
                    >
                        <span className="inline-block px-4 py-1.5 text-sm font-semibold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 rounded-full font-mono uppercase tracking-wider">
                            Enterprise Upskilling
                        </span>

                        <h1 className="text-4xl sm:text-6xl font-semibold font-inter text-white tracking-tight leading-none max-w-4xl mx-auto">
                            Empower Your Workforce. <br />
                            <span className="bg-gradient-to-r from-purple-400 via-indigo-400 to-blue-400 bg-clip-text text-transparent">
                                Build AI & Digital Readiness.
                            </span>
                        </h1>

                        <p className="max-w-2xl mx-auto text-slate-400 text-base sm:text-lg leading-relaxed">
                            Empower your workforce with an AI-first learning platform featuring expert-led programs in AI, data, power skills, and industry-recognized certifications.
                        </p>

                        <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
                            <Button
                                onClick={scrollToForm}
                                className="h-14 px-8 rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold shadow-lg shadow-indigo-500/20 transition-all border-0 cursor-pointer flex items-center justify-center gap-2 group active:scale-95"
                            >
                                Contact Enterprise Sales
                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                            </Button>
                            <Button
                                variant="outline"
                                onClick={() => {
                                    const featuresSec = document.getElementById("features");
                                    featuresSec?.scrollIntoView({ behavior: "smooth" });
                                }}
                                className="h-14 px-8 rounded-full border-white/10 hover:bg-white/5 text-white font-bold transition-all cursor-pointer"
                            >
                                Explore Solutions
                            </Button>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* Metrics Section */}
            <section className="py-12 border-y border-white/5 bg-white/[0.01] backdrop-blur-sm relative z-10">
                <div className="max-w-7xl mx-auto px-6 lg:px-8">
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
                        {stats.map((stat, idx) => (
                            <motion.div
                                key={stat.label}
                                initial={{ opacity: 0, y: 20 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true }}
                                transition={{ duration: 0.4, delay: idx * 0.1 }}
                                className="text-center space-y-1.5"
                            >
                                <p className="text-3xl sm:text-4xl font-black text-white bg-gradient-to-r from-purple-300 to-indigo-300 bg-clip-text text-transparent font-inter">
                                    {stat.value}
                                </p>
                                <p className="text-sm font-bold text-slate-200">{stat.label}</p>
                                <p className="text-xs text-slate-500 leading-normal max-w-[200px] mx-auto">{stat.description}</p>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Core Solutions Grid */}
            <section id="features" className="py-24 px-6 lg:px-8 relative z-10">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center space-y-4 mb-16">
                        <span className="text-xs font-black tracking-widest text-indigo-400 uppercase font-mono">Designed for Excellence</span>
                        <h2 className="text-3xl sm:text-4xl font-extrabold text-white font-inter">Why Global Teams Choose OnlineITGuru</h2>
                        <p className="max-w-xl mx-auto text-slate-400 text-sm sm:text-base">We handle everything from customized curriculum creation to lab environments, delivery, and reporting.</p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-8">
                        {corporateFeatures.map((feat, idx) => {
                            const Icon = feat.icon;
                            return (
                                <motion.div
                                    key={feat.title}
                                    initial={{ opacity: 0, y: 30 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.5, delay: idx * 0.1 }}
                                    className="p-6 bg-slate-900/40 border border-white/5 rounded-3xl backdrop-blur-md flex gap-5 hover:border-indigo-500/30 transition-all hover:bg-slate-900/60 group"
                                >
                                    <div className="h-12 w-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 flex items-center justify-center flex-shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                                        <Icon className="w-6 h-6" />
                                    </div>
                                    <div className="space-y-2">
                                        <h3 className="text-lg font-bold text-white font-inter">{feat.title}</h3>
                                        <p className="text-sm text-slate-400 leading-relaxed">{feat.description}</p>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Split Benefits & Form Section */}
            <section ref={formRef} className="py-20 px-6 lg:px-8 bg-slate-950/50 border-t border-white/5 relative z-10">
                <div className="max-w-7xl mx-auto">
                    <div className="grid lg:grid-cols-12 gap-16 items-start">
                        {/* Benefits Content */}
                        <div className="lg:col-span-5 space-y-8 lg:sticky lg:top-32">
                            <span className="inline-block px-3 py-1 text-xs font-bold text-purple-300 bg-purple-500/10 border border-purple-500/20 rounded-full uppercase tracking-wider font-mono">
                                Request Proposal
                            </span>
                            <h2 className="text-3xl sm:text-4.5xl font-extrabold text-white leading-tight font-inter">
                                Get a Customized Corporate Quote
                            </h2>
                            <p className="text-slate-400 text-base leading-relaxed">
                                Share your training requirements, team size, and target technologies. Our workforce consultants will get back to you with custom syllabus options and special enterprise group rates.
                            </p>

                            <div className="space-y-3.5 pt-2">
                                {benefits.map((item) => (
                                    <div key={item} className="flex items-center gap-3">
                                        <div className="h-5 w-5 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 flex-shrink-0">
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                        </div>
                                        <span className="text-slate-300 text-sm font-semibold">{item}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Interactive Enquiry Form */}
                        <div className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 text-slate-900 shadow-2xl relative">
                            {/* Accent line on top of form */}
                            <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 rounded-t-3xl" />
                            <div className="mb-6">
                                <h3 className="text-xl font-bold font-inter text-slate-900">Corporate Enquiry Form</h3>
                                <p className="text-xs text-slate-500 font-semibold mt-1">Please fill out this form to schedule a demo session or request training details.</p>
                            </div>

                            <ContactForm
                                showTitle={false}
                                showCourseSelect={false}
                                compact={true}
                                isCorporate={true}
                                theme="light"
                                source="corporate_training_page"
                                className="bg-transparent border-0 shadow-none p-0"
                            />
                        </div>
                    </div>
                </div>
            </section>
        </main>
    );
}
