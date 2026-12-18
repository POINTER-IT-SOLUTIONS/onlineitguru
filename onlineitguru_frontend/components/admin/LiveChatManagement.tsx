"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
    MessageSquare,
    Search,
    Send,
    Bot,
    XCircle,
    Phone,
    Mail,
    Compass,
    Clock,
    RefreshCw,
    Headphones,
    ClipboardList,
    BookOpen,
    Calendar,
    Award,
    IndianRupee,
    Layers,
    ExternalLink,
    X,
} from "lucide-react";
import {
    fetchAdminChats,
    fetchAdminChatMessages,
    sendAdminChatMessage,
    closeAdminChat,
    requestAdminChatDetails,
    lookupAdminChatCourses,
} from "@/lib/admin-api";
import {
    LiveChatSession,
    LiveChatMessage,
    LiveChatSummary,
    LiveChatCourseLookupItem,
} from "@/lib/admin-types";
import { useAuthStore } from "@/store/auth-store";
import { Button } from "@/components/ui/button";

function formatRelativeTime(dateString?: string | null) {
    if (!dateString) return "";
    const diffMs = Date.now() - new Date(dateString).getTime();
    const diffSec = Math.max(0, Math.floor(diffMs / 1000));
    if (diffSec < 60) return "Just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    return new Date(dateString).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function StatusBadge({ status, assignedAdminName }: { status: LiveChatSession["status"]; assignedAdminName?: string | null }) {
    if (status === "human_active") {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                {assignedAdminName ? `Live: ${assignedAdminName}` : "Live Agent"}
            </span>
        );
    }
    if (status === "closed") {
        return (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">
                Closed
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
            <Bot className="w-3 h-3" />
            AI Active
        </span>
    );
}

export default function LiveChatManagement() {
    const { user } = useAuthStore();
    const [statusFilter, setStatusFilter] = useState<string>("open");
    const [searchQuery, setSearchQuery] = useState("");
    const [dayFilter, setDayFilter] = useState<string>(""); // empty = all dates
    const [sessions, setSessions] = useState<LiveChatSession[]>([]);
    const [summary, setSummary] = useState<LiveChatSummary | null>(null);
    const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
    const [activeSession, setActiveSession] = useState<LiveChatSession | null>(null);
    const [messages, setMessages] = useState<LiveChatMessage[]>([]);
    const [replyText, setReplyText] = useState("");
    const [isLoadingList, setIsLoadingList] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const [isActionLoading, setIsActionLoading] = useState(false);
    const [errorBanner, setErrorBanner] = useState<string | null>(null);

    // Course & Batch Quick Reference Panel state
    const [showCourseRef, setShowCourseRef] = useState(false);
    const [courseQuery, setCourseQuery] = useState("");
    const [courseResults, setCourseResults] = useState<LiveChatCourseLookupItem[]>([]);
    const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
    const [isLoadingCourses, setIsLoadingCourses] = useState(false);
    const lastMsgIdRef = useRef<number>(0);
    const messagesEndRef = useRef<HTMLDivElement | null>(null);

    const loadSessions = useCallback(
        async (silent = false) => {
            if (!silent) setIsLoadingList(true);
            try {
                const res = await fetchAdminChats(
                    statusFilter,
                    searchQuery.trim() || undefined,
                    statusFilter === "closed" ? 100 : 40,
                    0,
                    dayFilter || "all"
                );
                if (res.success && res.data) {
                    setSessions(res.data.sessions || []);
                    setSummary(res.data.summary || null);
                }
            } catch {
                // Silent poll failure
            } finally {
                if (!silent) setIsLoadingList(false);
            }
        },
        [statusFilter, searchQuery, dayFilter]
    );

    const loadMessages = useCallback(async (sessionId: string, reset = false) => {
        try {
            const after = reset ? 0 : lastMsgIdRef.current;
            const res = await fetchAdminChatMessages(sessionId, after);
            if (res.success && res.data) {
                setActiveSession(res.data.session);
                const incoming = res.data.messages || [];
                if (reset) {
                    setMessages(incoming);
                    lastMsgIdRef.current = incoming.length ? incoming[incoming.length - 1].id : 0;
                } else if (incoming.length > 0) {
                    setMessages((prev) => {
                        const existingIds = new Set(prev.map((m) => m.id));
                        const merged = [...prev];
                        for (const msg of incoming) {
                            if (!existingIds.has(msg.id)) {
                                merged.push(msg);
                            }
                        }
                        return merged;
                    });
                    lastMsgIdRef.current = incoming[incoming.length - 1].id;
                }
                // Clear unread count in sidebar list locally
                setSessions((prev) =>
                    prev.map((s) =>
                        s.id === sessionId ? { ...res.data!.session, unreadForAdmin: 0 } : s
                    )
                );
            }
        } catch {
            // Ignore transient poll errors
        }
    }, []);

    // Poll session list every 4 seconds
    useEffect(() => {
        loadSessions(false);
        const interval = setInterval(() => loadSessions(true), 4000);
        return () => clearInterval(interval);
    }, [loadSessions]);

    // Load & poll messages for selected session every 2.5 seconds
    useEffect(() => {
        if (!selectedSessionId) {
            setActiveSession(null);
            setMessages([]);
            lastMsgIdRef.current = 0;
            return;
        }
        setErrorBanner(null);
        lastMsgIdRef.current = 0;
        loadMessages(selectedSessionId, true);
        const interval = setInterval(() => loadMessages(selectedSessionId, false), 2500);
        return () => clearInterval(interval);
    }, [selectedSessionId, loadMessages]);

    useEffect(() => {
        requestAnimationFrame(() => {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
        });
    }, [messages]);

    const handleClose = async () => {
        if (!selectedSessionId) return;
        setIsActionLoading(true);
        setErrorBanner(null);
        try {
            const res = await closeAdminChat(selectedSessionId);
            if (res.success && res.data) {
                setActiveSession(res.data.session);
                await loadMessages(selectedSessionId, false);
                loadSessions(true);
            }
        } catch (err: any) {
            setErrorBanner(err?.response?.data?.message || "Failed to close chat.");
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleRequestDetails = async () => {
        if (!selectedSessionId) return;
        setIsActionLoading(true);
        setErrorBanner(null);
        try {
            const res = await requestAdminChatDetails(selectedSessionId);
            if (res.success && res.data) {
                setActiveSession(res.data.session);
                await loadMessages(selectedSessionId, false);
                loadSessions(true);
            }
        } catch (err: any) {
            setErrorBanner(err?.response?.data?.message || "Failed to send details form.");
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleSendQuickText = async (text: string) => {
        const trimmed = text.trim();
        if (!trimmed || !selectedSessionId || isSending) return;
        setIsSending(true);
        setErrorBanner(null);
        try {
            const res = await sendAdminChatMessage(selectedSessionId, trimmed);
            if (res.success && res.data) {
                setActiveSession(res.data.session);
                await loadMessages(selectedSessionId, false);
                loadSessions(true);
            }
        } catch (err: any) {
            setErrorBanner(err?.response?.data?.message || "Failed to send message.");
        } finally {
            setIsSending(false);
        }
    };

    // Keep Course Info search aligned with the active session course
    useEffect(() => {
        if (activeSession?.courseTitle) {
            setCourseQuery(activeSession.courseTitle);
        }
    }, [activeSession?.id, activeSession?.courseTitle]);

    // Fetch courses when Course Info panel is open or query changes
    useEffect(() => {
        if (!showCourseRef) return;
        let cancelled = false;
        const timer = setTimeout(async () => {
            setIsLoadingCourses(true);
            try {
                const res = await lookupAdminChatCourses({
                    q: courseQuery.trim() || undefined,
                    slug: !courseQuery.trim() ? activeSession?.courseSlug || undefined : undefined,
                });
                if (!cancelled && res.success && Array.isArray(res.data)) {
                    const items = res.data;
                    setCourseResults(items);
                    setSelectedCourseId((prev) =>
                        prev && items.some((c) => c.id === prev)
                            ? prev
                            : items[0]?.id || null
                    );
                }
            } catch {
                // ignore
            } finally {
                if (!cancelled) setIsLoadingCourses(false);
            }
        }, 250);
        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [showCourseRef, courseQuery, activeSession?.courseSlug]);

    const selectedCourse =
        courseResults.find((c) => c.id === selectedCourseId) || courseResults[0] || null;

    const buildCourseSnippets = (course: LiveChatCourseLookupItem) => {
        const formatBatchDate = (d?: string | null) => {
            if (!d) return "";
            const dt = new Date(d);
            if (Number.isNaN(dt.getTime())) return d;
            return dt.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
        };

        const overviewLines = [
            `Here are the details for **${course.title}**:`,
            course.duration ? `• Duration: ${course.duration}` : null,
            `• Training Mode: ${course.trainingFormat || "Live Instructor-Led & Self-Paced"}`,
            course.liveProjects ? `• Live Projects: ${course.liveProjects}` : null,
            `• Certification: Yes, Industry-Recognized Course Completion Certificate included`,
            course.totalLearners ? `• Learners Trained: ${course.totalLearners}+` : null,
        ].filter(Boolean);

        const batchLines =
            course.upcomingBatches.length > 0
                ? [
                      `Upcoming batches for **${course.title}**:`,
                      ...course.upcomingBatches.slice(0, 4).map((b) => {
                          const dateStr = formatBatchDate(b.startDate);
                          const timeStr = b.timing ? ` | ${b.timing} ${b.timezone || "IST"}` : "";
                          return `• ${b.name}${dateStr ? ` — Starts ${dateStr}` : ""}${timeStr}`;
                      }),
                      `Would you like to reserve a seat or join a free live demo?`,
                  ]
                : [
                      `We have flexible weekday & weekend live batches starting every week for **${course.title}** (IST / EST / GMT timings available).`,
                      `Let me know your preferred timing and I can book a free live demo for you!`,
                  ];

        const priceParts: string[] = [];
        if (course.livePrice) {
            priceParts.push(
                course.livePriceOffer
                    ? `Live Instructor-Led: ₹${Number(course.livePrice).toLocaleString("en-IN")} — Offer Price: **₹${Number(course.livePriceOffer).toLocaleString("en-IN")}**${course.liveDiscountPct ? ` (${course.liveDiscountPct}% off)` : ""}`
                    : `Live Instructor-Led: **₹${Number(course.livePrice).toLocaleString("en-IN")}**`
            );
        }
        if (course.price) {
            priceParts.push(
                course.priceOffer
                    ? `Self-Paced: ₹${Number(course.price).toLocaleString("en-IN")} — Offer Price: **₹${Number(course.priceOffer).toLocaleString("en-IN")}**${course.priceDiscountPct ? ` (${course.priceDiscountPct}% off)` : ""}`
                    : `Self-Paced: **₹${Number(course.price).toLocaleString("en-IN")}**`
            );
        }
        const feeText =
            priceParts.length > 0
                ? `Training fees for **${course.title}**:\n• ${priceParts.join("\n• ")}`
                : `We offer Live Instructor-Led & Self-Paced plans for **${course.title}**. Share your email/phone and I'll send the current fee details right away!`;

        const certText = `Yes! **${course.title}** includes an Industry-Recognized Course Completion Certificate, plus 100% job assistance (resume building, mock interviews & placement support).`;

        const syllabusText =
            course.modules.length > 0
                ? `Key modules covered in **${course.title}**:\n${course.modules.map((m) => `• ${m}`).join("\n")}\nWould you like the complete syllabus PDF?`
                : `**${course.title}** covers core concepts to real-time hands-on projects. Would you like me to share the complete syllabus PDF?`;

        const linkText = `You can explore the complete curriculum & details for **${course.title}** here: https://onlineitguru.com/${course.slug}`;

        return {
            overview: overviewLines.join("\n"),
            batches: batchLines.join("\n"),
            fee: feeText,
            certification: certText,
            syllabus: syllabusText,
            link: linkText,
        };
    };

    const handleSendReply = async (e: React.FormEvent) => {
        e.preventDefault();
        const trimmed = replyText.trim();
        if (!trimmed || !selectedSessionId || isSending) return;
        setIsSending(true);
        setErrorBanner(null);
        try {
            const res = await sendAdminChatMessage(selectedSessionId, trimmed);
            if (res.success && res.data) {
                setReplyText("");
                setActiveSession(res.data.session);
                await loadMessages(selectedSessionId, false);
                loadSessions(true);
            }
        } catch (err: any) {
            setErrorBanner(err?.response?.data?.message || "Failed to send message.");
        } finally {
            setIsSending(false);
        }
    };

    const isTakenByOther =
        activeSession?.status === "human_active" &&
        activeSession.assignedAdminId &&
        user?.id &&
        activeSession.assignedAdminId !== user.id;

    return (
        <div className="h-full min-h-0 flex-1 flex flex-col gap-2">
            {/* Top Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div>
                    <h1 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                        <Headphones className="h-5 w-5 text-indigo-600" />
                        Live Chat Inbox
                    </h1>
                </div>

                <div className="flex items-center gap-3">
                    {summary && (
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                            {/^\d{4}-\d{2}-\d{2}$/.test(dayFilter) && (
                                <span className="px-3 py-1.5 rounded-xl bg-violet-50 text-violet-700 border border-violet-100">
                                    Chats ({dayFilter}): {summary.dayTotalSessions ?? 0}
                                </span>
                            )}
                            <span className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100">
                                Open: {summary.openCount}
                            </span>
                            <span className="px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
                                Live with Staff: {summary.humanActiveCount}
                            </span>
                            <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 border border-slate-200">
                                Closed{dayFilter ? ` (${dayFilter})` : ""}: {summary.closedCount ?? 0}
                            </span>
                            <span className="px-3 py-1.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-100">
                                Unread: {summary.totalUnread}
                            </span>
                        </div>
                    )}
                    <div className="flex items-center gap-1.5">
                        <input
                            type="date"
                            value={/^\d{4}-\d{2}-\d{2}$/.test(dayFilter) ? dayFilter : ""}
                            onChange={(e) => setDayFilter(e.target.value || "")}
                            className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-700"
                            aria-label="Filter closed chats by date"
                        />
                        {dayFilter && (
                            <button
                                type="button"
                                onClick={() => setDayFilter("")}
                                className="h-8 px-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50"
                            >
                                Clear
                            </button>
                        )}
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => loadSessions(false)}
                        className="gap-1.5"
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Refresh
                    </Button>
                </div>
            </div>

            {/* Main Split View */}
            <div className="relative flex-1 min-h-0 flex flex-col md:flex-row gap-2">
                {/* Left Column: Session List */}
                <div className="w-full md:w-[220px] 2xl:w-[250px] h-[34vh] md:h-full bg-white rounded-2xl border border-slate-200 flex flex-col min-h-0 overflow-hidden shadow-xs shrink-0">
                    <div className="p-3 border-b border-slate-100 space-y-2.5 shrink-0">
                        <div className="relative">
                            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search visitor, course, message..."
                                className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                            {[
                                { id: "open", label: "Open", count: summary?.openCount },
                                { id: "ai_active", label: "AI Active", count: summary?.aiActiveCount },
                                { id: "human_active", label: "With Staff", count: summary?.humanActiveCount },
                                { id: "closed", label: "Closed", count: summary?.closedCount },
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setStatusFilter(tab.id)}
                                    className={`text-[11px] font-semibold py-1.5 px-2 rounded-lg transition-colors cursor-pointer ${
                                        statusFilter === tab.id
                                            ? "bg-indigo-600 text-white"
                                            : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                    }`}
                                >
                                    {tab.label}
                                    {typeof tab.count === "number" ? ` (${tab.count})` : ""}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100">
                        {isLoadingList && sessions.length === 0 ? (
                            <div className="p-8 text-center text-sm text-slate-400">
                                Loading live chats...
                            </div>
                        ) : sessions.length === 0 ? (
                            <div className="p-8 text-center space-y-2">
                                <MessageSquare className="h-8 w-8 text-slate-300 mx-auto" />
                                <p className="text-sm font-medium text-slate-500">
                                    No chat sessions in this view
                                </p>
                                <p className="text-xs text-slate-400">
                                    New visitor chats will appear here automatically.
                                </p>
                            </div>
                        ) : (
                            sessions.map((session) => {
                                const isSelected = session.id === selectedSessionId;
                                return (
                                    <button
                                        key={session.id}
                                        type="button"
                                        onClick={() => setSelectedSessionId(session.id)}
                                        className={`w-full text-left p-3.5 transition-colors cursor-pointer space-y-1.5 ${
                                            isSelected
                                                ? "bg-indigo-50/80 border-l-4 border-l-indigo-600"
                                                : "hover:bg-slate-50"
                                        }`}
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-bold text-sm text-slate-900 truncate">
                                                {session.visitorName || "Website Visitor"}
                                            </span>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                {session.unreadForAdmin > 0 && (
                                                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-red-500 text-white">
                                                        {session.unreadForAdmin}
                                                    </span>
                                                )}
                                                <span className="text-[11px] text-slate-400 flex items-center gap-0.5">
                                                    <Clock className="h-3 w-3" />
                                                    {formatRelativeTime(session.lastMessageAt)}
                                                </span>
                                            </div>
                                        </div>

                                        <div className="flex items-center justify-between gap-2">
                                            <StatusBadge
                                                status={session.status}
                                                assignedAdminName={session.assignedAdminName}
                                            />
                                            {session.courseTitle && (
                                                <span className="text-[11px] text-indigo-600 font-medium truncate max-w-[110px]">
                                                    {session.courseTitle}
                                                </span>
                                            )}
                                        </div>

                                        {session.lastMessagePreview && (
                                            <p className="text-xs text-slate-500 line-clamp-2">
                                                {session.lastMessagePreview}
                                            </p>
                                        )}
                                    </button>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Right Column: Active Conversation */}
                <div className="flex-1 min-w-0 min-h-[280px] md:min-h-0 bg-white rounded-2xl border border-slate-200 flex flex-col overflow-hidden shadow-xs">
                    {!activeSession ? (
                        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
                            <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-500">
                                <MessageSquare className="h-7 w-7" />
                            </div>
                            <h3 className="text-lg font-bold text-slate-800">
                                Select a Live Chat Session
                            </h3>
                            <p className="text-sm text-slate-500 max-w-sm">
                                Click any visitor conversation on the left to inspect their AI chat
                                history, see which course they are exploring, and click{" "}
                                enable <strong>Available · Human</strong> in the top navbar to receive chats.
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Conversation Header */}
                            <div className="px-3 py-2.5 border-b border-slate-200 bg-slate-50/70 shrink-0 space-y-2">
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <h2 className="font-bold text-sm sm:text-base text-slate-900 truncate">
                                            {activeSession.visitorName || "Website Visitor"}
                                        </h2>
                                        <StatusBadge
                                            status={activeSession.status}
                                            assignedAdminName={activeSession.assignedAdminName}
                                        />
                                    </div>
                                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                                        {activeSession.courseTitle && (
                                            <span className="inline-flex items-center gap-1 text-indigo-700 font-medium min-w-0 max-w-full">
                                                <Compass className="h-3.5 w-3.5 shrink-0" />
                                                <span className="truncate">{activeSession.courseTitle}</span>
                                            </span>
                                        )}
                                        {activeSession.pagePath && (
                                            <span className="font-mono text-[11px] bg-slate-100 px-2 py-0.5 rounded truncate max-w-full">
                                                {activeSession.pagePath}
                                            </span>
                                        )}
                                        {activeSession.visitorPhone && (
                                            <span className="inline-flex items-center gap-1">
                                                <Phone className="h-3 w-3" />
                                                {activeSession.visitorPhone}
                                            </span>
                                        )}
                                        {activeSession.visitorEmail && (
                                            <span className="inline-flex items-center gap-1 min-w-0 max-w-full">
                                                <Mail className="h-3 w-3 shrink-0" />
                                                <span className="truncate">{activeSession.visitorEmail}</span>
                                            </span>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-1.5 flex-wrap">
                                    <Button
                                        size="sm"
                                        variant={showCourseRef ? "default" : "outline"}
                                        onClick={() => setShowCourseRef((prev) => !prev)}
                                        className={
                                            showCourseRef
                                                ? "bg-indigo-600 hover:bg-indigo-700 text-white gap-1.5 h-8"
                                                : "gap-1.5 h-8 text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                                        }
                                    >
                                        <BookOpen className="h-3.5 w-3.5" />
                                        Course Info
                                    </Button>

                                    {activeSession.status !== "closed" && !isTakenByOther && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={handleRequestDetails}
                                            disabled={isActionLoading}
                                            className="gap-1.5 h-8 text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                                        >
                                            <ClipboardList className="h-3.5 w-3.5" />
                                            Send Details Form
                                        </Button>
                                    )}

                                    {activeSession.status !== "closed" && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={handleClose}
                                            disabled={isActionLoading}
                                            className="text-red-600 border-red-200 hover:bg-red-50 gap-1.5 h-8"
                                        >
                                            <XCircle className="h-4 w-4" />
                                            Close
                                        </Button>
                                    )}
                                </div>
                            </div>

                            {errorBanner && (
                                <div className="px-4 py-2 bg-red-50 border-b border-red-200 text-xs font-medium text-red-700 shrink-0">
                                    {errorBanner}
                                </div>
                            )}

                            {/* Message Thread */}
                            <div className="flex-1 flex min-h-0 overflow-hidden">
                                <div className="flex-1 flex flex-col min-h-0 bg-slate-50/40">
                                <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
                                {messages.length === 0 ? (
                                    <div className="text-center py-10 text-sm text-slate-400">
                                        Visitor opened the live chat widget and hasn&apos;t sent a
                                        message yet. You can take over now to greet them directly!
                                    </div>
                                ) : (
                                    messages.map((msg) => {
                                        if (msg.senderType === "system") {
                                            return (
                                                <div key={msg.id} className="flex justify-center">
                                                    <span className="text-[11px] font-medium text-slate-500 bg-slate-200/70 px-3 py-1 rounded-full">
                                                        {msg.content}
                                                    </span>
                                                </div>
                                            );
                                        }

                                        const isVisitor = msg.senderType === "visitor";
                                        const isAgent = msg.senderType === "agent";

                                        return (
                                            <div
                                                key={msg.id}
                                                className={`flex flex-col ${
                                                    isVisitor ? "items-start" : "items-end"
                                                }`}
                                            >
                                                <span className="text-[10px] font-semibold text-slate-400 mb-1 px-1">
                                                    {isVisitor
                                                        ? msg.senderName || "Visitor"
                                                        : isAgent
                                                          ? `${msg.senderName || "Staff"} (Live)`
                                                          : "AI Learning Consultant"}{" "}
                                                    •{" "}
                                                    {new Date(msg.createdAt).toLocaleTimeString([], {
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                    })}
                                                </span>
                                                <div
                                                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap break-words shadow-2xs ${
                                                        isVisitor
                                                            ? "bg-white border border-slate-200 text-slate-800 rounded-bl-sm"
                                                            : isAgent
                                                              ? "bg-emerald-600 text-white rounded-br-sm"
                                                              : "bg-indigo-600 text-white rounded-br-sm"
                                                    }`}
                                                >
                                                    {msg.content}
                                                </div>
                                            </div>
                                        );
                                    })
                                )}
                                <div ref={messagesEndRef} />
                                </div>
                                </div>
                            </div>

                            {/* Reply Composer */}
                            <div className="p-3 border-t border-slate-200 bg-white shrink-0">
                                {activeSession.status === "closed" ? (
                                    <div className="text-center text-xs text-slate-500 py-1">
                                        This chat session is closed.
                                    </div>
                                ) : isTakenByOther ? (
                                    <div className="text-center text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl py-2 px-3">
                                        Currently being handled by{" "}
                                        <strong>{activeSession.assignedAdminName}</strong>.
                                    </div>
                                ) : (
                                    <form onSubmit={handleSendReply} className="flex items-center gap-2">
                                        <input
                                            type="text"
                                            value={replyText}
                                            onChange={(e) => setReplyText(e.target.value)}
                                            placeholder={
                                                activeSession.status === "human_active"
                                                    ? "Type your live reply to the visitor..."
                                                    : "Type a reply to automatically take over from AI..."
                                            }
                                            disabled={isSending}
                                            className="flex-1 min-w-0 text-sm px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
                                        />
                                        <Button
                                            type="submit"
                                            disabled={!replyText.trim() || isSending}
                                            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 h-10 px-4 rounded-xl"
                                        >
                                            <Send className="h-4 w-4" />
                                                Send
                                        </Button>
                                    </form>
                                )}
                            </div>
                        </>
                    )}
                </div>

                {showCourseRef && activeSession && (
                    <div className="absolute top-0 right-0 bottom-[72px] z-20 w-[min(100%,340px)] 2xl:static 2xl:bottom-auto 2xl:z-auto 2xl:h-full 2xl:w-[300px] 2xl:shrink-0 bg-white rounded-2xl border border-slate-200 flex flex-col min-h-0 overflow-hidden shadow-xl 2xl:shadow-xs">
                        <div className="p-3 border-b border-slate-200 flex items-center justify-between gap-2 bg-indigo-50/50 shrink-0">
                            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900 min-w-0">
                                <BookOpen className="h-4 w-4 text-indigo-600 shrink-0" />
                                <span className="truncate">Course &amp; Batch Reference</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowCourseRef(false)}
                                className="p-1 rounded hover:bg-indigo-100 text-slate-500 cursor-pointer shrink-0"
                                aria-label="Close course reference"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        </div>

                        <div className="p-2.5 border-b border-slate-100 shrink-0">
                            <div className="relative">
                                <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    value={courseQuery}
                                    onChange={(e) => setCourseQuery(e.target.value)}
                                    placeholder="Search course (e.g. Generative AI, AWS)..."
                                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
                                />
                            </div>
                            {courseResults.length > 1 && (
                                <div className="flex flex-wrap gap-1 mt-2">
                                    {courseResults.slice(0, 5).map((c) => (
                                        <button
                                            key={c.id}
                                            type="button"
                                            onClick={() => setSelectedCourseId(c.id)}
                                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border transition-colors cursor-pointer ${
                                                selectedCourse?.id === c.id
                                                    ? "bg-indigo-600 text-white border-indigo-600"
                                                    : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-indigo-50"
                                            }`}
                                        >
                                            {c.title.length > 26
                                                ? `${c.title.slice(0, 26)}…`
                                                : c.title}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2.5">
                            {isLoadingCourses ? (
                                <div className="text-center py-6 text-xs text-slate-400">
                                    Loading course details...
                                </div>
                            ) : !selectedCourse ? (
                                <div className="text-center py-6 text-xs text-slate-400">
                                    No matching course found. Try another keyword.
                                </div>
                            ) : (
                                (() => {
                                    const snippets = buildCourseSnippets(selectedCourse);
                                    const canSend =
                                        activeSession.status !== "closed" &&
                                        !isTakenByOther;
                                    const formatBatchDate = (d?: string | null) => {
                                        if (!d) return "Date TBA";
                                        const dt = new Date(d);
                                        if (Number.isNaN(dt.getTime())) return d;
                                        return dt.toLocaleDateString("en-IN", {
                                            day: "numeric",
                                            month: "short",
                                            year: "numeric",
                                        });
                                    };
                                    const cards = [
                                        {
                                            key: "overview",
                                            label: "Course Overview",
                                            icon: Layers,
                                            summary: `${selectedCourse.duration || "Flexible duration"} • ${selectedCourse.trainingFormat || "Live & Self-Paced"}`,
                                            text: snippets.overview,
                                        },
                                        {
                                            key: "batches",
                                            label: `Upcoming Batches (${selectedCourse.upcomingBatches.length})`,
                                            icon: Calendar,
                                            summary:
                                                selectedCourse.upcomingBatches.length > 0
                                                    ? selectedCourse.upcomingBatches
                                                          .slice(0, 3)
                                                          .map(
                                                              (b) =>
                                                                  `${formatBatchDate(b.startDate)} · ${b.name}`
                                                          )
                                                          .join(" • ")
                                                    : "No upcoming batch dates",
                                            text: snippets.batches,
                                        },
                                        {
                                            key: "fee",
                                            label: "Fees & Free Demo",
                                            icon: IndianRupee,
                                            summary: selectedCourse.livePrice
                                                ? `Live: ₹${Number(selectedCourse.livePrice).toLocaleString("en-IN")}${selectedCourse.price ? ` | Self: ₹${Number(selectedCourse.price).toLocaleString("en-IN")}` : ""}`
                                                : selectedCourse.price
                                                  ? `₹${Number(selectedCourse.price).toLocaleString("en-IN")}`
                                                  : "Flexible pricing & EMI",
                                            text: snippets.fee,
                                        },
                                        {
                                            key: "certification",
                                            label: "Certification & Job Support",
                                            icon: Award,
                                            summary: "Certified + 100% job assistance",
                                            text: snippets.certification,
                                        },
                                        {
                                            key: "syllabus",
                                            label: "Key Curriculum / Modules",
                                            icon: BookOpen,
                                            summary:
                                                selectedCourse.modules.length > 0
                                                    ? `${selectedCourse.modules.length} modules ready`
                                                    : "Core to hands-on projects",
                                            text: snippets.syllabus,
                                        },
                                        {
                                            key: "link",
                                            label: "Course Page Link",
                                            icon: ExternalLink,
                                            summary: `/${selectedCourse.slug}`,
                                            text: snippets.link,
                                        },
                                    ];

                                    return (
                                        <>
                                            <div className="pb-1 border-b border-slate-100">
                                                <p className="text-sm font-bold text-slate-900">
                                                    {selectedCourse.title}
                                                </p>
                                                {selectedCourse.categoryTitle && (
                                                    <p className="text-[11px] text-slate-500">
                                                        {selectedCourse.categoryTitle}
                                                    </p>
                                                )}
                                            </div>
                                            {selectedCourse.upcomingBatches.length > 0 && (
                                                <div className="space-y-1.5">
                                                    {selectedCourse.upcomingBatches.slice(0, 4).map((batch) => (
                                                        <div
                                                            key={batch.id}
                                                            className="rounded-xl border border-indigo-100 bg-indigo-50/60 px-2.5 py-2"
                                                        >
                                                            <div className="flex items-center justify-between gap-2">
                                                                <span className="text-[11px] font-bold text-slate-900">
                                                                    {formatBatchDate(batch.startDate)}
                                                                </span>
                                                                <span className="text-[10px] font-semibold text-indigo-700">
                                                                    {batch.name}
                                                                </span>
                                                            </div>
                                                            <p className="text-[11px] text-slate-600 mt-0.5">
                                                                {batch.timing || "Timings TBA"}
                                                            </p>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                            {cards.map((card) => {
                                                const Icon = card.icon;
                                                return (
                                                    <div
                                                        key={card.key}
                                                        className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1.5"
                                                    >
                                                        <div className="flex items-center justify-between gap-1">
                                                            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-800">
                                                                <Icon className="h-3.5 w-3.5 text-indigo-600" />
                                                                {card.label}
                                                            </span>
                                                        </div>
                                                        <p className="text-[11px] text-slate-600">
                                                            {card.summary}
                                                        </p>
                                                        <div className="flex items-center gap-1.5 pt-0.5">
                                                            <button
                                                                type="button"
                                                                disabled={!canSend || isSending}
                                                                onClick={() =>
                                                                    handleSendQuickText(card.text)
                                                                }
                                                                className="flex-1 text-[11px] font-semibold py-1 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-40 transition-colors cursor-pointer flex items-center justify-center gap-1"
                                                            >
                                                                <Send className="h-3 w-3" />
                                                                Send Now
                                                            </button>
                                                            <button
                                                                type="button"
                                                                disabled={!canSend}
                                                                onClick={() => setReplyText(card.text)}
                                                                className="text-[11px] font-semibold py-1 px-2.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 disabled:opacity-40 transition-colors cursor-pointer"
                                                            >
                                                                Edit
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </>
                                    );
                                })()
                            )}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
