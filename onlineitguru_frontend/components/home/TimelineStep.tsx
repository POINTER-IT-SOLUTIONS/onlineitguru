import React from 'react';
import InfinityConnector from './InfinityConnector';

export interface TimelineStepProps {
  step: string;
  title: string;
  description: string;
  icon: React.ElementType;
  isLast?: boolean;
}

export default function TimelineStep({
  step,
  title,
  description,
  icon: Icon,
  isLast = false
}: TimelineStepProps) {
  return (
    <div className="flex gap-5 md:gap-8">
      <div className="flex flex-col items-center flex-shrink-0">
        <div
          className="w-12 h-12 md:w-14 md:h-14 rounded-2xl flex items-center justify-center text-white shadow-lg z-10 border border-cyan-500/20 shadow-[0_0_20px_rgba(15,31,69,0.5)] transition-transform hover:scale-105"
          style={{ background: 'linear-gradient(135deg, #0f1f45, #1a3270)' }}
        >
          <Icon size={22} className="text-cyan-300" />
        </div>
        {!isLast && (
          <div className="my-1">
            <InfinityConnector />
          </div>
        )}
      </div>

      <div className={isLast ? 'pt-1' : 'pt-1 pb-8'}>
        <div className="inline-flex px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-400 text-xs font-semibold mb-2 font-inter border border-cyan-500/20">
          Step {step}
        </div>
        <h3 className="text-lg md:text-xl font-bold text-white mb-1.5 font-inter tracking-tight">
          {title}
        </h3>
        <p className="text-slate-400 text-sm md:text-base leading-relaxed font-medium font-inter max-w-xl">
          {description}
        </p>
      </div>
    </div>
  );
}
