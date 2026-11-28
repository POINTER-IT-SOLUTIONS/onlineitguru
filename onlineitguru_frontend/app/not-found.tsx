import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import { 
  BookOpen, 
  Home, 
  Search, 
  ArrowRight, 
  Sparkles,
  Cloud,
  Cpu,
  BarChart2,
  Code2,
  PhoneCall
} from "lucide-react";

export const metadata: Metadata = {
  title: "Page Not Found | OnlineITGuru",
  description: "The page or course you are looking for is not found or has been moved.",
  robots: {
    index: false,
    follow: true,
  },
};

const POPULAR_CATEGORIES = [
  { name: "Cloud & DevOps", slug: "cloud-computing-devops", icon: Cloud },
  { name: "AI & Machine Learning", slug: "ai-machine-learning", icon: Cpu },
  { name: "Data Science", slug: "data-science-business-analytics", icon: BarChart2 },
  { name: "Software Development", slug: "software-development", icon: Code2 },
];

export default function NotFound() {
  return (
    <main className="min-h-[85vh] bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 text-white flex items-center justify-center px-4 py-20 relative overflow-hidden">
      {/* Background ambient glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-2xl w-full text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-sm font-semibold mb-6">
          <Sparkles className="w-4 h-4 text-purple-400" />
          <span>Error 404 • Page or Course Not Found</span>
        </div>

        {/* Big visual number */}
        <h1 className="text-7xl sm:text-9xl font-black tracking-tight bg-gradient-to-r from-purple-400 via-indigo-300 to-blue-400 bg-clip-text text-transparent mb-4">
          404
        </h1>

        <h2 className="text-2xl sm:text-3xl font-bold text-white mb-3">
          Looking for a course that isn&apos;t here?
        </h2>

        <p className="text-slate-400 text-base sm:text-lg mb-8 max-w-lg mx-auto">
          The course or link you followed may have been updated, renamed, or is currently unavailable. Don&apos;t worry — we have 100+ industry-leading programs ready for you!
        </p>

        {/* Search bar directing to /courses?search= */}
        <form action="/courses" method="GET" className="max-w-md mx-auto mb-8 relative">
          <div className="relative flex items-center">
            {/* <Search className="w-5 h-5 text-slate-400 absolute left-4 pointer-events-none" />
            <input
              type="text"
              name="search"
              placeholder="Search courses (e.g. Workday, AWS, Python)..."
              className="w-full pl-11 pr-28 py-3.5 rounded-xl bg-slate-800/90 border border-slate-700/80 text-white placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all shadow-lg"
            />
            <button
              type="submit"
              className="absolute right-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-lg transition-all shadow-md"
            >
              Search
            </button> */}
          </div>
        </form>

        {/* Primary CTA Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 mb-12">
          <Link
            href="/courses"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 text-white font-semibold text-sm shadow-xl shadow-purple-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <BookOpen className="w-4 h-4" />
            <span>Explore All Courses</span>
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-white font-medium text-sm transition-all"
          >
            <Home className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>

          <Link
            href="/contact"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-white font-medium text-sm transition-all"
          >
            <PhoneCall className="w-4 h-4" />
            <span>Contact Support</span>
          </Link>
        </div>

        {/* Popular Categories */}
        <div className="pt-8 border-t border-slate-800/80">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4">
            Popular Categories to Explore
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {POPULAR_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.slug}
                  href={`/courses/${cat.slug}`}
                  className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-slate-850/60 hover:bg-slate-800/90 border border-slate-800 hover:border-purple-500/30 text-slate-300 hover:text-white text-xs font-medium transition-all group"
                >
                  <Icon className="w-3.5 h-3.5 text-purple-400 group-hover:text-purple-300 transition-colors" />
                  <span className="truncate">{cat.name}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </main>
  );
}
