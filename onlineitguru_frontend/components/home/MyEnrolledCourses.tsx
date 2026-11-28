"use client";

import React from 'react';
import { Calendar, Clock, DollarSign, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { useHomeStore } from '@/store/homeStore';

export default function MyEnrolledCourses() {
  const { myEnrollments } = useHomeStore();

  if (myEnrollments.length === 0) return null;

  return (
    <section className="relative py-24 px-6 bg-[#030303] overflow-hidden border-b border-white/5">
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-indigo-600/10 rounded-full blur-[120px] -z-10" />

      <div className="container mx-auto max-w-7xl relative z-10">
        <div className="text-center mb-16">
          <span className="inline-block px-6 py-2 mb-6 text-sm font-semibold text-indigo-400 bg-indigo-500/10 border border-indigo-500/30 rounded-full shadow-lg">
            Your Progress
          </span>
          <h2 className="text-3xl md:text-5xl font-bold text-white mb-6 tracking-tight font-inter">
            My <span className="bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">Enrolled Courses</span>
          </h2>
          <p className="text-slate-400 max-w-2xl mx-auto text-lg leading-relaxed font-medium font-inter">
            Continue your learning journey and level up your skills with your active programs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {myEnrollments.map((enrollment, index) => {
            const courseTitle = enrollment.course?.title || (enrollment as any).courseTitle || (enrollment.payment as any)?.courseTitle || "Enrolled Course";
            const courseSubtitle = enrollment.course?.subtitle || (enrollment as any).courseSubtitle || "";
            const courseDuration = enrollment.course?.duration || (enrollment as any).courseDuration || "40+";
            const courseSlug = enrollment.course?.slug || (enrollment as any).courseSlug || (enrollment.payment as any)?.courseSlug || "";
            const courseHref = courseSlug ? `/${courseSlug.replace(".html", "")}` : "#";

            return (
              <div
                key={enrollment.id}
                className="bg-[#0f172a]/70 border border-white/10 hover:border-indigo-500/50 rounded-3xl p-6 shadow-lg relative flex flex-col justify-between group transition-all"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Badge className="bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/30 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded">
                      {enrollment.status}
                    </Badge>
                    <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(enrollment.enrolledAt).toLocaleDateString("en-IN", {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric'
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-white font-inter line-clamp-1 group-hover:text-indigo-400 transition-colors">
                      {courseTitle}
                    </h3>
                    <p className="text-sm text-slate-400 line-clamp-2 mt-1 font-medium leading-relaxed">
                      {courseSubtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 pt-2">
                    <div className="flex items-center gap-2 text-xs text-slate-300 font-medium">
                      <Clock className="w-4 h-4 text-indigo-400" />
                      <span>{courseDuration} hrs Duration</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-300 font-medium">
                      <DollarSign className="w-4 h-4 text-indigo-400" />
                      <span>₹{Number(enrollment.payment?.amount || 0).toLocaleString("en-IN")} Paid</span>
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-white/5 mt-6">
                  <Link href={courseHref} className="block">
                    <span className="w-full py-3 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold rounded-xl text-xs transition-all border border-white/10 hover:scale-[1.02] cursor-pointer text-center flex items-center justify-center gap-1 shadow-lg shadow-purple-500/20">
                      Go to Course <ChevronRight className="w-4 h-4" aria-hidden="true" />
                    </span>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
