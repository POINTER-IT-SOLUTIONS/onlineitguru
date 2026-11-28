"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight, Award, Code2 } from "lucide-react";
import { useHomeStore } from "@/store/homeStore";
import LeadCaptureModal from "@/components/modals/LeadCaptureModal";
import Image from "next/image";

function AnimatedHeadline({ text, subtext }: { text: string; subtext: string }) {
  const line1 = "Build Skills.";
  const line2 = "Get Certified.";
  const line3 = "Get Hired.";

  return (
    <div className="text-left">
      <h1
        className="text-4xl md:text-4xl lg:text-6xl font-bold leading-[1.05] tracking-tight text-white flex flex-col"
        aria-label={`${line1} ${line2} ${line3}`}
      >
        <span className="block">
          <span className="bg-clip-text text-transparent bg-gradient-to-b from-white to-gray-300">
            {line1}
          </span>
        </span>

        <span className="block py-1">
          <span
            className="bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 via-blue-400 to-cyan-400"
            style={{ backgroundSize: "200% 200%", animation: "gradient-shift 4s ease infinite" }}
          >
            {line2}
          </span>
        </span>

        <span className="block">
          <span className="bg-clip-text text-transparent bg-gradient-to-b from-white to-gray-200">
            {line3}
          </span>
        </span>
      </h1>

      <p className="mt-8 text-lg md:text-xl text-gray-300/90 max-w-2xl leading-relaxed border-l-2 border-purple-500/30 pl-6">
        {subtext}
      </p>

      <style jsx>{`
        @keyframes gradient-shift {
          0%, 100% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
        }
      `}</style>
    </div>
  );
}

export default function Hero() {
  const badge = useHomeStore((state) => state.hero.badge);
  const headline = useHomeStore((state) => state.hero.headline);
  const subtext = useHomeStore((state) => state.hero.subtext);
  const primaryCTA = useHomeStore((state) => state.hero.primaryCTA);
  const secondaryCTA = useHomeStore((state) => state.hero.secondaryCTA);

  const [isOpen, setIsOpen] = useState(false);

  return (
    <section className="relative min-h-screen flex items-start justify-center overflow-hidden bg-gray-950">
      <div className="absolute inset-0">
        <div className="absolute inset-4 bg-gradient-to-br from-gray-950 via-purple-1150/10 to-gray-1250" />

        <div className="absolute top-[20%] left-[20%] w-[600px] h-[500px] bg-pink-700/25 rounded-full blur-[120px] mix-blend-screen hidden lg:block" aria-hidden="true" />
        <div className="absolute bottom-[10%] right-[10%] w-[600px] h-[600px] bg-blue-600/20 rounded-full blur-[110px] hidden lg:block" aria-hidden="true" />
        <div className="absolute top-0 left-0 w-96 h-96 bg-purple-900/10 rounded-full blur-[80px] hidden lg:block" aria-hidden="true" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-900/10 rounded-full blur-[80px] hidden lg:block" aria-hidden="true" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-rose-900/10 rounded-full blur-[80px] hidden lg:block" aria-hidden="true" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-blue-900/10 rounded-full blur-[80px] hidden lg:block" aria-hidden="true" />
      </div>

      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 lg:px-8 pt-32 lg:pt-40 pb-20">
        <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-start">
          <div className="flex flex-col">
            <div className="inline-flex items-center self-start gap-2 bg-white/5 backdrop-blur-md border border-white/10 rounded-full px-4 py-1.5 mb-8">
                <div className="w-2 h-2 rounded-full bg-cyan-400" />
                <span className="text-purple-400 text-sm font-semibold">{badge}</span>
              </div>

              <AnimatedHeadline
                text={headline}
                subtext={subtext}
              />

              <div className="flex flex-wrap gap-4 mt-12">
                <Link href={primaryCTA.href}>
                  <Button className="w-56 h-14 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold shadow-xl shadow-purple-500/20 border border-white/10 group transition-all">
                    {primaryCTA.label}
                    <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
                <Button
                  onClick={() => setIsOpen(true)}
                  variant="outline"
                  className="w-56 h-14 rounded-full border-white/10 text-white hover:text-white hover:bg-white/5 font-semibold backdrop-blur-md bg-white/5 transition-all"
                >
                  {secondaryCTA.label}
                </Button>
              </div>
            </div>

            <div className="relative hidden lg:block">
              <div className="relative">
                <div className="absolute -inset-4 bg-gradient-to-r from-purple-600/20 to-blue-600/20 rounded-3xl blur-3xl opacity-50" />
                <Image
                  src="/AI-and-ml-course-online-it-guru.png"
                  alt="AI and ML Course - OnlineITGuru"
                  width={600}
                  height={500}
                  priority={true}
                  className="relative rounded-3xl shadow-2xl shadow-purple-500/20 border border-white/10 w-full h-auto object-cover aspect-[6/5]"
                  sizes="(min-width: 1024px) 50vw, 100vw"
                />

                <div className="absolute -left-8 top-1/4 p-4 rounded-2xl bg-gray-900/80 backdrop-blur-xl border border-white/10 shadow-2xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-green-500/20 flex items-center justify-center border border-green-500/30">
                      <Award className="w-5 h-5 text-green-400" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="text-white font-semibold text-sm">Certified</div>
                      <div className="text-gray-400 text-xs">Industry Recognition</div>
                    </div>
                  </div>
                </div>

                <div className="absolute -right-8 bottom-1/4 p-4 rounded-2xl bg-gray-900/80 backdrop-blur-xl border border-white/10 shadow-2xl">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center border border-purple-500/30">
                      <Code2 className="w-5 h-5 text-purple-400" aria-hidden="true" />
                    </div>
                    <div>
                      <div className="text-white font-semibold text-sm">Live Classes</div>
                      <div className="text-gray-400 text-xs">Interactive Learning</div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 hidden md:block" aria-hidden="true">
        <div className="w-6 h-10 rounded-full border-2 border-white/30 flex items-start justify-center p-2">
          <div className="w-1.5 h-1.5 rounded-full bg-white" />
        </div>
      </div>

      <LeadCaptureModal
        isOpen={isOpen}
        onOpenChange={setIsOpen}
        title="Get Started Today"
        subtitle="Fill the form and our team will reach out to you"
        buttonText="Book Free Demo"
        source="hero_modal"
      />
    </section>
  );
}
