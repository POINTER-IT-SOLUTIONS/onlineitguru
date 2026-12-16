"use client";

import { useAuthStore, isJwtExpired } from "@/store/auth-store";
import { useChatPresenceStore } from "@/store/chatPresenceStore";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { 
    Users, 
    BookOpen, 
    BarChart3, 
    Settings, 
    LayoutDashboard, 
    LogOut,
    Bell,
    Search,
    Tag,
    HelpCircle,
    MessageSquare,
    FileText,
    Layout,
    Grid,
    Globe,
    CreditCard,
    Award,
    Headphones
} from "lucide-react";
import { Button } from "@/components/ui/button";
import AuthForm from "@/components/auth/AuthForm";
import {
    fetchAdminChatSummary,
    fetchAdminChatPresence,
    setAdminChatPresence,
    heartbeatAdminChatPresence,
} from "@/lib/admin-api";
import { LiveChatSummary } from "@/lib/admin-types";

function playNotificationChime() {
    if (typeof window === "undefined") return;
    try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(660, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
    } catch {
        // Browser may block audio until user interaction
    }
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const { user, logout, hasHydrated, loginWithToken } = useAuthStore();
    const router = useRouter();
    const pathname = usePathname();

    const roles = Array.isArray(user?.roles) ? user!.roles : [];
    const isSuperAdmin = roles.includes("admin");
    const isContentCreator = roles.includes("content_creator");

    const [authBootstrapping, setAuthBootstrapping] = useState(true);
    const [chatSummary, setChatSummary] = useState<LiveChatSummary | null>(null);
    const chatAvailable = useChatPresenceStore((s) => s.available);
    const presenceLoading = useChatPresenceStore((s) => s.loading);
    const presenceError = useChatPresenceStore((s) => s.error);
    const setChatAvailable = useChatPresenceStore((s) => s.setAvailable);
    const setPresenceLoading = useChatPresenceStore((s) => s.setLoading);
    const setPresenceError = useChatPresenceStore((s) => s.setError);
    const setPresenceHydrated = useChatPresenceStore((s) => s.setHydrated);
    const avatarInitial = (user?.name || "A").trim().charAt(0).toUpperCase() || "A";

    // If cookie/token exists but zustand user is empty (persist race), restore session once
    useEffect(() => {
        if (!hasHydrated) return;
        let cancelled = false;

        const bootstrap = async () => {
            const tokenKey = process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY ?? "oit_auth_token";
            const token =
                typeof window !== "undefined" ? localStorage.getItem(tokenKey) : null;
            const current = useAuthStore.getState().user;

            if (!current && token && !isJwtExpired(token)) {
                await loginWithToken(token);
            }
            if (!cancelled) setAuthBootstrapping(false);
        };

        bootstrap();
        return () => {
            cancelled = true;
        };
    }, [hasHydrated, loginWithToken]);

    const handleLogout = async () => {
        if (isSuperAdmin && chatAvailable) {
            try {
                await setAdminChatPresence(false);
            } catch {
                // ignore
            }
            setChatAvailable(false);
        }
        logout();
        window.location.assign("/admin-login");
    };

    useEffect(() => {
        if (typeof document === "undefined") return;
        const unread = chatSummary?.totalUnread || 0;
        document.title =
            unread > 0
                ? `(${unread}) Live Chat — OnlineITGuru Admin`
                : "OnlineITGuru Admin";
    }, [chatSummary?.totalUnread]);
    const [chatAlert, setChatAlert] = useState<{ title: string; preview: string } | null>(null);
    const [notifPermission, setNotifPermission] = useState<string>("unsupported");
    const prevActivityRef = useRef<string | null>(null);
    const prevUnreadRef = useRef<number>(0);

    useEffect(() => {
        if (typeof window !== "undefined" && "Notification" in window) {
            setNotifPermission(Notification.permission);
        }
    }, []);

    const handleEnableNotifications = async () => {
        if (typeof window === "undefined" || !("Notification" in window)) return;
        try {
            const result = await Notification.requestPermission();
            setNotifPermission(result);
            if (result === "granted") {
                new Notification("Desktop Alerts Enabled", {
                    body: "You will be notified immediately when a website visitor starts a chat or requests a counsellor.",
                });
            }
        } catch {
            // ignore
        }
    };

    // Load + heartbeat live-chat availability for logged-in admins
    useEffect(() => {
        if (!isSuperAdmin) return;
        let cancelled = false;

        const loadPresence = async () => {
            try {
                const res = await fetchAdminChatPresence();
                if (!cancelled && res.success && res.data) {
                    setChatAvailable(res.data.available === true);
                }
            } catch {
                // ignore
            } finally {
                if (!cancelled) setPresenceHydrated(true);
            }
        };

        loadPresence();
        return () => {
            cancelled = true;
        };
    }, [isSuperAdmin, setChatAvailable, setPresenceHydrated]);

    useEffect(() => {
        if (!isSuperAdmin || !chatAvailable) return;
        const tick = async () => {
            try {
                await heartbeatAdminChatPresence();
            } catch {
                // ignore
            }
        };
        tick();
        const interval = setInterval(tick, 45000);
        return () => clearInterval(interval);
    }, [isSuperAdmin, chatAvailable]);

    const handleToggleChatAvailability = async (next?: boolean) => {
        if (!isSuperAdmin || presenceLoading) return;
        const previous = chatAvailable;
        const target = typeof next === "boolean" ? next : !previous;
        if (target === previous) return;
        setPresenceLoading(true);
        setPresenceError(null);
        setChatAvailable(target); // optimistic — keep this unless the request fails
        try {
            const res = await setAdminChatPresence(target);
            if (!res.success) {
                setChatAvailable(previous);
                setPresenceError("Could not update chat availability. Try again.");
                return;
            }
            // Trust the value we asked to save (backend now echoes it without freshness gate)
            setChatAvailable(target);
        } catch {
            setChatAvailable(previous);
            setPresenceError("Could not update chat availability. Try again.");
        } finally {
            setPresenceLoading(false);
        }
    };

    // Poll live chat notifications for super admins every 5 seconds
    useEffect(() => {
        if (!isSuperAdmin) return;
        let cancelled = false;

        const pollSummary = async () => {
            try {
                const res = await fetchAdminChatSummary();
                if (cancelled || !res.success || !res.data) return;
                const data = res.data;
                setChatSummary(data);

                const hasNewActivity =
                    data.totalUnread > prevUnreadRef.current ||
                    (data.latestActivityAt &&
                        prevActivityRef.current &&
                        data.latestActivityAt !== prevActivityRef.current &&
                        data.totalUnread > 0);

                if (hasNewActivity) {
                    const latest = data.latestSession;
                    const alertTitle =
                        data.waitingCount > 0
                            ? "Counsellor Requested — Live Chat"
                            : latest?.visitorName
                              ? `Live Chat: ${latest.visitorName}`
                              : latest?.courseTitle
                                ? `New Live Chat on ${latest.courseTitle}`
                                : "New Live Chat Visitor";
                    const alertPreview =
                        latest?.lastMessagePreview || "Click to view and take over chat";

                    if (pathname !== "/admin/chats") {
                        playNotificationChime();
                        setChatAlert({
                            title: alertTitle,
                            preview: alertPreview,
                        });
                    } else if (typeof document !== "undefined" && document.hidden) {
                        playNotificationChime();
                    }

                    // Fire native OS / browser desktop notification when permitted
                    if (
                        typeof window !== "undefined" &&
                        "Notification" in window &&
                        Notification.permission === "granted" &&
                        (document.hidden || pathname !== "/admin/chats")
                    ) {
                        try {
                            const n = new Notification(alertTitle, {
                                body: alertPreview,
                                tag: latest?.id ? `oit_chat_${latest.id}` : "oit_live_chat",
                            });
                            n.onclick = () => {
                                window.focus();
                                router.push("/admin/chats");
                                n.close();
                            };
                        } catch {
                            // Ignore browser notification restrictions
                        }
                    }
                }

                prevUnreadRef.current = data.totalUnread;
                prevActivityRef.current = data.latestActivityAt;
            } catch {
                // Ignore transient poll errors
            }
        };

        pollSummary();
        const interval = setInterval(pollSummary, 5000);
        return () => {
            cancelled = true;
            clearInterval(interval);
        };
    }, [isSuperAdmin, pathname]);

    // Auto-dismiss alert toast when navigating to /admin/chats
    useEffect(() => {
        if (pathname === "/admin/chats") {
            setChatAlert(null);
        }
    }, [pathname]);

    // Auto-redirect content creators away from restricted tabs
    useEffect(() => {
        if (isContentCreator) {
            const allowed = ["/admin/blogs", "/admin/tutorials", "/admin/interviews"];
            const isAllowed = allowed.some(p => pathname.startsWith(p));
            if (!isAllowed) {
                router.replace("/admin/blogs");
            }
        }
    }, [isContentCreator, pathname, router]);

    // Wait for persist + token bootstrap so a fresh login doesn't flash AuthForm
    if (!hasHydrated || authBootstrapping) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-500">
                Loading admin panel…
            </div>
        );
    }

    if (!user || (!isSuperAdmin && !isContentCreator)) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <AuthForm type="admin" />
            </div>
        );
    }

    const navItems = [
        { key: "overview", label: "Overview", href: "/admin", icon: LayoutDashboard },
        { key: "courses", label: "Courses", href: "/admin/courses", icon: BookOpen, superAdminOnly: true },
        { key: "course-templates", label: "Course Templates", href: "/admin/course-templates", icon: Layout, superAdminOnly: true },
        { key: "sections", label: "Section Definitions", href: "/admin/sections", icon: Grid, superAdminOnly: true },
        { key: "categories", label: "Categories", href: "/admin/categories", icon: Settings, superAdminOnly: true },
        { key: "upcoming-batch-management", label: "Upcoming Batches", href: "/admin/upcoming-batches", icon: CreditCard, superAdminOnly: true },
        { key: "offers", label: "Offers", href: "/admin/offers", icon: Tag, superAdminOnly: true },
        { key: "trainers", label: "Trainers & Mentors", href: "/admin/trainers", icon: Award, superAdminOnly: true },
        { key: "chats", label: "Live Chats", href: "/admin/chats", icon: Headphones, superAdminOnly: true, badge: chatSummary?.totalUnread || 0 },
        { key: "enquiries", label: "Enquiries", href: "/admin/enquiries", icon: MessageSquare, superAdminOnly: true },
        { key: "interviews", label: "Interviews", href: "/admin/interviews", icon: HelpCircle },
        { key: "reviews", label: "Reviews", href: "/admin/reviews", icon: MessageSquare, superAdminOnly: true },
        // { key: "linkedin-reviews", label: "LinkedIn Reviews", href: "/admin/linkedin-reviews", icon: Globe },
        { key: "blogs", label: "Blogs", href: "/admin/blogs", icon: FileText },
        { key: "tutorials", label: "Tutorials", href: "/admin/tutorials", icon: BookOpen },
        { key: "pages", label: "Pages", href: "/admin/pages", icon: Layout, superAdminOnly: true },
        { key: "seo", label: "SEO Management", href: "/admin/seo", icon: Globe, superAdminOnly: true },
        { key: "users", label: "Users", href: "/admin/users", icon: Users, superAdminOnly: true },
        { key: "payments", label: "Payments", href: "/admin/payments", icon: CreditCard, superAdminOnly: true },
    ];
    

    const isLinkActive = (href: string) => {
        if (href === "/admin") {
            return pathname === "/admin";
        }
        return pathname.startsWith(href);
    };

    const activeItem = navItems.find((item) => isLinkActive(item.href));
    const isRestrictedPath = activeItem?.superAdminOnly && !isSuperAdmin;

    if (isRestrictedPath) {
        return (
            <div className="h-screen bg-slate-50 flex items-center justify-center p-8">
                <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-xl max-w-md text-center space-y-4">
                    <div className="text-red-500 text-3xl font-bold">Access Denied</div>
                    <p className="text-slate-600 text-sm">
                        You do not have permission to view this section. This page is restricted to Super Administrators.
                    </p>
                    <Button onClick={() => router.push("/admin")} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6 h-11 rounded-xl shadow-lg shadow-indigo-100 mx-auto block">
                        Go back to Dashboard
                    </Button>
                </div>
            </div>
        );
    }

    const filteredNavItems = navItems.filter((item) => !item.superAdminOnly || isSuperAdmin);

    return (
        <div className="h-screen bg-slate-50 flex overflow-hidden">
            <aside className="w-64 bg-white border-r border-slate-200 hidden md:flex flex-col h-full">
                <div className="p-6 border-b border-slate-200">
                    <div className="flex items-center gap-2 font-bold text-xl uppercase tracking-tighter text-indigo-600">
                        <LayoutDashboard className="h-6 w-6" />
                        <span>Admin Panel</span>
                    </div>
                </div>
                
                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    {filteredNavItems.map((item) => {
                        const Icon = item.icon;
                        const active = isLinkActive(item.href);
                        return (
                            <Button 
                                key={item.key}
                                variant="ghost" 
                                onClick={() => router.push(item.href)}
                                className={`w-full justify-start gap-3 ${active ? 'text-indigo-600 bg-indigo-50 font-bold' : 'text-slate-600 hover:bg-slate-100'}`}
                            >
                                <Icon className="h-4 w-4" />
                                <span className="flex-1 text-left">{item.label}</span>
                                {(item as any).badge > 0 && (
                                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-red-500 text-white">
                                        {(item as any).badge}
                                    </span>
                                )}
                            </Button>
                        );
                    })}
                    {isSuperAdmin && (
                        <Button variant="ghost" className="w-full justify-start gap-3 text-slate-600 hover:bg-slate-100">
                            <BarChart3 className="h-4 w-4" />
                            Analytics
                        </Button>
                    )}
                </nav>

                <div className="p-4 border-t border-slate-200">
                    <Button 
                        variant="ghost" 
                        onClick={handleLogout}
                        className="w-full justify-start gap-3 text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                    </Button>
                </div>
            </aside>

            <main className="flex-1 flex flex-col h-screen overflow-hidden">
                <header className="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between flex-shrink-0">
                    <div className="flex items-center gap-4 bg-slate-100 px-3 py-1.5 rounded-lg w-96">
                        <Search className="h-4 w-4 text-slate-400" />
                        <input 
                            type="text" 
                            placeholder="Search everything..." 
                            className="bg-transparent border-none outline-none text-sm w-full"
                        />
                    </div>
                    
                    <div className="flex items-center gap-3">
                        {isSuperAdmin && (
                            <div className="flex flex-col items-end gap-0.5 min-w-[148px]">
                                <div
                                    className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1.5"
                                    title={
                                        chatAvailable
                                            ? "Human takeover is ON — you will receive live chats"
                                            : "AI replies are ON — turn the switch on to take chats yourself"
                                    }
                                >
                                    <span
                                        className={`text-[11px] font-semibold w-5 text-right transition-colors duration-200 ${
                                            chatAvailable ? "text-slate-400" : "text-slate-800"
                                        }`}
                                    >
                                        AI
                                    </span>
                                    <button
                                        type="button"
                                        role="switch"
                                        aria-checked={chatAvailable}
                                        aria-label="Toggle human live chat availability"
                                        disabled={presenceLoading}
                                        onClick={() => handleToggleChatAvailability(!chatAvailable)}
                                        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 ease-out disabled:opacity-60 disabled:cursor-not-allowed ${
                                            chatAvailable ? "bg-emerald-500" : "bg-slate-300"
                                        }`}
                                    >
                                        <span
                                            className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ease-out will-change-transform ${
                                                chatAvailable ? "translate-x-4" : "translate-x-0.5"
                                            }`}
                                        />
                                    </button>
                                    <span
                                        className={`text-[11px] font-semibold w-12 transition-colors duration-200 ${
                                            chatAvailable ? "text-emerald-800" : "text-slate-400"
                                        }`}
                                    >
                                        Human
                                    </span>
                                </div>
                                {presenceError && (
                                    <span className="text-[10px] text-red-600 max-w-[200px] text-right">
                                        {presenceError}
                                    </span>
                                )}
                            </div>
                        )}
                        {isSuperAdmin && notifPermission === "default" && (
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={handleEnableNotifications}
                                className="text-xs gap-1.5 text-indigo-700 border-indigo-200 hover:bg-indigo-50"
                            >
                                <Bell className="h-3.5 w-3.5" />
                                Enable Desktop Alerts
                            </Button>
                        )}
                        <Button
                            variant="outline"
                            size="icon"
                            onClick={() => router.push("/admin/chats")}
                            title={
                                chatSummary?.totalUnread
                                    ? `${chatSummary.totalUnread} unread live chat notification(s)`
                                    : "Live Chat Inbox"
                            }
                            className="rounded-full relative"
                        >
                            <Bell className="h-4 w-4" />
                            {(chatSummary?.totalUnread || 0) > 0 && (
                                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                                    {chatSummary!.totalUnread > 9 ? "9+" : chatSummary!.totalUnread}
                                </span>
                            )}
                        </Button>
                        <div className="h-8 w-8 rounded-full bg-indigo-600 flex items-center justify-center text-white text-xs font-bold overflow-hidden">
                            {(user as any)?.avatar ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    src={(user as any).avatar}
                                    alt={user?.name || "Admin"}
                                    className="h-full w-full object-cover"
                                    onError={(e) => {
                                        (e.currentTarget as HTMLImageElement).style.display = "none";
                                        const sibling = e.currentTarget.nextElementSibling as HTMLElement | null;
                                        if (sibling) sibling.classList.remove("hidden");
                                    }}
                                />
                            ) : null}
                            <span className={(user as any)?.avatar ? "hidden" : undefined}>
                                {avatarInitial}
                            </span>
                        </div>
                    </div>
                </header>

                {chatAlert && (
                    <div className="fixed top-20 right-6 z-50 max-w-sm bg-white border border-indigo-200 shadow-xl rounded-2xl p-4 flex items-start gap-3 animate-in fade-in slide-in-from-top-2">
                        <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <Headphones className="h-5 w-5" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold text-slate-900 truncate">
                                {chatAlert.title}
                            </div>
                            <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">
                                {chatAlert.preview}
                            </p>
                            <div className="flex items-center gap-2 mt-2.5">
                                <Button
                                    size="sm"
                                    onClick={() => {
                                        setChatAlert(null);
                                        router.push("/admin/chats");
                                    }}
                                    className="h-7 px-3 text-xs bg-indigo-600 hover:bg-indigo-700 text-white"
                                >
                                    Open & Take Over
                                </Button>
                                <button
                                    type="button"
                                    onClick={() => setChatAlert(null)}
                                    className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                                >
                                    Dismiss
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                <div className={pathname === "/admin/chats" ? "flex-1 min-h-0 overflow-hidden p-2 sm:p-3 flex flex-col" : "flex-1 overflow-auto p-8"}>
                    {children}
                </div>
            </main>
        </div>
    );
}
