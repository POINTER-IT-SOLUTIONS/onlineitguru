"use client";

import React, { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { countryCodes } from "@/lib/country-codes";
import { useHomeStore } from "@/store/homeStore";
import { useFormAntiSpam } from "@/hooks/useFormAntiSpam";

export default function CorporateContactSection() {
    const { validateSubmission, HoneypotInput } = useFormAntiSpam({ formId: "corporate_contact" });
    const createEnquiry = useHomeStore((s) => s.createEnquiry);
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [phone, setPhone] = useState("");
    const [company, setCompany] = useState("");
    const [selectedCountry, setSelectedCountry] = useState(countryCodes[0]);
    const [agree, setAgree] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);

    const handleCustomSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const spamCheck = validateSubmission({ name, phone, email });
        if (spamCheck.isSpam) {
            setIsSubmitted(true);
            return;
        }

        setIsSubmitting(true);
        try {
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
                name,
                email,
                country: selectedCountry.code,
                countryCode: selectedCountry.prefix,
                phone: cleanPhone,
                companyName: company,
                message: "Corporate Contact Proposal Request",
                source: "corporate_training_page"
            });
            if (res.success) {
                setIsSubmitted(true);
            } else {
                alert(res.message || "Failed to submit request. Please try again.");
            }
        } catch (error) {
            console.error("Custom submit error:", error);
            alert("An error occurred. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 relative z-10 border-t border-white/5 bg-[#0b1736] overflow-hidden w-full max-w-full">
            {/* Background Grid Pattern */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-20">
                {/* Grid Lines */}
                <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f4a9b_1px,transparent_1px),linear-gradient(to_bottom,#1f4a9b_1px,transparent_1px)] bg-[size:4rem_4rem]" />
                {/* Brand Radial Glow */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#1f4a9b]/30 rounded-full blur-[120px]" />
            </div>

            <div className="max-w-7xl mx-auto relative z-10 w-full">
                <div className="grid lg:grid-cols-12 gap-10 lg:gap-16 items-center">
                    {/* Left Column: Heading Content */}
                    <div className="lg:col-span-6 space-y-4 sm:space-y-6 text-left">
                        <h2 className="text-2.5xl sm:text-4xl lg:text-5xl font-black text-white leading-tight font-inter break-words">
                            Ready to Build a Future-Ready Workforce with AI & Digital Skills?
                        </h2>
                        <p className="text-slate-300 text-sm sm:text-base lg:text-lg leading-relaxed font-medium break-words">
                            Let’s connect to understand your training goals and explore learning solutions tailored to your organization’s needs.
                        </p>
                    </div>

                    {/* Right Column: Custom White Card Form */}
                    <div className="lg:col-span-6 flex justify-center lg:justify-end w-full">
                        <div className="bg-white p-5 sm:p-8 rounded-3xl shadow-2xl border border-slate-100 max-w-md w-full min-w-0 text-slate-800 relative">
                            <h3 className="text-lg sm:text-xl font-bold text-center text-slate-800 mb-6 font-inter">
                                Speak to Solution Expert
                            </h3>

                            {isSubmitted ? (
                                <div className="py-12 flex flex-col items-center justify-center text-center">
                                    <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-500 flex items-center justify-center mb-6 shadow-inner">
                                        <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                                    </div>
                                    <h4 className="text-2xl font-bold text-slate-900 mb-2">Thank You!</h4>
                                    <p className="text-sm text-slate-500 max-w-xs font-medium">
                                        Your request has been successfully submitted. Our enterprise solutions expert will get back to you shortly.
                                    </p>
                                </div>
                            ) : (
                                <form onSubmit={handleCustomSubmit} className="space-y-5">
                                    <HoneypotInput />
                                    {/* Name */}
                                    <div className="space-y-1">
                                        <input
                                            type="text"
                                            required
                                            placeholder="Name*"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            className="w-full min-w-0 h-11 border-b border-t-0 border-l-0 border-r-0 border-slate-200 rounded-none focus:outline-none focus:border-[#1f4a9b] px-0 text-slate-800 text-xs sm:text-sm font-semibold placeholder:text-slate-400 transition-colors bg-transparent"
                                        />
                                    </div>

                                    {/* Work Email */}
                                    <div className="space-y-1">
                                        <input
                                            type="email"
                                            required
                                            placeholder="Work Email*"
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="w-full min-w-0 h-11 border-b border-t-0 border-l-0 border-r-0 border-slate-200 rounded-none focus:outline-none focus:border-[#1f4a9b] px-0 text-slate-800 text-xs sm:text-sm font-semibold placeholder:text-slate-400 transition-colors bg-transparent"
                                        />
                                    </div>

                                    {/* Country Code and Phone */}
                                    <div className="flex gap-2 sm:gap-3 items-end w-full">
                                        <div className="relative w-[100px] sm:w-[110px] flex-shrink-0 border-b border-slate-200 h-11 flex items-center justify-between pb-1">
                                            <span className="text-xs sm:text-sm font-semibold text-slate-800 truncate pr-1">
                                                {selectedCountry.code} ({selectedCountry.prefix})
                                            </span>
                                            <div className="pointer-events-none text-slate-400 flex-shrink-0">
                                                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
                                            </div>
                                            <select
                                                value={selectedCountry.code}
                                                onChange={(e) => {
                                                    const found = countryCodes.find(c => c.code === e.target.value);
                                                    if (found) setSelectedCountry(found);
                                                }}
                                                aria-label="Country Code Select"
                                                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                            >
                                                {countryCodes.map((c) => (
                                                    <option key={`${c.code}-${c.prefix}`} value={c.code} className="bg-white text-slate-900">
                                                        {c.name} ({c.prefix})
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <input
                                                type="tel"
                                                required
                                                placeholder="Phone Number*"
                                                value={phone}
                                                onChange={(e) => setPhone(e.target.value.replace(/[^0-9]/g, ''))}
                                                className="w-full min-w-0 h-11 border-b border-t-0 border-l-0 border-r-0 border-slate-200 rounded-none focus:outline-none focus:border-[#1f4a9b] px-0 text-slate-800 text-xs sm:text-sm font-semibold placeholder:text-slate-400 transition-colors bg-transparent"
                                            />
                                        </div>
                                    </div>

                                    {/* Company */}
                                    <div className="space-y-1">
                                        <input
                                            type="text"
                                            required
                                            placeholder="Company*"
                                            value={company}
                                            onChange={(e) => setCompany(e.target.value)}
                                            className="w-full min-w-0 h-11 border-b border-t-0 border-l-0 border-r-0 border-slate-200 rounded-none focus:outline-none focus:border-[#1f4a9b] px-0 text-slate-800 text-xs sm:text-sm font-semibold placeholder:text-slate-400 transition-colors bg-transparent"
                                        />
                                    </div>

                                    {/* Privacy Checkbox */}
                                    <div className="pt-2">
                                        <label className="flex items-start gap-2.5 text-xs text-slate-500 font-semibold cursor-pointer select-none">
                                            <input
                                                type="checkbox"
                                                required
                                                checked={agree}
                                                onChange={(e) => setAgree(e.target.checked)}
                                                className="mt-0.5 h-4 w-4 rounded border-slate-350 text-[#1f4a9b] focus:ring-[#1f4a9b] flex-shrink-0"
                                            />
                                            <span className="text-left leading-normal">
                                                By providing your contact details, you agree to our{" "}
                                                <a href="/p/privacy-policy" className="text-[#1f4a9b] underline">Privacy Policy</a>.
                                            </span>
                                        </label>
                                    </div>

                                    {/* Submit Button */}
                                    <Button
                                        type="submit"
                                        disabled={isSubmitting}
                                        className="w-full bg-[#1f4a9b] hover:bg-[#153470] text-white font-bold h-12 rounded-xl text-sm transition-all shadow-md mt-4 cursor-pointer flex items-center justify-center gap-2 border-0"
                                    >
                                        {isSubmitting ? (
                                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        ) : (
                                            "Contact Us"
                                        )}
                                    </Button>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
