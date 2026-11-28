import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Star, Clock, Laptop, Users, ChevronRight, Award, LucideIcon, BookOpen, Code2, Cloud, Brain, Database, Briefcase, Bot, Cpu, BarChart2, Shield, Megaphone, PieChart, FolderKanban, MonitorCloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';

interface HomeCourseCardProps {
  id: string;
  title: string;
  slug: string;
  category: string;
  rating: number;
  reviews: number;
  duration: string;
  assignments?: string | number;
  liveProjects?: string | number;
  students: number;
  image: string | null;
  delay?: number;
  isTrending?: boolean;
  isNew?: boolean;
  lightMode?: boolean;
  price?: string;
}

const categoryStyles: Record<string, { gradient: string; icon: LucideIcon }> = {
  'agentic ai': { gradient: 'from-purple-600 to-pink-600', icon: Bot },
  'generative ai': { gradient: 'from-pink-600 to-rose-600', icon: Brain },
  'ai & machine learning': { gradient: 'from-indigo-600 to-blue-600', icon: Cpu },
  'data science & business analytics': { gradient: 'from-emerald-500 to-teal-600', icon: BarChart2 },
  'cloud computing & devops': { gradient: 'from-blue-500 to-cyan-600', icon: Cloud },
  'cyber security': { gradient: 'from-violet-600 to-indigo-600', icon: Shield },
  'digital marketing': { gradient: 'from-orange-500 to-red-600', icon: Megaphone },
  'bi & visualization': { gradient: 'from-amber-500 to-orange-600', icon: PieChart },
  'software development': { gradient: 'from-cyan-600 to-blue-600', icon: Code2 },
  'others': { gradient: 'from-slate-600 to-slate-800', icon: FolderKanban },

  // Legacy backups
  'programming and frameworks': { gradient: 'from-orange-500 to-red-600', icon: Code2 },
  'cloud computing': { gradient: 'from-blue-500 to-cyan-600', icon: Cloud },
  'ai': { gradient: 'from-purple-600 to-pink-600', icon: Brain },
  'data science': { gradient: 'from-emerald-500 to-teal-600', icon: Database },
  'business': { gradient: 'from-indigo-600 to-violet-600', icon: Briefcase },
  'default': { gradient: 'from-purple-600 to-blue-600', icon: BookOpen }
};

const defaultHighlights = [
  "Comprehensive Curriculum",
  "Hands-on Projects",
  "Industry Expert Guidance",
  "Certification of Completion",
  "Placement Assistance"
];

export default function HomeCourseCard({
  id,
  title,
  slug,
  category,
  rating = 4.8,
  reviews = 1234,
  duration = '6 weeks',
  students = 2500,
  delay = 0,
  isTrending = false,
  isNew = false,
  lightMode = false,
  assignments = 0,
  liveProjects = 0,
  price = "0",
}: HomeCourseCardProps) {
  const router = useRouter();
  const style = categoryStyles[category?.toLowerCase()] || categoryStyles['default'];
  const Icon = style.icon;
  const gradient = style.gradient;

  const cardClasses = lightMode
    ? "h-full rounded-3xl bg-white border-0 flex flex-col p-6 shadow-md hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer"
    : "h-full rounded-3xl overflow-hidden bg-[#0a0a0f] border border-white/10 flex flex-col p-6 shadow-2xl hover:border-purple-500/30 hover:shadow-purple-500/10 hover:-translate-y-1 transition-all duration-300 cursor-pointer group";

  const handleCardClick = () => {
    router.push(`/${slug}`);
  };

  const getDurationLines = (dur?: string | number) => {
    if (!dur) return { line1: '60', line2: 'Hours' };
    const str = String(dur).trim().replace(/hrs?\b/i, 'Hours');
    const parts = str.split(/\s+/);
    if (parts.length >= 2) {
      return { line1: parts[0], line2: parts.slice(1).join(' ') };
    }
    const numMatch = str.match(/^(\d+\+?)(.*)$/);
    if (numMatch && numMatch[1]) {
      return { line1: numMatch[1], line2: numMatch[2].trim() || 'Hours' };
    }
    if (str.includes('-')) {
      const dashParts = str.split('-');
      return { line1: dashParts[0], line2: dashParts.slice(1).join('-') };
    }
    return { line1: str, line2: 'Hours' };
  };

  const durationParts = getDurationLines(duration);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4 }}
      className="min-h-[445px] h-full sm:h-[445px] w-full min-w-0 max-w-full"
    >
      <div
        onClick={handleCardClick}
        className={cardClasses}
      >
        <div className="flex items-center justify-between gap-2 mb-4 min-w-0 w-full overflow-hidden">
          <div className="flex gap-2 shrink-0">
            {price === "0" ? (
              <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0 ${lightMode ? 'bg-emerald-100 text-emerald-700' : 'bg-emerald-500/20 text-emerald-400'}`}>
                🆓 Free
              </span>
            ) : isTrending ? (
              <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0 ${lightMode ? 'bg-orange-100 text-orange-700' : 'bg-orange-500/20 text-orange-400'}`}>
                🔥 Trending
              </span>
            ) : isNew ? (
              <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0 ${lightMode ? 'bg-emerald-100 text-emerald-700' : 'bg-emerald-500/20 text-emerald-400'}`}>
                ✨ New
              </span>
            ) : (
              <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0 ${lightMode ? 'bg-purple-100 text-purple-700' : 'bg-purple-500/20 text-purple-400'}`}>
                💎 Premium
              </span>
            )}
          </div>
          <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider truncate min-w-0 shrink flex-1 text-right" title={category}>
            {category}
          </span>
        </div>

        <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center mb-4 shadow-lg shadow-black/20 group-hover:scale-105 transition-transform duration-300`}>
          <Icon className="w-7 h-7 text-white" />
        </div>

        <h3 className={`text-xl font-bold mb-3 line-clamp-2 leading-tight group-hover:text-purple-400 transition-colors ${lightMode ? 'text-slate-900' : 'text-white'}`}>
          {title}
        </h3>

        <div className="flex items-center gap-2 mb-7">
          <div className="flex items-center gap-0.5" role="img" aria-label={`Rating: ${rating} out of 5 stars`}>
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`w-3.5 h-3.5 ${i < Math.floor(rating) ? 'text-yellow-400 fill-yellow-400' : lightMode ? 'text-slate-200' : 'text-gray-700'}`}
                aria-hidden="true"
              />
            ))}
          </div>
          <span className={`text-sm font-bold ${lightMode ? 'text-slate-900' : 'text-white'}`}>{rating}</span>
          <span className={`text-xs ${lightMode ? 'text-slate-500' : 'text-gray-600'}`}>({(reviews ?? 0).toLocaleString()})</span>
          <Users className="w-3.5 h-3.5 text-blue-500 ml-1" />
          <span className={`text-xs ${lightMode ? 'text-slate-500' : 'text-gray-600'}`}>({(students ?? 0).toLocaleString()})</span>
        </div>

        <div className={`flex items-center justify-between gap-2 sm:gap-4 text-xs mt-auto pt-2 ${lightMode ? 'text-slate-500' : 'text-gray-400'}`}>
          <div className="flex items-center gap-1.5 shrink-0">
            <Clock className="w-3.5 h-3.5 text-purple-500 shrink-0" />
            <div className="flex flex-col leading-tight whitespace-nowrap">
              <span>{durationParts.line1}</span>
              <span>{durationParts.line2}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Laptop className="w-3.5 h-3.5 text-purple-500 shrink-0" />
            <div className="flex flex-col leading-tight whitespace-nowrap">
              <span>{assignments} Hands-</span>
              <span>on Labs</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <MonitorCloud className="w-3.5 h-3.5 text-purple-500 shrink-0" />
            <div className="flex flex-col leading-tight whitespace-nowrap">
              <span>{liveProjects} Hands-on</span>
              <span>Projects</span>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <Button
            onClick={(e) => {
              e.stopPropagation();
              const targetPath = slug.startsWith('/') ? slug : `/${slug}`;
              router.push(targetPath);
            }}
            className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white border-0 rounded-xl h-12 font-bold transition-all shadow-lg shadow-black/20 cursor-pointer"
          >
            {price === "0" ? "Enroll for Free" : "Enroll Now"}
            <ChevronRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
