"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";
import { useHomeStore } from "@/store/homeStore";
import { BookOpen, Calendar, Clock, DollarSign, Loader2, Award, User, Mail, Shield, CheckCircle, Linkedin, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";

export default function ProfilePage() {
    const router = useRouter();
    const { user, isLoading: authLoading } = useAuthStore();
    const fetchEnrollments = useHomeStore((s) => s.fetchEnrollments);
    const myEnrollments = useHomeStore((s) => s.myEnrollments);
    const loadingEnrollments = useHomeStore((s) => s.loading.payment);
    const updateProfile = useAuthStore((s) => s.updateProfile);
    const [linkedinInput, setLinkedinInput] = React.useState("");
    const [savingProfile, setSavingProfile] = React.useState(false);
    const [toastMessage, setToastMessage] = React.useState<{ type: "success" | "error"; text: string } | null>(null);
    const [mounted, setMounted] = React.useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (user) {
            setLinkedinInput(user.linkedinUrl || "");
        }
    }, [user]);

    const handleUpdateLinkedin = async () => {
        setSavingProfile(true);
        setToastMessage(null);
        const res = await updateProfile({ linkedinUrl: linkedinInput });
        setSavingProfile(false);
        if (res.success) {
            setToastMessage({ type: "success", text: "LinkedIn link updated successfully!" });
        } else {
            setToastMessage({ type: "error", text: res.message || "Failed to update profile link" });
        }
    };

    useEffect(() => {
        if (!mounted) return;
        if (!authLoading && !user) {
            router.push("/login?next=/profile");
        } else if (user) {
            fetchEnrollments();
        }
    }, [mounted, user, authLoading, router, fetchEnrollments]);

    if (!mounted || authLoading || (!user && !authLoading)) {
        return (
            <div className="min-h-screen pt-24 bg-[#020617] flex items-center justify-center">
                <div className="flex flex-col items-center gap-4 text-white">
                    <Loader2 className="w-12 h-12 text-indigo-500 animate-spin" />
                    <p className="text-slate-400 font-medium">Verifying authorization...</p>
                </div>
            </div>
        );
    }

    return (
        <main className="min-h-screen pt-40 pb-16 bg-[#020617] text-white relative overflow-hidden">
            {/* Ambient Background Orbs */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-[20%] left-[-10%] w-[600px] h-[600px] bg-purple-600/10 rounded-full blur-[120px]" />
                <div className="absolute bottom-[20%] right-[-10%] w-[600px] h-[600px] bg-blue-600/10 rounded-full blur-[120px]" />
            </div>

            <div className="max-w-7xl mx-auto px-6 lg:px-8 relative z-10">
                {/* Header Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

                    {/* User Profile Card */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5 }}
                        className="lg:col-span-1 bg-[#0f172a]/70 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-xl space-y-6"
                    >
                        <div className="flex flex-col items-center text-center space-y-4">
                            {/* Avatar */}
                            {user?.avatar ? (
                                <img
                                    src={user.avatar}
                                    alt={user.name}
                                    className="w-24 h-24 rounded-full object-cover border-2 border-indigo-500 shadow-lg"
                                />
                            ) : (
                                <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center text-white text-3xl font-black border-2 border-indigo-500/50 shadow-lg">
                                    {user?.name ? user.name.charAt(0).toUpperCase() : "U"}
                                </div>
                            )}

                            <div>
                                <h2 className="text-xl font-bold font-inter text-white leading-tight">
                                    {user?.name}
                                </h2>
                                <div className="flex flex-col items-center justify-center gap-2 mt-2">
                                    <div className="flex items-center gap-1.5">
                                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                                        <span className="text-xs text-slate-400 font-medium truncate max-w-[200px]">
                                            {user?.email}
                                        </span>
                                    </div>
                                    {user?.linkedinUrl && (
                                        <motion.a
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            href={user.linkedinUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center gap-1.5 px-3 py-1 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 hover:border-indigo-400 rounded-full text-xs font-semibold transition-all mt-0.5 cursor-pointer"
                                        >
                                            <Linkedin className="w-3 h-3 text-indigo-400" />
                                            <span>LinkedIn Profile</span>
                                            <ExternalLink className="w-2.5 h-2.5 text-indigo-400/70" />
                                        </motion.a>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Profile Edit Fields (LinkedIn url input) */}
                        <div className="border-t border-white/10 pt-6 space-y-4">
                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block">LinkedIn Profile Link</label>
                                <p className="text-[10px] text-slate-500">We recommend creating a LinkedIn account in case you have not created one yet.</p>
                                <div className="flex gap-2">
                                    <div className="relative flex-1">
                                        <Linkedin className="absolute left-3 top-3.5 h-4 w-4 text-slate-500" />
                                        <input
                                            type="text"
                                            className="w-full bg-slate-950 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                            placeholder="Your LinkedIn Profile URL"
                                            value={linkedinInput}
                                            onChange={(e) => setLinkedinInput(e.target.value)}
                                        />
                                    </div>
                                    <button
                                        onClick={handleUpdateLinkedin}
                                        disabled={savingProfile}
                                        className="px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-all disabled:opacity-50 flex items-center justify-center cursor-pointer"
                                    >
                                        {savingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save"}
                                    </button>
                                </div>
                                {user?.linkedinUrl && (
                                    <div className="flex justify-between items-center text-[10px] text-slate-400 px-1 pt-0.5">
                                        <span>Current linked profile:</span>
                                        <a
                                            href={user.linkedinUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-indigo-400 hover:text-indigo-300 font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                                        >
                                            View Profile <ExternalLink className="w-2.5 h-2.5" />
                                        </a>
                                    </div>
                                )}
                                {toastMessage && (
                                    <p className={`text-[10px] font-bold ${toastMessage.type === 'success' ? 'text-emerald-400' : 'text-rose-400'}`}>
                                        {toastMessage.text}
                                    </p>
                                )}
                            </div>
                        </div>
                        {/* Roles badges */}
                        <div className="flex flex-wrap gap-1.5 justify-center pt-2">
                            {user?.roles?.map((role) => (
                                <Badge key={role} className="bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 px-3 py-1 font-bold text-[10px] uppercase tracking-wider">
                                    {role}
                                </Badge>
                            ))}
                        </div>

                        <div className="border-t border-white/10 pt-6">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Account Summary</h3>
                            <div className="grid grid-cols-2 gap-3 sm:gap-4">
                                <div className="bg-white/5 border border-white/5 rounded-2xl p-3 sm:p-4 text-center min-w-0">
                                    <span className="text-2xl font-black text-white">{myEnrollments.length}</span>
                                    <span className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-tight sm:tracking-wider block mt-1 truncate">Enrollments</span>
                                </div>
                                <div className="bg-white/5 border border-white/5 rounded-2xl p-3 sm:p-4 text-center min-w-0">
                                    <span className="text-2xl font-black text-emerald-400">
                                        {myEnrollments.filter(e => e.status === "active").length}
                                    </span>
                                    <span className="text-[9px] sm:text-[10px] text-slate-400 font-bold uppercase tracking-tight sm:tracking-wider block mt-1 truncate">Active</span>
                                </div>
                            </div>
                        </div>
                    </motion.div>

                    {/* Enrolled Courses list */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <h2 className="text-xl sm:text-2xl font-bold font-inter text-white tracking-tight">
                                My Enrolled Courses
                            </h2>
                            <div className="flex items-center gap-3">
                                {loadingEnrollments && (
                                    <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" />
                                )}
                                <Link href="/courses">
                                    <button className="px-4 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold rounded-xl text-xs transition-all shadow-md cursor-pointer">
                                        Enroll other course
                                    </button>
                                </Link>
                            </div>
                        </div>

                        {loadingEnrollments && myEnrollments.length === 0 ? (
                            <div className="bg-[#0f172a]/40 border border-white/10 rounded-3xl p-12 text-center text-slate-400">
                                <Loader2 className="w-8 h-8 text-indigo-500 animate-spin mx-auto mb-4" />
                                <p className="font-semibold text-sm">Loading your enrollments...</p>
                            </div>
                        ) : myEnrollments.length === 0 ? (
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="bg-[#0f172a]/50 border border-white/10 rounded-3xl p-10 text-center space-y-4"
                            >
                                <BookOpen className="w-12 h-12 text-slate-500 mx-auto" />
                                <h3 className="text-lg font-bold text-white">No enrolled courses yet</h3>
                                <p className="text-slate-400 text-xs max-w-sm mx-auto">
                                    It looks like you haven&apos;t enrolled in any courses yet. Browse our library of expert-led tech courses to accelerate your career!
                                </p>
                                <div className="pt-2">
                                    <Link href="/courses">
                                        <button className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold rounded-xl text-xs transition-all shadow-md cursor-pointer">
                                            Browse Courses
                                        </button>
                                    </Link>
                                </div>
                            </motion.div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {myEnrollments.map((enrollment, index) => {
                                    const courseTitle = enrollment.course?.title || (enrollment as any).courseTitle || (enrollment.payment as any)?.courseTitle || "Enrolled Course";
                                    const courseSubtitle = enrollment.course?.subtitle || (enrollment as any).courseSubtitle || "";
                                    const courseDuration = enrollment.course?.duration || (enrollment as any).courseDuration || "40+";
                                    const courseSlug = enrollment.course?.slug || (enrollment as any).courseSlug || (enrollment.payment as any)?.courseSlug || "";
                                    const courseHref = courseSlug ? `/${courseSlug.replace(".html", "")}` : "#";

                                    return (
                                        <motion.div
                                            key={enrollment.id}
                                            initial={{ opacity: 0, y: 20 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ duration: 0.4, delay: index * 0.1 }}
                                            className="bg-[#0f172a]/70 border border-white/10 hover:border-indigo-500/50 rounded-3xl p-5 shadow-lg relative flex flex-col justify-between group transition-all"
                                        >
                                            <div className="space-y-4">
                                                {/* Top info and status badge */}
                                                <div className="flex items-center justify-between">
                                                    <Badge className="bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/30 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded">
                                                        {enrollment.status}
                                                    </Badge>
                                                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400 font-medium">
                                                        <Calendar className="w-3.5 h-3.5" />
                                                        {new Date(enrollment.enrolledAt).toLocaleDateString("en-IN", {
                                                            year: 'numeric',
                                                            month: 'short',
                                                            day: 'numeric'
                                                        })}
                                                    </div>
                                                </div>

                                                {/* Course Title & Subtitle */}
                                                <div>
                                                    <h3 className="text-base font-bold text-white font-inter line-clamp-1 group-hover:text-indigo-400 transition-colors">
                                                        {courseTitle}
                                                    </h3>
                                                    <p className="text-xs text-slate-400 line-clamp-2 mt-1 font-medium leading-relaxed">
                                                        {courseSubtitle}
                                                    </p>
                                                </div>

                                                {/* Stats */}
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

                                            {/* Button */}
                                            <div className="pt-5 border-t border-white/5 mt-5">
                                                <Link href={courseHref} className="block">
                                                    <button className="w-full py-2.5 bg-white/5 hover:bg-indigo-600 text-white font-bold rounded-xl text-xs transition-all border border-white/10 hover:border-indigo-500 cursor-pointer text-center">
                                                        Go to Course
                                                    </button>
                                                </Link>
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
}
