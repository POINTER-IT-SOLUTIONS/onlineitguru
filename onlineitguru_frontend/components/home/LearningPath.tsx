"use client";

import React, { useState, useEffect } from 'react';
import { 
  ClipboardCheck, 
  Video, 
  Code2, 
  Target, 
  Award, 
  Briefcase, 
  ArrowRight, 
  Sparkles, 
  Infinity as InfinityIcon,
  CheckCircle2,
  ChevronRight
} from 'lucide-react';

interface StepItem {
  step: string;
  phase: string;
  title: string;
  description: string;
  icon: React.ElementType;
  tag: string;
  gradient: string;
  glowColor: string;
  accentColor: string;
}

const steps: StepItem[] = [
  {
    step: "01",
    phase: "Phase 1: Skill Mastery",
    title: "Enrollment & Onboarding",
    description: "Quick registration with personalized skill assessment & curated curriculum blueprint.",
    icon: ClipboardCheck,
    tag: "Get Started",
    gradient: "from-purple-600 to-purple-500",
    glowColor: "rgba(147, 51, 234, 0.4)",
    accentColor: "#9333ea"
  },
  {
    step: "02",
    phase: "Phase 1: Skill Mastery",
    title: "Live Interactive Sessions",
    description: "Engage with expert industry trainers in real-time with hands-on Q&A, polls, and discussions.",
    icon: Video,
    tag: "Live Classes",
    gradient: "from-purple-600 to-indigo-600",
    glowColor: "rgba(124, 58, 237, 0.4)",
    accentColor: "#7c3aed"
  },
  {
    step: "03",
    phase: "Phase 1: Skill Mastery",
    title: "Hands-on Practice",
    description: "Deep dive into real-world labs, continuous code challenges, and peer reviews.",
    icon: Code2,
    tag: "Daily Labs",
    gradient: "from-indigo-600 to-blue-600",
    glowColor: "rgba(99, 102, 241, 0.4)",
    accentColor: "#6366f1"
  },
  {
    step: "04",
    phase: "Phase 2: Career Launch",
    title: "Project Development",
    description: "Build end-to-end, portfolio-worthy production projects with 1-on-1 mentor guidance.",
    icon: Target,
    tag: "Capstones",
    gradient: "from-blue-600 to-cyan-500",
    glowColor: "rgba(59, 130, 246, 0.4)",
    accentColor: "#3b82f6"
  },
  {
    step: "05",
    phase: "Phase 2: Career Launch",
    title: "Certification",
    description: "Earn globally recognized credentials and validate your expertise with industry accreditation.",
    icon: Award,
    tag: "Verified",
    gradient: "from-blue-600 to-blue-500",
    glowColor: "rgba(37, 99, 235, 0.4)",
    accentColor: "#2563eb"
  },
  {
    step: "06",
    phase: "Phase 2: Career Launch",
    title: "Career Placement",
    description: "Fast-track mock interviews, resume polishing, and placement across 200+ top hiring partners.",
    icon: Briefcase,
    tag: "Job Ready",
    gradient: "from-blue-500 to-indigo-600",
    glowColor: "rgba(37, 99, 235, 0.5)",
    accentColor: "#2563eb"
  }
];

export default function LearningPath() {
  const [activeStep, setActiveStep] = useState<number>(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(true);

  // Auto cycle active step smoothly if user is not manually hovering
  useEffect(() => {
    if (!isAutoPlaying) return;
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % steps.length);
    }, 3800);
    return () => clearInterval(interval);
  }, [isAutoPlaying]);

  const currentStep = steps[activeStep];

  return (
    <section className="relative py-24 bg-[#020617] overflow-hidden">
      {/* Background ambient lighting matching purple-to-blue gradient */}
      <div className="absolute top-1/4 left-1/10 w-96 h-96 bg-purple-600/15 rounded-full blur-3xl pointer-events-none -translate-x-1/2 -translate-y-1/2" />
      <div className="absolute top-1/2 right-1/10 w-96 h-96 bg-blue-600/15 rounded-full blur-3xl pointer-events-none translate-x-1/4" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1e1b4b08_1px,transparent_1px),linear-gradient(to_bottom,#1e1b4b08_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] pointer-events-none" />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 z-10">
        
        {/* Section Header */}
        <div className="text-center mb-12 md:mb-16">
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs sm:text-sm font-semibold mb-5 shadow-[0_0_20px_rgba(147,51,234,0.2)]">
            <InfinityIcon className="w-4 h-4 text-purple-400 animate-pulse" />
            <span>Your Approach</span>
          </div>

          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white font-inter mb-5 tracking-tight">
            Your{" "}
            <span className="bg-gradient-to-r from-purple-500 via-indigo-400 to-blue-500 bg-clip-text text-transparent">
              Continuous Learning Loop
            </span>
          </h2>

          <p className="text-slate-400 max-w-2xl mx-auto text-base sm:text-lg leading-relaxed font-inter">
            A seamless, infinite 6-step lifecycle engineered to take you from foundational understanding to full-fledged career placement.
          </p>

          {/* Phase Indicators */}
          <div className="flex flex-wrap items-center justify-center gap-4 mt-8">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-purple-950/50 border border-purple-500/30 text-xs text-purple-300">
              <span className="w-2 h-2 rounded-full bg-purple-400 animate-ping" />
              <span>Steps 01 - 03: Skill Mastery & Practice</span>
            </div>
            <div className="text-slate-600 hidden sm:inline">•</div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-blue-950/50 border border-blue-500/30 text-xs text-blue-300">
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />
              <span>Steps 04 - 06: Projects & Career Launch</span>
            </div>
          </div>
        </div>

        {/* 
          =======================================================
          DESKTOP & LARGE SCREEN: THE DEVOPS INFINITY LOOP WITH STEPS
          =======================================================
        */}
        <div 
          className="hidden lg:block relative w-full max-w-6xl mx-auto h-[620px] mb-12 select-none"
          onMouseEnter={() => setIsAutoPlaying(false)}
          onMouseLeave={() => setIsAutoPlaying(true)}
        >
          {/* THE SVG INFINITY SYMBOL PATH */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            viewBox="0 0 1200 600"
            fill="none"
            preserveAspectRatio="xMidYMid meet"
          >
            <defs>
              {/* Requested gradient: from-purple-600 to-blue-600 */}
              <linearGradient id="infinityGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#9333ea" />    {/* purple-600 */}
                <stop offset="30%" stopColor="#a855f7" />   {/* purple-500 */}
                <stop offset="50%" stopColor="#6366f1" />   {/* indigo-500 */}
                <stop offset="70%" stopColor="#3b82f6" />   {/* blue-500 */}
                <stop offset="100%" stopColor="#2563eb" />  {/* blue-600 */}
              </linearGradient>

              {/* Glowing aura filter */}
              <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="7" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Background track (subtle dark line) */}
            <path
              d="M 600,300 C 450,110 200,110 130,300 C 200,490 450,490 600,300 C 750,110 1000,110 1070,300 C 1000,490 750,490 600,300 Z"
              stroke="#1e293b"
              strokeWidth="10"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.6"
            />

            {/* Layer 1: Wide blurred glowing back-layer */}
            <path
              d="M 600,300 C 450,110 200,110 130,300 C 200,490 450,490 600,300 C 750,110 1000,110 1070,300 C 1000,490 750,490 600,300 Z"
              stroke="url(#infinityGrad)"
              strokeWidth="18"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.3"
              className="blur-md"
            />

            {/* Layer 2: Main glowing gradient line path (from-purple-600 to-blue-600) */}
            <path
              id="mainInfinityPath"
              d="M 600,300 C 450,110 200,110 130,300 C 200,490 450,490 600,300 C 750,110 1000,110 1070,300 C 1000,490 750,490 600,300 Z"
              stroke="url(#infinityGrad)"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
              filter="url(#neonGlow)"
            />

            {/* 3D Ribbon crossover cut: bottom-right to top-left passes over with a clean gap */}
            {/* Gap mask around center crossover */}
            <path
              d="M 545,340 C 570,320 600,300 600,300 C 600,300 630,280 655,260"
              stroke="#020617"
              strokeWidth="14"
              strokeLinecap="round"
            />
            {/* Foreground crossover stroke connecting the ribbon cleanly */}
            <path
              d="M 525,355 C 565,325 600,300 600,300 C 600,300 635,275 675,245"
              stroke="url(#infinityGrad)"
              strokeWidth="5"
              strokeLinecap="round"
              filter="url(#neonGlow)"
            />

            {/* Animated light beam / particle moving endlessly along the infinity loop */}
            <path
              d="M 600,300 C 450,110 200,110 130,300 C 200,490 450,490 600,300 C 750,110 1000,110 1070,300 C 1000,490 750,490 600,300 Z"
              stroke="#ffffff"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray="90 1450"
              className="opacity-90"
            >
              <animate
                attributeName="stroke-dashoffset"
                from="0"
                to="-1540"
                dur="4.5s"
                repeatCount="indefinite"
              />
            </path>
          </svg>

          {/* Center Crossover Junction Hub */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
            <div className="relative flex items-center justify-center">
              <div className="w-12 h-12 rounded-full bg-[#020617]/90 border border-indigo-500/40 flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.5)]">
                <InfinityIcon className="w-5 h-5 text-indigo-400 animate-spin" style={{ animationDuration: '14s' }} />
              </div>
              <span className="absolute -bottom-6 text-[10px] tracking-wider uppercase font-bold text-indigo-300 whitespace-nowrap bg-slate-900/80 px-2 py-0.5 rounded-full border border-indigo-500/30">
                Continuous Flow
              </span>
            </div>
          </div>

          {/* 
            =======================================================
            6 STEPS POSITIONED DIRECTLY ON THE INFINITY SYMBOL PATH
            Left Loop: Steps 1, 2, 3 (Purple theme)
            Right Loop: Steps 4, 5, 6 (Blue theme)
            =======================================================
          */}

          {/* STEP 1: Top-Left (x: 29%, y: 22%) */}
          <StepOverlayItem
            stepData={steps[0]}
            stepIndex={0}
            isActive={activeStep === 0}
            onClick={() => setActiveStep(0)}
            coords="left-[29%] top-[22%]"
            cardPosition="bottom-full mb-4 -translate-x-1/2"
            align="top"
          />

          {/* STEP 2: Left Apex (x: 10.8%, y: 50%) - Card sits inside left lobe */}
          <StepOverlayItem
            stepData={steps[1]}
            stepIndex={1}
            isActive={activeStep === 1}
            onClick={() => setActiveStep(1)}
            coords="left-[10.8%] top-[50%]"
            cardPosition="left-full ml-4 -translate-y-1/2"
            align="left"
          />

          {/* STEP 3: Bottom-Left (x: 29%, y: 78%) */}
          <StepOverlayItem
            stepData={steps[2]}
            stepIndex={2}
            isActive={activeStep === 2}
            onClick={() => setActiveStep(2)}
            coords="left-[29%] top-[78%]"
            cardPosition="top-full mt-4 -translate-x-1/2"
            align="bottom"
          />

          {/* STEP 4: Top-Right (x: 71%, y: 22%) */}
          <StepOverlayItem
            stepData={steps[3]}
            stepIndex={3}
            isActive={activeStep === 3}
            onClick={() => setActiveStep(3)}
            coords="left-[71%] top-[22%]"
            cardPosition="bottom-full mb-4 -translate-x-1/2"
            align="top"
          />

          {/* STEP 5: Right Apex (x: 89.2%, y: 50%) - Card sits inside right lobe */}
          <StepOverlayItem
            stepData={steps[4]}
            stepIndex={4}
            isActive={activeStep === 4}
            onClick={() => setActiveStep(4)}
            coords="left-[89.2%] top-[50%]"
            cardPosition="right-full mr-4 -translate-y-1/2"
            align="right"
          />

          {/* STEP 6: Bottom-Right (x: 71%, y: 78%) */}
          <StepOverlayItem
            stepData={steps[5]}
            stepIndex={5}
            isActive={activeStep === 5}
            onClick={() => setActiveStep(5)}
            coords="left-[71%] top-[78%]"
            cardPosition="top-full mt-4 -translate-x-1/2"
            align="bottom"
          />
        </div>

        {/* 
          =======================================================
          MOBILE & TABLET VIEW (< 1024px)
          Interactive Scaled Infinity Loop + Active Step Showcase + 6 Step Cards
          =======================================================
        */}
        <div className="block lg:hidden mb-12">
          {/* Mini Interactive Infinity Vector with Tappable Nodes */}
          <div className="relative w-full max-w-md mx-auto aspect-[2/1] mb-8 select-none">
            <svg
              className="w-full h-full"
              viewBox="0 0 800 400"
              fill="none"
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                <linearGradient id="mobInfinityGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#9333ea" />
                  <stop offset="50%" stopColor="#6366f1" />
                  <stop offset="100%" stopColor="#2563eb" />
                </linearGradient>
              </defs>

              {/* Glowing Infinity line */}
              <path
                d="M 400,200 C 300,70 130,70 85,200 C 130,330 300,330 400,200 C 500,70 670,70 715,200 C 670,330 500,330 400,200 Z"
                stroke="url(#mobInfinityGrad)"
                strokeWidth="6"
                strokeLinecap="round"
                className="filter drop-shadow-[0_0_12px_rgba(147,51,234,0.5)]"
              />

              {/* Moving beam */}
              <path
                d="M 400,200 C 300,70 130,70 85,200 C 130,330 300,330 400,200 C 500,70 670,70 715,200 C 670,330 500,330 400,200 Z"
                stroke="#ffffff"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray="60 900"
              >
                <animate
                  attributeName="stroke-dashoffset"
                  from="0"
                  to="-960"
                  dur="3.5s"
                  repeatCount="indefinite"
                />
              </path>
            </svg>

            {/* Mobile Tappable Badges positioned on the loop */}
            {[
              { idx: 0, pos: "left-[28%] top-[24%]" },
              { idx: 1, pos: "left-[10%] top-[50%]" },
              { idx: 2, pos: "left-[28%] top-[76%]" },
              { idx: 3, pos: "left-[72%] top-[24%]" },
              { idx: 4, pos: "left-[90%] top-[50%]" },
              { idx: 5, pos: "left-[72%] top-[76%]" },
            ].map(({ idx, pos }) => {
              const isCurr = activeStep === idx;
              const StepIcon = steps[idx].icon;
              return (
                <button
                  key={idx}
                  onClick={() => {
                    setActiveStep(idx);
                    setIsAutoPlaying(false);
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full flex items-center justify-center transition-all duration-300 ${pos} ${
                    isCurr
                      ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white scale-125 shadow-[0_0_15px_rgba(147,51,234,0.8)] z-20 ring-2 ring-white/50"
                      : "bg-slate-900 border border-slate-700 text-slate-300 hover:scale-110 z-10"
                  }`}
                  aria-label={`Select step ${idx + 1}`}
                >
                  <StepIcon className="w-4 h-4" />
                </button>
              );
            })}
          </div>

          {/* Active Step Details Spotlight (Mobile Card) */}
          <div className="relative p-6 rounded-3xl bg-slate-900/90 border border-purple-500/30 backdrop-blur-xl shadow-[0_0_30px_rgba(147,51,234,0.2)] mb-8 transition-all duration-500">
            <div className="flex items-center justify-between mb-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gradient-to-r from-purple-600/20 to-blue-600/20 border border-purple-500/40 text-purple-300 text-xs font-bold">
                <span>Step {currentStep.step}</span>
                <span>•</span>
                <span className="text-slate-300">{currentStep.tag}</span>
              </div>
              <span className="text-xs font-semibold text-slate-400">
                {currentStep.phase}
              </span>
            </div>

            <div className="flex items-start gap-4">
              <div className={`p-3.5 rounded-2xl bg-gradient-to-br ${currentStep.gradient} text-white shadow-lg shrink-0`}>
                <currentStep.icon className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white mb-2 font-inter">
                  {currentStep.title}
                </h3>
                <p className="text-slate-300 text-sm leading-relaxed">
                  {currentStep.description}
                </p>
              </div>
            </div>

            {/* Stepper Navigation Buttons */}
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-800">
              <button
                onClick={() => {
                  setActiveStep((prev) => (prev - 1 + steps.length) % steps.length);
                  setIsAutoPlaying(false);
                }}
                className="text-xs font-semibold text-slate-400 hover:text-white transition-colors"
              >
                ← Previous Step
              </button>

              <div className="flex gap-1.5">
                {steps.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setActiveStep(idx);
                      setIsAutoPlaying(false);
                    }}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      activeStep === idx ? "w-6 bg-gradient-to-r from-purple-500 to-blue-500" : "w-1.5 bg-slate-700"
                    }`}
                    aria-label={`Jump to step ${idx + 1}`}
                  />
                ))}
              </div>

              <button
                onClick={() => {
                  setActiveStep((prev) => (prev + 1) % steps.length);
                  setIsAutoPlaying(false);
                }}
                className="text-xs font-semibold text-purple-400 hover:text-purple-300 transition-colors flex items-center gap-1"
              >
                Next Step →
              </button>
            </div>
          </div>
        </div>

        {/* 
          =======================================================
          BOTTOM 6-STEP ACCELERATION CARDS GRID
          Ensures comprehensive readability and easy click navigation
          =======================================================
        */}
      
      </div>
    </section>
  );
}

/**
 * Helper component for each interactive step node + popover card 
 * positioned on top of the Desktop Infinity SVG path
 */
interface StepOverlayItemProps {
  stepData: StepItem;
  stepIndex: number;
  isActive: boolean;
  onClick: () => void;
  coords: string;
  cardPosition: string;
  align: 'top' | 'bottom' | 'left' | 'right';
}

function StepOverlayItem({
  stepData,
  stepIndex,
  isActive,
  onClick,
  coords,
  cardPosition,
  align
}: StepOverlayItemProps) {
  const IconComponent = stepData.icon;
  const isLeftLobe = stepIndex < 3; // Steps 1-3 purple, Steps 4-6 blue

  return (
    <div className={`absolute -translate-x-1/2 -translate-y-1/2 ${coords} z-30 group`}>
      {/* 
        ANCHOR NODE (Resting directly on top of the glowing infinity line)
      */}
      <button
        onClick={onClick}
        className="relative flex items-center justify-center focus:outline-none"
        aria-label={`Step ${stepData.step}: ${stepData.title}`}
      >
        {/* Pulsing radar ring */}
        <span
          className={`absolute rounded-full transition-all duration-500 ${
            isActive
              ? `w-16 h-16 animate-ping opacity-60 ${isLeftLobe ? 'bg-purple-600/30' : 'bg-blue-600/30'}`
              : 'w-0 h-0 opacity-0'
          }`}
        />

        {/* Ambient glow backing */}
        <div
          className={`absolute inset-0 rounded-full blur-md transition-all duration-300 ${
            isActive
              ? `scale-150 ${isLeftLobe ? 'bg-purple-600/60' : 'bg-blue-600/60'}`
              : 'scale-100 bg-transparent group-hover:bg-purple-600/30'
          }`}
        />

        {/* Main interactive circular node */}
        <div
          className={`relative w-14 h-14 rounded-2xl flex flex-col items-center justify-center transition-all duration-300 shadow-xl cursor-pointer ${
            isActive
              ? `bg-gradient-to-br ${stepData.gradient} text-white scale-110 shadow-[0_0_30px_rgba(147,51,234,0.6)] ring-4 ring-white/20`
              : "bg-[#090d16] text-slate-300 border-2 border-slate-700 hover:border-purple-400 hover:scale-105 hover:text-white"
          }`}
        >
          <IconComponent className="w-5 h-5 mb-0.5" />
          <span className="text-[10px] font-mono font-black tracking-tight leading-none">
            {stepData.step}
          </span>
        </div>
      </button>

      {/* 
        CARD DETAILS HOVER / ACTIVE POPUP
        Sitting on top of / around the infinity line
      */}
      <div
        className={`absolute ${cardPosition} w-64 p-4 rounded-2xl backdrop-blur-xl border transition-all duration-300 pointer-events-auto ${
          isActive
            ? "opacity-100 scale-100 z-40 bg-slate-900/95 border-purple-500/60 shadow-[0_10px_35px_rgba(0,0,0,0.6),0_0_20px_rgba(147,51,234,0.3)]"
            : "opacity-80 scale-95 bg-slate-950/80 border-slate-800 hover:opacity-100 hover:scale-100 hover:border-slate-700 hover:bg-slate-900/90"
        }`}
      >
        <div className="flex items-center justify-between mb-2">
          <span className={`text-[10px] font-bold font-mono tracking-wider px-2 py-0.5 rounded-full ${
            isLeftLobe 
              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30' 
              : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
          }`}>
            STEP {stepData.step}
          </span>
          <span className="text-[11px] font-semibold text-slate-400">
            {stepData.tag}
          </span>
        </div>

        <h4 className="text-sm font-bold text-white mb-1.5 font-inter">
          {stepData.title}
        </h4>

        <p className="text-xs text-slate-300 leading-relaxed">
          {stepData.description}
        </p>

        {/* Small subtle connector triangle / pointer toward the node */}
        <div
          className={`absolute w-2.5 h-2.5 bg-slate-900 border-slate-700 rotate-45 ${
            align === 'top' 
              ? 'bottom-[-5px] left-1/2 -translate-x-1/2 border-r border-b' 
              : align === 'bottom'
              ? 'top-[-5px] left-1/2 -translate-x-1/2 border-l border-t'
              : align === 'left'
              ? 'left-[-5px] top-1/2 -translate-y-1/2 border-l border-b'
              : 'right-[-5px] top-1/2 -translate-y-1/2 border-r border-t'
          }`}
        />
      </div>
    </div>
  );
}
