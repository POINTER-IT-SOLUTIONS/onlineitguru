"use client";

import React, { useState, useEffect } from "react";
import { ChevronDown, MessageSquare, Phone, Send, CheckCircle2, User } from "lucide-react";
import { usePathname } from "next/navigation";

import { useHomeStore } from "@/store/homeStore";
import { countryCodes } from "@/lib/country-codes";
import { useFormAntiSpam } from "@/hooks/useFormAntiSpam";

export default function QueryWidget() {
    const { validateSubmission, HoneypotInput } = useFormAntiSpam({ formId: "query_widget" });
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [selectedCountry, setSelectedCountry] = useState(countryCodes[0]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);

    const pathname = usePathname();
    const courseDetail = useHomeStore((s) => s.courseDetail);
    const activeResource = useHomeStore((s) => s.activeResource);
    const createEnquiry = useHomeStore((s) => s.createEnquiry);

    // Auto-open widget after 5 seconds on load (once per session)
    useEffect(() => {
        const hasOpened = sessionStorage.getItem("query_widget_opened");
        if (!hasOpened) {
            const timer = setTimeout(() => {
                setIsOpen(true);
                sessionStorage.setItem("query_widget_opened", "true");
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim() || !phone.trim() || !email.trim()) return;

        const spamCheck = validateSubmission({ message: query, phone, email });
        if (spamCheck.isSpam) {
            setIsSubmitted(true);
            return;
        }

        setIsSubmitting(true);
        const nameFromEmail = email.split("@")[0] || "User";

        const isCoursePage = courseDetail && (
            pathname === `/${courseDetail.slug}` ||
            pathname === `/courses/${courseDetail.slug}` ||
            pathname === `/course/${courseDetail.slug}`
        );

        const isResourcePage = activeResource && (
            pathname === `/blog/${activeResource.slug}` ||
            pathname === `/blogs/${activeResource.slug}` ||
            pathname === `/tutorials/${activeResource.slug}` ||
            pathname === `/tutorial/${activeResource.slug}` ||
            pathname === `/interview-questions/${activeResource.slug}` ||
            pathname === `/interview-question/${activeResource.slug}`
        );

        let prefix = "";
        if (isCoursePage && courseDetail?.title) {
            prefix = `[Interested Course: ${courseDetail.title}] `;
        } else if (isResourcePage && activeResource) {
            if (activeResource.type === "blog") {
                prefix = `[Interested Blog: ${activeResource.title}] `;
            } else if (activeResource.type === "tutorial") {
                prefix = `[Interested Tutorial: ${activeResource.title}] `;
            } else if (activeResource.type === "interview-question") {
                if (activeResource.category) {
                    prefix = `[Interested Interview Question Category: ${activeResource.category}] [Interested Interview Question: ${activeResource.title}] `;
                } else {
                    prefix = `[Interested Interview Question: ${activeResource.title}] `;
                }
            }
        }

        const finalMessage = `${prefix}${query}`;

        const courseName = isCoursePage && courseDetail?.title ? courseDetail.title : "";
        const livePriceVal = isCoursePage && courseDetail?.livePrice
            ? Number(String(courseDetail.livePrice).replace(/[^0-9.]/g, ""))
            : undefined;

        let rawSubscriber = phone.replace(/[^0-9]/g, '');
        const countryPrefixDigits = selectedCountry.prefix.replace(/[^0-9]/g, '');

        if (selectedCountry.code !== 'IN') {
            if (countryPrefixDigits && rawSubscriber.startsWith(countryPrefixDigits) && rawSubscriber.length > countryPrefixDigits.length + 4) {
                rawSubscriber = rawSubscriber.slice(countryPrefixDigits.length);
            }
            if (rawSubscriber.startsWith('0') && rawSubscriber.length > 7) {
                rawSubscriber = rawSubscriber.slice(1);
            }
        }

        const cleanPhone = `${selectedCountry.prefix} ${rawSubscriber}`.trim();

        const res = await createEnquiry({
            name: nameFromEmail,
            email,
            country: selectedCountry.code,
            countryCode: selectedCountry.prefix,
            phone: cleanPhone,
            message: finalMessage,
            source: "query_widget",
            course: courseName || undefined,
            selfPaced: isCoursePage ? false : undefined,
            livePrice: livePriceVal || undefined,
        });

        setIsSubmitting(false);
        if (res.success) {
            setIsSubmitted(true);
            try {
                const { trackAppnerveEvent } = await import('@/lib/appnerve');
                trackAppnerveEvent('demo_book', 0, { courseTitle: courseName, email });
            } catch { }
        } else {
            alert(res.message || "Failed to submit query. Please try again.");
        }
    };

    return (
        <div className="fixed bottom-16 md:bottom-6 right-3 md:right-6 z-[9999] font-inter select-none flex flex-col items-end pointer-events-none">
            {isOpen && (
                <div
                    className="pointer-events-auto w-[90vw] sm:w-[360px] max-w-[360px] bg-white rounded-2xl overflow-hidden shadow-[0_10px_40px_rgba(0,0,0,0.15)] border border-slate-100 flex flex-col mb-4 transition-all duration-300"
                >
                    {/* Header Banner */}
                    <div
                        onClick={() => setIsOpen(false)}
                        className="bg-gradient-to-r from-[#0f1f45] to-[#1a3270] px-5 py-4 flex items-center justify-between text-white cursor-pointer hover:opacity-95 transition-opacity"
                    >
                        <div className="flex items-center gap-2.5">
                            <span className="font-bold text-base tracking-wide">Drop us a Query</span>
                            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 animate-pulse border border-white" />
                        </div>
                        <ChevronDown className="h-5 w-5 text-white/90" />
                    </div>

                    {/* Content Area */}
                    <div className="p-6 space-y-5">
                        {!isSubmitted ? (
                            <div className="space-y-5">
                                {/* Support Agent Info */}
                                <div className="flex flex-col items-center text-center space-y-3">
                                    {/* Stacked Avatars */}
                                    <div className="flex items-center -space-x-3">
                                        <div className="w-12 h-12 rounded-full border-2 border-white overflow-hidden shadow-sm flex-shrink-0 bg-slate-100">
                                            <img src="/image1.jpeg" alt="Support Agent 1" className="w-full h-full object-cover" />
                                        </div>
                                        <div className="w-12 h-12 rounded-full border-2 border-white overflow-hidden shadow-sm flex-shrink-0 bg-slate-100">
                                            <img src="/image2.jpeg" alt="Support Agent 2" className="w-full h-full object-cover" />
                                        </div>
                                        <div className="w-12 h-12 rounded-full border-2 border-white overflow-hidden shadow-sm flex-shrink-0 bg-slate-100">
                                            <img src="/image4.jpeg" alt="Support Agent 3" className="w-full h-full object-cover" />
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                                            <Phone className="h-4 w-4" />
                                        </div>
                                        <div className="text-left">
                                            <div className="font-extrabold text-[#1a3270] text-base leading-none">+91 955 010 2466</div>
                                            <div className="text-[11px] font-bold text-slate-500 mt-1">Available 24x7 for your queries</div>
                                        </div>
                                    </div>
                                </div>

                                {/* Query Submission Form */}
                                <form onSubmit={handleSubmit} className="space-y-4">
                                    <HoneypotInput />
                                    {/* Query Message Input */}
                                    <div className="space-y-1">
                                        <textarea
                                            required
                                            value={query}
                                            onChange={(e) => setQuery(e.target.value)}
                                            placeholder="Type your query here*"
                                            rows={3}
                                            className="w-full text-sm p-3 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 transition-colors resize-none placeholder:text-slate-400 text-slate-800"
                                        />
                                    </div>

                                    {/* Phone Input */}
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-slate-500">Phone Number</label>
                                        <div className="flex gap-2 items-center">
                                            {/* Country Selector */}
                                            <div className="relative border border-slate-200 rounded-xl px-3 py-2.5 bg-slate-50 text-slate-700 flex items-center justify-between w-24">
                                                <select
                                                    value={selectedCountry.code}
                                                    onChange={(e) => {
                                                        const country = countryCodes.find((c) => c.code === e.target.value);
                                                        if (country) setSelectedCountry(country);
                                                    }}
                                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                                >
                                                    {countryCodes.map((c) => (
                                                        <option key={c.code} value={c.code}>
                                                            {c.name} ({c.prefix})
                                                        </option>
                                                    ))}
                                                </select>
                                                <span className="text-xs font-bold">{selectedCountry.code}</span>
                                                <span className="text-xs font-bold text-slate-500">{selectedCountry.prefix}</span>
                                            </div>

                                            {/* Phone Field */}
                                            <input
                                                type="tel"
                                                required
                                                value={phone}
                                                onChange={(e) => setPhone(e.target.value)}
                                                placeholder="Enter Phone Number"
                                                className="flex-1 text-sm p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 transition-colors text-slate-800"
                                            />
                                        </div>
                                    </div>

                                    {/* Email Input */}
                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-slate-500">Email Id</label>
                                        <input
                                            type="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            placeholder="Enter Email Address"
                                            className="w-full text-sm p-3 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 transition-colors text-slate-800 placeholder:text-slate-400"
                                        />
                                    </div>

                                    {/* Submit Button */}
                                    <button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold text-xs sm:text-sm py-3.5 px-4 rounded-xl shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        {isSubmitting ? (
                                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        ) : (
                                            <>
                                                <span className="whitespace-nowrap">SUBMIT QUERY</span>
                                                <Send className="h-4 w-4 shrink-0" />
                                            </>
                                        )}
                                    </button>
                                </form>
                            </div>
                        ) : (
                            <div className="text-center space-y-4 py-6">
                                <div className="mx-auto w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 shadow-inner">
                                    <CheckCircle2 className="w-8 h-8" />
                                </div>
                                <div className="space-y-2">
                                    <h3 className="text-lg font-extrabold text-slate-900">Query Received!</h3>
                                    <p className="text-sm text-slate-500 leading-relaxed px-2">
                                        Thank you! An academic counselor will contact you shortly at{" "}
                                        <strong className="text-slate-700 font-bold">
                                            {selectedCountry.prefix} {phone}
                                        </strong>{" "}
                                        or via email.
                                    </p>
                                </div>
                                <button
                                    onClick={() => {
                                        setIsSubmitted(false);
                                        setQuery("");
                                        setPhone("");
                                        setEmail("");
                                        setIsOpen(false);
                                    }}
                                    className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                                >
                                    Done
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Toggle Button / Sticky Pill */}
            {!isOpen && (
                <button
                    onClick={() => setIsOpen(true)}
                    className="pointer-events-auto bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white px-4 py-2.5 sm:px-5 sm:py-3.5 rounded-full shadow-[0_5px_25px_rgba(99,102,241,0.3)] hover:shadow-[0_8px_30px_rgba(99,102,241,0.4)] active:scale-95 transition-all flex items-center gap-2 font-bold text-xs sm:text-sm cursor-pointer"
                >
                    <MessageSquare className="h-5 w-5" />
                    Drop us a Query
                    <span className="h-2 w-2 rounded-full bg-cyan-400 border border-white animate-pulse" />
                </button>
            )}
        </div>
    );
}
