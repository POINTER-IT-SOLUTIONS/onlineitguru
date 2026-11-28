"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { User, Mail, Phone, BookOpen, Send, Lock, Building2, CheckCircle2 } from "lucide-react";
import { useHomeStore } from "@/store/homeStore";
import { cn } from "@/lib/utils";
import { countryCodes } from "@/lib/country-codes";
import { useFormAntiSpam } from "@/hooks/useFormAntiSpam";

export interface ContactFormProps {
  showTitle?: boolean;
  className?: string;
  onSuccess?: () => void;
  showCourseSelect?: boolean;
  compact?: boolean;
  isCorporate?: boolean;
  theme?: "light" | "dark";
  source?: string;
  defaultCourseId?: string;
  defaultCourseName?: string;
  selfPaced?: boolean;
  livePrice?: number;
  buttonText?: string;
}

export default function ContactForm({ 
  showTitle = true, 
  className, 
  onSuccess,
  showCourseSelect = false,
  compact = false,
  isCorporate = false,
  theme = "dark",
  source,
  defaultCourseId,
  defaultCourseName,
  selfPaced,
  livePrice,
  buttonText
}: ContactFormProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [selectedCountry, setSelectedCountry] = useState(countryCodes[0]); // Default to IN (+91)
  const [phone, setPhone] = useState("");
  const [courseId, setCourseId] = useState("");
  const [message, setMessage] = useState(""); // optional message
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const { courses, fetchCourses, createEnquiry, activeResource } = useHomeStore();

  useEffect(() => {
    if (courses.length === 0) {
      fetchCourses();
    } else if (defaultCourseId) {
      setCourseId(defaultCourseId);
    }
  }, [courses, fetchCourses, defaultCourseId]);

  const { validateSubmission, HoneypotInput } = useFormAntiSpam({ formId: "contact_form" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (showCourseSelect && !isCorporate && !courseId) {
      alert("Please select a course interest.");
      return;
    }

    const spamCheck = validateSubmission({ name, phone, email, message });
    if (spamCheck.isSpam) {
      setIsSubmitted(true);
      return;
    }

    setIsSubmitting(true);

    const selectedCourse = !isCorporate ? courses.find(c => c.id === courseId) : undefined;
    const selectedCourseTitle = !isCorporate ? (defaultCourseName || (selectedCourse ? selectedCourse.title : "")) : "";
    
    let prefix = "";
    if (selectedCourseTitle) {
      prefix = `[Interested Course: ${selectedCourseTitle}] `;
    } else if (activeResource) {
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

    const finalMessage = `${prefix}${message}`;

    // Extract course details
    const selfPacedVal = !isCorporate && selfPaced !== undefined ? selfPaced : false;
    const livePriceVal = !isCorporate && livePrice !== undefined 
      ? livePrice 
      : (!isCorporate && selectedCourse 
          ? (selfPacedVal 
              ? Number(String(selectedCourse.price || 0).replace(/[^0-9.]/g, "")) 
              : Number(String((selectedCourse as any).originalPrice || (selectedCourse as any).livePrice || 0).replace(/[^0-9.]/g, ""))) 
          : undefined);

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
      companyName: isCorporate ? companyName : undefined,
      message: finalMessage,
      source: source || (isCorporate ? "corporate_training_form" : "contact_form"),
      course: !isCorporate ? (selectedCourseTitle || activeResource?.title || undefined) : undefined,
      selfPaced: isCorporate ? undefined : selfPacedVal,
      livePrice: isCorporate ? undefined : (livePriceVal || undefined),
      selfPacedPrice: isCorporate ? undefined : (selfPacedVal ? livePriceVal : undefined),
    });

    setIsSubmitting(false);
    if (res.success) {
      setIsSubmitted(true);
      try {
        const { trackEvent } = await import('@/lib/tracking');
        const trackingEvent = source?.includes('demo') ? 'bookademo'
          : source?.includes('certified') ? 'getcertified'
          : source?.includes('touch') ? 'getintouch'
          : 'bookademo';
        trackEvent(trackingEvent, 0, { courseTitle: selectedCourseTitle, email });
      } catch {}
      setTimeout(() => {
        onSuccess?.();
      }, 2500);
    } else {
      alert(res.message || "Failed to submit enquiry. Please try again.");
    }
  };

  if (isSubmitted) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className={cn(
          "p-10 md:p-14 rounded-[2.5rem] w-full max-w-2xl mx-auto flex flex-col items-center justify-center py-16 text-center",
          theme === "light"
            ? "bg-white border border-slate-100 shadow-2xl text-slate-800"
            : "bg-gradient-to-br from-slate-900/80 to-slate-900/40 border border-white/10 backdrop-blur-2xl shadow-2xl text-white",
          className
        )}
      >
        <div className={cn(
          "w-16 h-16 rounded-full flex items-center justify-center mb-6",
          theme === "light" ? "bg-emerald-50 text-emerald-500 shadow-inner" : "bg-emerald-500/20 border border-emerald-500"
        )}>
          <CheckCircle2 className={cn("w-8 h-8", theme === "light" ? "text-emerald-500" : "text-emerald-400")} />
        </div>
        <h3 className={cn("text-2xl font-bold mb-2", theme === "light" ? "text-slate-900" : "text-white")}>Thank You!</h3>
        <p className={cn("text-sm max-w-sm", theme === "light" ? "text-slate-500" : "text-slate-400")}>
          Your request has been successfully submitted. Our team will contact you shortly.
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, x: 30 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      className={cn(
        "p-4 sm:p-10 md:p-14 rounded-3xl sm:rounded-[2.0rem] w-full max-w-2xl mx-auto",
        theme === "light"
          ? "bg-white border border-slate-100 shadow-none text-slate-800"
          : "bg-gradient-to-br from-slate-900/80 to-slate-900/40 border border-white/10 backdrop-blur-2xl shadow-2xl",
        className
      )}
    >
    
      <form onSubmit={handleSubmit} className={cn("space-y-4", compact && "space-y-3")}>
        <HoneypotInput />
        {/* 2x2 Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative group">
            <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-indigo-400 transition-colors" />
            <label htmlFor="form-name" className="sr-only">Your Name</label>
            <input
              id="form-name"
              type="text"
              placeholder="Your Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              aria-label="Your Name"
              className={cn(
                "w-full pl-12 pr-4 rounded-lg focus:outline-none focus:border-indigo-500 transition-all text-sm",
                theme === "light"
                  ? "bg-white border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:bg-white shadow-sm"
                  : "bg-white/5 border border-white/10 text-white placeholder:text-slate-500 focus:bg-white/10",
                compact ? "h-12" : "h-14"
              )}
            />
          </div>
          
          <div className="relative group">
            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-indigo-400 transition-colors" />
            <label htmlFor="form-email" className="sr-only">Email Address</label>
            <input
              id="form-email"
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              aria-label="Email Address"
              className={cn(
                "w-full pl-12 pr-4 rounded-lg focus:outline-none focus:border-indigo-500 transition-all text-sm",
                theme === "light"
                  ? "bg-white border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:bg-white shadow-sm"
                  : "bg-white/5 border border-white/10 text-white placeholder:text-slate-500 focus:bg-white/10",
                compact ? "h-12" : "h-14"
              )}
            />
          </div>

          <div className={cn("flex gap-1.5 sm:gap-2 relative group min-w-0", (!showCourseSelect && !isCorporate) && "col-span-1 md:col-span-2")}>
            <div className="relative w-[110px] sm:w-[120px] flex-shrink-0">
              <label htmlFor="country-code-select" className="sr-only">Country Code</label>
              <select
                id="country-code-select"
                value={selectedCountry.code}
                onChange={(e) => {
                  const found = countryCodes.find(c => c.code === e.target.value);
                  if (found) setSelectedCountry(found);
                }}
                aria-label="Country Code Select"
                className={cn(
                  "w-full pl-2.5 pr-6 rounded-lg appearance-none focus:outline-none focus:border-indigo-500 transition-all cursor-pointer text-xs sm:text-sm font-medium truncate",
                  theme === "light"
                    ? "bg-white border border-slate-200 text-slate-800 focus:bg-white shadow-sm"
                    : "bg-white/5 border border-white/10 text-white focus:bg-white/10",
                  compact ? "h-12" : "h-14"
                )}
              >
                {countryCodes.map((c) => (
                  <option 
                    key={`${c.code}-${c.prefix}`} 
                    value={c.code} 
                    className="bg-white text-slate-900 text-xs sm:text-sm"
                  >
                    {c.name} ({c.prefix})
                  </option>
                ))}
              </select>
              <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg className="w-3.5 h-3.5 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
              </div>
            </div>
            
            <div className="relative flex-1 min-w-0 group">
              <label htmlFor="form-phone" className="sr-only">Phone Number</label>
              <input
                id="form-phone"
                type="tel"
                placeholder="Phone Number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                aria-label="Phone Number"
                className={cn(
                  "w-full pl-3 pr-2 rounded-lg focus:outline-none focus:border-indigo-500 transition-all font-medium tracking-tight",
                  theme === "light"
                    ? "bg-white border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:bg-white shadow-sm"
                    : "bg-white/5 border border-white/10 text-white placeholder:text-slate-500 focus:bg-white/10",
                  compact ? "h-12 text-xs sm:text-sm" : "h-14 text-sm"
                )}
              />
            </div>
          </div>

          {isCorporate && (
            <div className="relative group">
              <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-indigo-400 transition-colors" />
              <label htmlFor="form-company" className="sr-only">Company Name</label>
              <input
                id="form-company"
                type="text"
                placeholder="Company Name"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                required
                aria-label="Company Name"
                className={cn(
                  "w-full pl-12 pr-4 rounded-lg focus:outline-none focus:border-indigo-500 transition-all text-sm",
                  theme === "light"
                    ? "bg-white border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:bg-white shadow-sm"
                    : "bg-white/5 border border-white/10 text-white placeholder:text-slate-500 focus:bg-white/10",
                  compact ? "h-12" : "h-14"
                )}
              />
            </div>
          )}

          {!isCorporate && showCourseSelect && (
            <div className="relative group">
              <BookOpen className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500 group-focus-within:text-indigo-400 transition-colors" />
              <label htmlFor="course-select" className="sr-only">Select Course Interest</label>
              <select
                id="course-select"
                required
                value={courseId}
                onChange={(e) => setCourseId(e.target.value)}
                aria-label="Select Course Interest"
                className={cn(
                  "w-full pl-12 pr-10 rounded-lg appearance-none focus:outline-none focus:border-indigo-500 transition-all cursor-pointer text-sm",
                  theme === "light"
                    ? "bg-white border border-slate-200 text-slate-800 focus:bg-white shadow-sm"
                    : "bg-white/5 border border-white/10 text-white focus:bg-white/10",
                  compact ? "h-12" : "h-14"
                )}
              >
                <option value="" disabled className="bg-white text-slate-500">
                  {courses.length === 0 ? "Loading courses..." : "Select Course Interest"}
                </option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id} className="bg-white text-slate-900">
                    {course.title}
                  </option>
                ))}
              </select>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                <svg className="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
              </div>
            </div>
          )}
        </div>

        {/* Textarea */}
        <div className="relative group">
          <label htmlFor="form-message" className="sr-only">Your Message (Optional)</label>
          <textarea
            id="form-message"
            placeholder="Your Message (Optional)"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            aria-label="Your Message (Optional)"
            className={cn(
              "w-full focus:outline-none focus:border-indigo-500 transition-all resize-none text-sm",
              theme === "light"
                ? "bg-white border border-slate-200 text-slate-800 placeholder:text-slate-400 focus:bg-white shadow-sm"
                : "bg-white/5 border border-white/10 text-white placeholder:text-slate-500 focus:bg-white/10",
              compact ? "min-h-[90px] p-4 rounded-lg" : "min-h-[160px] p-6 rounded-[1rem]"
            )}
          />
        </div>

        {/* Button */}
        <button
          type="submit"
          disabled={isSubmitting}
          className={cn(
            "w-full rounded-full bg-gradient-to-r from-purple-600 to-blue-600 text-white font-bold flex items-center justify-center gap-2 sm:gap-3 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_0_20px_rgba(79,70,229,0.3)] group border border-white/20 cursor-pointer px-4",
            compact ? "h-12 text-xs sm:text-sm" : "h-12 sm:h-14 md:h-16 text-sm sm:text-base md:text-lg lg:text-xl"
          )}
        >
          <span className="whitespace-nowrap">
            {isSubmitting ? "Processing..." : (buttonText || (isCorporate ? "Request a Quote" : "Book Free Demo"))}
          </span>
          <Send className={cn("group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform shrink-0", compact ? "w-3.5 h-3.5 sm:w-4 sm:h-4" : "w-4 h-4 sm:w-5 sm:h-5")} />
        </button>

        {/* Footer Info */}
        <div className={cn("flex items-center justify-center gap-2 text-slate-500", compact ? "mt-3 text-[11px]" : "mt-6 text-sm")}>
          <Lock className={cn("text-amber-500/80", compact ? "w-3.5 h-3.5" : "w-4 h-4")} />
          <span>Your information is secure and never shared</span>
        </div>
      </form>
    </motion.div>
  );
}
