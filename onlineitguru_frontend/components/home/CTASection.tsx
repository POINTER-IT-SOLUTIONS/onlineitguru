"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import LeadCaptureModal from "@/components/modals/LeadCaptureModal";

export default function CTASection() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <section className="py-24 px-6 bg-[#020617]">
      <div className="max-w-5xl mx-auto px-6 lg:px-8">
        <div
          className="relative p-10 md:p-14 rounded-[1.0rem] overflow-hidden bg-gradient-to-br from-indigo-900/40 via-slate-900/60 to-purple-900/40 border border-white/5 shadow-2xl text-center"
        >
          <div className="absolute -top-24 -left-24 w-64 h-64 bg-indigo-500/10 blur-[100px] rounded-lg" />
          <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-purple-500/10 blur-[100px] rounded-full" />

          <div className="relative z-10">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4 font-inter tracking-tight">
              Start Your Journey Today
            </h2>
            <p className="text-slate-400 mb-8 max-w-lg mx-auto text-base md:text-lg font-medium leading-relaxed font-inter">
              Join 10,000+ professionals who have transformed their careers with us.
            </p>

            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/courses">
                <button className="h-12 px-8 rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold text-base flex items-center gap-2 hover:scale-105 active:scale-95 transition-all shadow-[0_0_20px_rgba(99,102,241,0.4)]">
                  Browse Courses
                  <ArrowRight className="w-4 h-4" />
                </button>
              </Link>

              <button
                onClick={() => setIsOpen(true)}
                className="h-12 px-8 rounded-full bg-white/5 border border-white/10 text-white font-bold text-base hover:bg-white/10 transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                Talk to Advisor
              </button>
            </div>
          </div>
        </div>
      </div>

      <LeadCaptureModal
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        title="Talk to Advisor"
        subtitle="Fill the form and our team will reach out to you"
        buttonText="Book Free Demo"
        source="cta_advisor_modal"
      />
    </section>
  );
}
