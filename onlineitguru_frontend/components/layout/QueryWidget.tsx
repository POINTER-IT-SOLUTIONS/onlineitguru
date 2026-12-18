"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Image from "next/image";
import axios from "axios";
import {
    ChevronDown,
    MessageSquare,
    Phone,
    PhoneCall,
    Send,
    CheckCircle2,
    Sparkles,
    RotateCcw,
    Compass,
    X,
} from "lucide-react";
import { usePathname } from "next/navigation";

import axiosClient from "@/lib/axios-client";
import { useHomeStore } from "@/store/homeStore";
import { useAuthStore } from "@/store/auth-store";
import { countryCodes } from "@/lib/country-codes";
import { useFormAntiSpam } from "@/hooks/useFormAntiSpam";
import { getExploredJourney } from "@/lib/page-tracker";

interface ChatMessage {
    id: string;
    serverId?: number;
    role: "user" | "assistant" | "agent" | "system";
    senderName?: string | null;
    content: string;
}

interface DetectedCourse {
    title: string;
    slug?: string;
    livePrice?: number | string | null;
}

interface ServerChatMessage {
    id: number;
    senderType: "visitor" | "ai" | "agent" | "system";
    senderName?: string | null;
    content: string;
}

interface ServerChatSession {
    id: string;
    status: "ai_active" | "waiting_for_agent" | "human_active" | "closed";
    assignedAdminName?: string | null;
    assignedAdminAvatar?: string | null;
    detailsRequestedAt?: string | null;
}

interface ChatApiResponse {
    success: boolean;
    data?: {
        reply: string | null;
        quickReplies?: string[];
        askForLead?: boolean;
        leadPromptTitle?: string | null;
        detectedCourse?: DetectedCourse | null;
        mode?: string;
        sessionStatus?: "ai_active" | "waiting_for_agent" | "human_active" | "closed";
        assignedAdminName?: string | null;
        assignedAdminAvatar?: string | null;
        visitorMessageId?: number | null;
        assistantMessageId?: number | null;
    };
}

type LeftPanel = "query" | "whatsapp";

const WHATSAPP_NUMBER = "919550102466";
const WHATSAPP_CARD_MESSAGE =
    "Welcome to OnlineITGuru! 👋 How can we help you today?";
const WHATSAPP_DEFAULT_MESSAGE =
    "Hi! I'm interested in learning more about the training courses offered by OnlineITGuru.";
const WHATSAPP_URL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_DEFAULT_MESSAGE)}`;
const SUPPORT_PHONE_DISPLAY = "+91 955 010 2466";
const SUPPORT_PHONE_TEL = "tel:+919550102466";
const HUMAN_REVEAL_MS = 1000;
const FIRST_VISIT_PROMPT_KEY = "oit_welcome_prompts_seen";
const FIRST_VISIT_PROMPT_DELAY_MS = 4000;

function WhatsAppIcon({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
            <path d="M20.52 3.48A11.86 11.86 0 0012.04 0C5.5 0 .16 5.34.16 11.88c0 2.1.55 4.14 1.6 5.94L0 24l6.33-1.66a11.86 11.86 0 005.71 1.46h.01c6.54 0 11.88-5.34 11.88-11.88 0-3.17-1.24-6.16-3.41-8.44zM12.05 21.5h-.01a9.6 9.6 0 01-4.89-1.34l-.35-.21-3.76.99 1-3.66-.23-.38a9.62 9.62 0 01-1.48-5.12c0-5.32 4.33-9.64 9.66-9.64 2.58 0 5 1 6.82 2.83a9.58 9.58 0 012.83 6.82c0 5.32-4.33 9.71-9.59 9.71zm5.3-7.22c-.29-.15-1.72-.85-1.99-.94-.27-.1-.46-.15-.66.14-.19.29-.76.94-.93 1.13-.17.2-.34.22-.63.07-.29-.14-1.22-.45-2.33-1.43-.86-.77-1.44-1.72-1.61-2.01-.17-.29-.02-.45.13-.59.13-.13.29-.34.43-.51.14-.17.19-.29.29-.48.1-.2.05-.37-.02-.51-.08-.15-.66-1.59-.9-2.18-.24-.57-.48-.49-.66-.5h-.56c-.2 0-.51.07-.78.37-.27.29-1.02 1-1.02 2.43s1.04 2.82 1.19 3.01c.14.2 2.05 3.13 4.97 4.39 1.84.8 2.56.87 3.48.73.56-.08 1.72-.7 1.96-1.38.24-.68.24-1.26.17-1.38-.07-.12-.27-.2-.56-.34z" />
        </svg>
    );
}

function renderFormattedText(text: string) {
    const lines = text.split("\n");
    return lines.map((line, lineIndex) => {
        const parts = line.split(/(\*\*[^*]+\*\*)/g);
        return (
            <React.Fragment key={lineIndex}>
                {parts.map((part, partIndex) => {
                    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
                        return (
                            <strong key={partIndex} className="font-semibold text-slate-900">
                                {part.slice(2, -2)}
                            </strong>
                        );
                    }
                    return <React.Fragment key={partIndex}>{part}</React.Fragment>;
                })}
                {lineIndex < lines.length - 1 && <br />}
            </React.Fragment>
        );
    });
}

const COURSE_PAGE_MODE_QUICK_REPLIES = ["Self-paced", "Live instructor led"];
const COURSE_PAGE_MODE_WITH_ADVISOR_QUICK_REPLIES = [
    "Self-paced",
    "Live instructor led",
    "Talk to a Advisor",
];
const COURSE_PAGE_QUICK_REPLIES = [
    "Fees & Discounts",
    "Upcoming Cohort",
    "Book a Free Demo",
    "Talk to a Advisor",
];

function isCourseModeChipMessage(message: string) {
    return /^(self[-\s]?paced|live instructor[- ]led(?: courses)?)$/i.test(String(message || "").trim());
}

function buildInitialGreeting(
    courseTitle?: string,
    resourceTitle?: string,
    options?: { coursePage?: boolean }
) {
    if (courseTitle) {
        return {
            greeting: options?.coursePage
                ? `Welcome to OnlineITGuru! 👋\nHi! Interested in **${courseTitle}**? Chat with us to know more about the course, fees, and certification. We're here to help! 🚀`
                : `Hi! Interested in **${courseTitle}**? Ask me about fees, upcoming cohort dates, or book a free demo.`,
            quickReplies: options?.coursePage
                ? COURSE_PAGE_MODE_QUICK_REPLIES
                : COURSE_PAGE_QUICK_REPLIES,
        };
    }
    if (resourceTitle) {
        return {
            greeting: `Hi! Reading **${resourceTitle}**? Ask me which training program fits your career goals or check upcoming cohort dates.`,
            quickReplies: [
                "Explore Top Courses",
                "Upcoming Cohort",
                "100% Job Assistance",
                "Talk to a Advisor",
            ],
        };
    }
    return {
        greeting: "Hi! Welcome to **OnlineITGuru**. How can I help you today?",
        quickReplies: [
            "Explore Top Courses",
            "Upcoming Cohort",
            "Corporate Training",
            "Talk to a Advisor",
        ],
    };
}

export default function QueryWidget() {
    const {
        validateSubmission: validateCallbackSubmission,
        HoneypotInput: CallbackHoneypotInput,
        resetFormTimer: resetCallbackTimer,
    } = useFormAntiSpam({ formId: "callback_strip_widget" });

    const {
        validateSubmission: validateChatSubmission,
        HoneypotInput: ChatHoneypotInput,
        resetFormTimer: resetChatTimer,
    } = useFormAntiSpam({ formId: "live_chat_widget" });

    const pathname = usePathname();
    const courseDetail = useHomeStore((s) => s.courseDetail);
    const courses = useHomeStore((s) => s.courses);
    const masterPrograms = useHomeStore((s) => s.masterPrograms);
    const activeResource = useHomeStore((s) => s.activeResource);
    const createEnquiry = useHomeStore((s) => s.createEnquiry);
    const authUser = useAuthStore((s) => s.user);
    // Staff accounts must never be treated as website visitors in live chat
    const visitorAuthUser = useMemo(() => {
        if (!authUser) return null;
        const roles = Array.isArray(authUser.roles) ? authUser.roles : [];
        if (roles.includes("admin") || roles.includes("content_creator")) return null;
        return authUser;
    }, [authUser]);

    const isCoursePage = Boolean(
        courseDetail &&
            (pathname === `/${courseDetail.slug}` ||
                pathname === `/courses/${courseDetail.slug}` ||
                pathname === `/course/${courseDetail.slug}`)
    );

    const isResourcePage = Boolean(
        activeResource &&
            (pathname === `/blog/${activeResource.slug}` ||
                pathname === `/blogs/${activeResource.slug}` ||
                pathname === `/tutorials/${activeResource.slug}` ||
                pathname === `/tutorial/${activeResource.slug}` ||
                pathname === `/interview-questions/${activeResource.slug}` ||
                pathname === `/interview-question/${activeResource.slug}`)
    );

    const activeCourseTitle = isCoursePage ? courseDetail?.title : undefined;
    const activeCourseSlug = isCoursePage ? courseDetail?.slug : undefined;
    const activeResourceTitle = isResourcePage ? activeResource?.title : undefined;
    const activeResourceType = isResourcePage ? activeResource?.type : undefined;

    const [chatOpen, setChatOpen] = useState(false);
    const [queryOpen, setQueryOpen] = useState(false);
    const [showWhatsAppCard, setShowWhatsAppCard] = useState(false);
    const [leftFront, setLeftFront] = useState<LeftPanel>("whatsapp");
    const queryVisible = queryOpen && (!showWhatsAppCard || leftFront === "query");
    const whatsappVisible = showWhatsAppCard && (!queryOpen || leftFront === "whatsapp");
    const [hasScrolledPastHero, setHasScrolledPastHero] = useState(false);

    // Show the fixed bottom utility strip only after scrolling past the hero section
    useEffect(() => {
        if (typeof window === "undefined") return;
        const SCROLL_THRESHOLD = 280;
        const handleScroll = () => {
            setHasScrolledPastHero(window.scrollY > SCROLL_THRESHOLD);
        };
        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    // Auto-open "Drop us a Query" callback popup after 5 seconds (once per session) — temporarily commented out
    // useEffect(() => {
    //     if (typeof window === "undefined") return;
    //     const hasOpened = sessionStorage.getItem("query_widget_opened");
    //     if (!hasOpened) {
    //         const timer = setTimeout(() => {
    //             setQueryOpen(true);
    //             setLeftFront("query");
    //             sessionStorage.setItem("query_widget_opened", "true");
    //         }, 5000);
    //         return () => clearTimeout(timer);
    //     }
    // }, []);

    // First visit: open Live Chat and the WhatsApp welcome card after 4 seconds
    useEffect(() => {
        if (typeof window === "undefined") return;
        if (localStorage.getItem(FIRST_VISIT_PROMPT_KEY) === "true") return;

        const timer = window.setTimeout(() => {
            setShowWhatsAppCard(true);
            setLeftFront("whatsapp");
            setChatOpen(true);
            resetChatTimer();
            localStorage.setItem(FIRST_VISIT_PROMPT_KEY, "true");
        }, FIRST_VISIT_PROMPT_DELAY_MS);

        return () => window.clearTimeout(timer);
    }, []);

    // Track current page course context (cleared when navigating back to Home / non-course pages)
    const [journeyCourse, setJourneyCourse] = useState<DetectedCourse | null>(null);
    useEffect(() => {
        if (isCoursePage && courseDetail?.title) {
            setJourneyCourse({
                title: courseDetail.title,
                slug: courseDetail.slug,
                livePrice: courseDetail.livePrice,
            });
        } else {
            setJourneyCourse(null);
            setDetectedCourse(null);
        }
    }, [pathname, isCoursePage, courseDetail]);

    // ─── Restored Original Callback Form State ─────────────────────────────────
    const [cbName, setCbName] = useState("");
    const [cbQuery, setCbQuery] = useState("");
    const [cbPhone, setCbPhone] = useState("");
    const [cbEmail, setCbEmail] = useState("");
    const [cbCountry, setCbCountry] = useState(countryCodes[0]);
    const [cbSubmitting, setCbSubmitting] = useState(false);
    const [cbSubmitted, setCbSubmitted] = useState(false);
    const [cbError, setCbError] = useState<string | null>(null);

    // ─── Live Chat Advisor State ───────────────────────────────────────────────
    const [aiChatEnabled, setAiChatEnabled] = useState(true);
    const initialSetup = useMemo(
        () =>
            buildInitialGreeting(activeCourseTitle || journeyCourse?.title, activeResourceTitle, {
                coursePage: isCoursePage,
            }),
        [activeCourseTitle, journeyCourse?.title, activeResourceTitle, isCoursePage]
    );

    const [messages, setMessages] = useState<ChatMessage[]>([
        { id: "welcome", role: "assistant", content: initialSetup.greeting },
    ]);
    const [quickReplies, setQuickReplies] = useState<string[]>(initialSetup.quickReplies);
    const [inputText, setInputText] = useState("");
    const [isTyping, setIsTyping] = useState(false);

    const [showLeadCard, setShowLeadCard] = useState(false);
    const [leadPromptTitle, setLeadPromptTitle] = useState<string>(
        "Get syllabus, fees & a free advisor callback"
    );
    const [detectedCourse, setDetectedCourse] = useState<DetectedCourse | null>(null);

    const [chatName, setChatName] = useState("");
    const [chatPhone, setChatPhone] = useState("");
    const [chatEmail, setChatEmail] = useState("");
    const [chatCountry, setChatCountry] = useState(countryCodes[0]);
    const [isSubmittingLead, setIsSubmittingLead] = useState(false);
    const [chatLeadSubmitted, setChatLeadSubmitted] = useState(false);
    const [chatLeadError, setChatLeadError] = useState<string | null>(null);
    const [sessionStatus, setSessionStatus] = useState<
        "ai_active" | "waiting_for_agent" | "human_active" | "closed"
    >("ai_active");
    const [assignedAdminName, setAssignedAdminName] = useState<string | null>(null);
    const [assignedAdminAvatar, setAssignedAdminAvatar] = useState<string | null>(null);

    const sessionIdRef = useRef<string>("");
    const lastServerMsgIdRef = useRef<number>(0);
    const lastDetailsRequestRef = useRef<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement | null>(null);
    const humanRevealedRef = useRef(false);
    const firstVisitorMsgAtRef = useRef<number | null>(null);
    const pendingHumanRef = useRef<{ name: string | null; avatar: string | null } | null>(null);
    const pendingJoinRef = useRef<ServerChatMessage[]>([]);
    const revealTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const pollNowRef = useRef<(() => void) | null>(null);
    const hasPrefilledAuthRef = useRef(false);
    const [chatEpoch, setChatEpoch] = useState(0);
    const [advisorAvatars, setAdvisorAvatars] = useState<
        { name: string; avatar: string | null }[]
    >([]);

    useEffect(() => {
        if (typeof window === "undefined") return;
        let storedId = sessionStorage.getItem("oit_chat_session_id");
        if (!storedId) {
            storedId = `chat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
            sessionStorage.setItem("oit_chat_session_id", storedId);
        }
        sessionIdRef.current = storedId;
    }, []);

    // If a staff account is logged in, never continue a chat session that may have been
    // tagged with their admin name/email while testing on the public site.
    useEffect(() => {
        if (typeof window === "undefined" || !authUser) return;
        const roles = Array.isArray(authUser.roles) ? authUser.roles : [];
        if (!roles.includes("admin") && !roles.includes("content_creator")) return;

        const freshId = `chat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
        sessionStorage.setItem("oit_chat_session_id", freshId);
        sessionIdRef.current = freshId;
        lastServerMsgIdRef.current = 0;
        lastDetailsRequestRef.current = null;
        resetHumanReveal();
        setSessionStatus("ai_active");
        setAssignedAdminName(null);
        setAssignedAdminAvatar(null);
        setChatEpoch((n) => n + 1);
    }, [authUser?.id]);

    // Load up to 3 counsellor avatars for the chat header
    useEffect(() => {
        let cancelled = false;
        axiosClient
            .get<{
                success: boolean;
                aiEnabled?: boolean;
                data?: { name: string; avatar: string | null }[];
            }>("/public/chat/advisors")
            .then(({ data }) => {
                if (cancelled || !data?.success) return;
                if (typeof data.aiEnabled === "boolean") {
                    setAiChatEnabled(data.aiEnabled);
                }
                if (!Array.isArray(data.data)) return;
                setAdvisorAvatars(
                    data.data
                        .filter((a) => a?.avatar)
                        .slice(0, 3)
                        .map((a) => ({ name: a.name || "Advisor", avatar: a.avatar }))
                );
            })
            .catch(() => {});
        return () => {
            cancelled = true;
        };
    }, []);

    // Keep welcome message synced with current page if user hasn't sent a message yet
    useEffect(() => {
        if (chatLeadSubmitted) return;
        setMessages((prev) => {
            if (prev.some((m) => m.role === "user")) return prev;
            setQuickReplies(initialSetup.quickReplies);
            return [{ id: "welcome", role: "assistant", content: initialSetup.greeting }];
        });
    }, [initialSetup, chatLeadSubmitted]);

    // Prefill from logged-in *learner* profile only (never admin/staff)
    useEffect(() => {
        if (!visitorAuthUser) {
            // Logged out or staff — clear any identity that may have been copied earlier
            if (hasPrefilledAuthRef.current) {
                hasPrefilledAuthRef.current = false;
                setChatName("");
                setChatEmail("");
                setChatPhone("");
                setCbName("");
                setCbEmail("");
                setCbPhone("");
            }
            return;
        }
        if (hasPrefilledAuthRef.current) return;
        hasPrefilledAuthRef.current = true;
        if (visitorAuthUser.name) {
            setCbName((prev) => prev || visitorAuthUser.name);
            setChatName((prev) => prev || visitorAuthUser.name);
        }
        if (visitorAuthUser.email) {
            setCbEmail((prev) => prev || visitorAuthUser.email);
            setChatEmail((prev) => prev || visitorAuthUser.email);
        }
        if (visitorAuthUser.phone) {
            setCbPhone((prev) => prev || visitorAuthUser.phone || "");
            setChatPhone((prev) => prev || visitorAuthUser.phone || "");
        }
    }, [visitorAuthUser]);

    useEffect(() => {
        if (chatOpen) {
            requestAnimationFrame(() => {
                messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
            });
        }
    }, [messages, isTyping, showLeadCard, chatOpen]);

    // Notify staff immediately when visitor opens Live Chat & poll for live counselor replies
    useEffect(() => {
        if (!chatOpen) return;
        const sid = sessionIdRef.current;
        if (!sid) return;

        let cancelled = false;

        const mapServerMessage = (m: ServerChatMessage): ChatMessage => ({
            id: `srv_${m.id}`,
            serverId: m.id,
            role:
                m.senderType === "visitor"
                    ? "user"
                    : m.senderType === "agent"
                      ? "agent"
                      : m.senderType === "system"
                        ? "system"
                        : "assistant",
            senderName: m.senderName,
            content: m.content,
        });

        const isJoinMessage = (item: ServerChatMessage) =>
            item.senderType === "system" && /joined the chat/i.test(item.content || "");

        const hasStaffMessage = (items?: ServerChatMessage[]) =>
            Boolean(items?.some((item) => item.senderType === "agent"));

        const insertMessageByServerId = (list: ChatMessage[], mapped: ChatMessage) => {
            if (!mapped.serverId) {
                list.push(mapped);
                return list;
            }
            const insertAt = list.findIndex(
                (msg) => typeof msg.serverId === "number" && msg.serverId > mapped.serverId!
            );
            if (insertAt === -1) list.push(mapped);
            else list.splice(insertAt, 0, mapped);
            return list;
        };

        const mergeServerMessages = (incoming: ServerChatMessage[]) => {
            if (!incoming.length) return;
            const maxId = incoming[incoming.length - 1].id;
            if (maxId > lastServerMsgIdRef.current) {
                lastServerMsgIdRef.current = maxId;
            }
            const visible: ServerChatMessage[] = [];
            for (const item of incoming) {
                if (!humanRevealedRef.current && isJoinMessage(item)) {
                    if (!pendingJoinRef.current.some((pending) => pending.id === item.id)) {
                        pendingJoinRef.current.push(item);
                    }
                    continue;
                }
                visible.push(item);
            }
            if (!visible.length) return;
            setMessages((prev) => {
                const seenIds = new Set(prev.map((m) => m.serverId).filter(Boolean));
                const next = [...prev];
                for (const item of visible) {
                    if (!seenIds.has(item.id)) {
                        insertMessageByServerId(next, mapServerMessage(item));
                    }
                }
                return next;
            });
        };

        const openAndHydrate = async () => {
            try {
                const { data } = await axiosClient.post<{
                    success: boolean;
                    data?: { session?: ServerChatSession; messages?: ServerChatMessage[] };
                }>("/public/chat/open", {
                    sessionId: sid,
                    pagePath: pathname,
                    courseSlug: activeCourseSlug || journeyCourse?.slug,
                    courseTitle: activeCourseTitle || detectedCourse?.title || journeyCourse?.title,
                    visitorName: chatName.trim() || visitorAuthUser?.name || undefined,
                    visitorEmail: chatEmail.trim() || visitorAuthUser?.email || undefined,
                    visitorPhone: chatPhone.trim() || visitorAuthUser?.phone || undefined,
                });
                // Ignore stale responses after Start New Chat
                if (cancelled || sessionIdRef.current !== sid || !data?.success || !data.data) return;
                if (data.data.session) {
                    const hasVisitorHistory = Boolean(
                        data.data.messages?.some((m) => m.senderType === "visitor")
                    );
                    applySessionFromServer(data.data.session, {
                        hasVisitorHistory,
                        hasStaffActivity: hasStaffMessage(data.data.messages),
                    });
                    if (
                        data.data.session.detailsRequestedAt &&
                        data.data.session.detailsRequestedAt !== lastDetailsRequestRef.current
                    ) {
                        lastDetailsRequestRef.current = data.data.session.detailsRequestedAt;
                        if (!chatLeadSubmitted) {
                            setLeadPromptTitle("Share your contact details with our advisor");
                            setShowLeadCard(true);
                        }
                    }
                }
                if (data.data.messages?.length) {
                    mergeServerMessages(data.data.messages);
                    if (
                        data.data.session?.status === "human_active" &&
                        (hasStaffMessage(data.data.messages) ||
                            data.data.messages.some((m) => m.senderType === "visitor"))
                    ) {
                        applySessionFromServer(data.data.session, {
                            hasVisitorHistory: data.data.messages.some(
                                (m) => m.senderType === "visitor"
                            ),
                            hasStaffActivity: hasStaffMessage(data.data.messages),
                        });
                    }
                }
            } catch {
                // Silent failure so offline/local testing still works
            }
        };

        const pollMessages = async () => {
            try {
                // Never poll a session that was reset away
                if (sessionIdRef.current !== sid) return;
                const { data } = await axiosClient.get<{
                    success: boolean;
                    data?: { session?: ServerChatSession | null; messages?: ServerChatMessage[] };
                }>(`/public/chat/${encodeURIComponent(sid)}/messages?after=${lastServerMsgIdRef.current}`);
                if (cancelled || sessionIdRef.current !== sid || !data?.success || !data.data) return;
                if (data.data.session) {
                    applySessionFromServer(data.data.session, {
                        hasStaffActivity: hasStaffMessage(data.data.messages),
                    });
                    if (
                        data.data.session.detailsRequestedAt &&
                        data.data.session.detailsRequestedAt !== lastDetailsRequestRef.current
                    ) {
                        lastDetailsRequestRef.current = data.data.session.detailsRequestedAt;
                        if (!chatLeadSubmitted) {
                            setLeadPromptTitle("Share your contact details with our advisor");
                            setShowLeadCard(true);
                        }
                    }
                }
                if (data.data.messages?.length) {
                    mergeServerMessages(data.data.messages);
                    if (
                        data.data.session?.status === "human_active" &&
                        hasStaffMessage(data.data.messages)
                    ) {
                        applySessionFromServer(data.data.session, { hasStaffActivity: true });
                    }
                }
            } catch {
                // Ignore transient poll errors
            }
        };

        pollNowRef.current = () => {
            void pollMessages();
        };
        openAndHydrate();
        const interval = setInterval(pollMessages, 3000);
        return () => {
            cancelled = true;
            clearInterval(interval);
            pollNowRef.current = null;
        };
    }, [
        chatOpen,
        pathname,
        activeCourseSlug,
        activeCourseTitle,
        journeyCourse?.slug,
        journeyCourse?.title,
        chatEpoch,
    ]);

    const formatCleanPhone = (rawPhone: string, country: (typeof countryCodes)[number]) => {
        let rawSubscriber = rawPhone.replace(/[^0-9]/g, "");
        const countryPrefixDigits = country.prefix.replace(/[^0-9]/g, "");

        if (country.code !== "IN") {
            if (
                countryPrefixDigits &&
                rawSubscriber.startsWith(countryPrefixDigits) &&
                rawSubscriber.length > countryPrefixDigits.length + 4
            ) {
                rawSubscriber = rawSubscriber.slice(countryPrefixDigits.length);
            }
            if (rawSubscriber.startsWith("0") && rawSubscriber.length > 7) {
                rawSubscriber = rawSubscriber.slice(1);
            }
        }
        return `${country.prefix} ${rawSubscriber}`.trim();
    };

    const buildContextPrefix = (fallbackCourse?: DetectedCourse | null) => {
        if (isCoursePage && courseDetail?.title) {
            return `[Interested Course: ${courseDetail.title}] [Page: ${pathname}] `;
        }
        if (isResourcePage && activeResource) {
            if (activeResource.type === "blog") {
                return `[Interested Blog: ${activeResource.title}] [Page: ${pathname}] `;
            }
            if (activeResource.type === "tutorial") {
                return `[Interested Tutorial: ${activeResource.title}] [Page: ${pathname}] `;
            }
            if (activeResource.type === "interview-question") {
                return activeResource.category
                    ? `[Interested Interview Question Category: ${activeResource.category}] [Interested Interview Question: ${activeResource.title}] [Page: ${pathname}] `
                    : `[Interested Interview Question: ${activeResource.title}] [Page: ${pathname}] `;
            }
        }
        if (fallbackCourse?.title) {
            return `[Recently Explored Course: ${fallbackCourse.title}] [Submitted On Page: ${pathname}] `;
        }
        return `[Exploring Page: ${pathname}] `;
    };

    // ─── Restored Original Callback Form Submit ───────────────────────────────
    const handleCallbackSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setCbError(null);
        if (!cbQuery.trim() || !cbPhone.trim() || !cbEmail.trim()) return;

        const cleanName = cbName.trim() || cbEmail.split("@")[0] || "User";
        const spamCheck = validateCallbackSubmission({
            name: cleanName,
            message: cbQuery,
            phone: cbPhone,
            email: cbEmail,
        });
        if (spamCheck.isSpam) {
            setCbSubmitted(true);
            return;
        }

        setCbSubmitting(true);
        const contextCourse = isCoursePage
            ? {
                  title: courseDetail?.title || "",
                  slug: courseDetail?.slug,
                  livePrice: courseDetail?.livePrice,
              }
            : journeyCourse;

        const finalMessage = `${buildContextPrefix(contextCourse)}${cbQuery.trim()}`;
        const courseName = contextCourse?.title || "";
        const livePriceVal = contextCourse?.livePrice
            ? Number(String(contextCourse.livePrice).replace(/[^0-9.]/g, ""))
            : undefined;
        const cleanPhone = formatCleanPhone(cbPhone, cbCountry);

        const res = await createEnquiry({
            name: cleanName,
            email: cbEmail.trim(),
            country: cbCountry.code,
            countryCode: cbCountry.prefix,
            phone: cleanPhone,
            message: finalMessage,
            source: "callback_strip_form",
            course: courseName || undefined,
            selfPaced: isCoursePage ? false : undefined,
            livePrice: Number.isFinite(livePriceVal) && livePriceVal ? livePriceVal : undefined,
        });

        setCbSubmitting(false);
        if (res.success) {
            setCbSubmitted(true);
            try {
                const { trackAppnerveEvent } = await import("@/lib/appnerve");
                trackAppnerveEvent("demo_book", 0, {
                    courseTitle: courseName,
                    email: cbEmail.trim(),
                });
            } catch {
                // Ignore tracking errors
            }
        } else {
            setCbError(res.message || "Failed to submit query. Please try again.");
        }
    };

    // ─── Live Chat Actions ─────────────────────────────────────────────────────
    const resetHumanReveal = () => {
        humanRevealedRef.current = false;
        firstVisitorMsgAtRef.current = null;
        pendingHumanRef.current = null;
        pendingJoinRef.current = [];
        if (revealTimerRef.current) {
            clearTimeout(revealTimerRef.current);
            revealTimerRef.current = null;
        }
    };

    const revealHumanNow = () => {
        humanRevealedRef.current = true;
        const pending = pendingHumanRef.current;
        setSessionStatus("human_active");
        if (pending) {
            setAssignedAdminName(pending.name);
            setAssignedAdminAvatar(pending.avatar);
        }
        const joins = pendingJoinRef.current;
        pendingJoinRef.current = [];
        if (joins.length) {
            setMessages((prev) => {
                const seen = new Set(prev.map((m) => m.serverId).filter(Boolean));
                const next = [...prev];
                for (const item of joins) {
                    if (seen.has(item.id)) continue;
                    const mapped: ChatMessage = {
                        id: `srv_${item.id}`,
                        serverId: item.id,
                        role: "system",
                        senderName: item.senderName,
                        content: item.content,
                    };
                    const insertAt = next.findIndex(
                        (msg) => typeof msg.serverId === "number" && msg.serverId > item.id
                    );
                    if (insertAt === -1) next.push(mapped);
                    else next.splice(insertAt, 0, mapped);
                }
                return next;
            });
        }
        setIsTyping(false);
        pollNowRef.current?.();
    };

    const applySessionFromServer = (
        session: ServerChatSession,
        opts?: { hasVisitorHistory?: boolean; hasStaffActivity?: boolean }
    ) => {
        if (session.status === "human_active") {
            pendingHumanRef.current = {
                name: session.assignedAdminName || null,
                avatar: session.assignedAdminAvatar || null,
            };
            if (humanRevealedRef.current) {
                setSessionStatus("human_active");
                setAssignedAdminName(session.assignedAdminName || null);
                setAssignedAdminAvatar(session.assignedAdminAvatar || null);
                return;
            }
            if (opts?.hasVisitorHistory || opts?.hasStaffActivity) {
                revealHumanNow();
                return;
            }
            if (!firstVisitorMsgAtRef.current) {
                // Opening chat stays a normal Learning Consultant conversation
                // until the visitor writes, or an advisor sends the first message.
                return;
            }
            const wait = Math.max(0, HUMAN_REVEAL_MS - (Date.now() - firstVisitorMsgAtRef.current));
            if (revealTimerRef.current) clearTimeout(revealTimerRef.current);
            setIsTyping(true);
            revealTimerRef.current = setTimeout(() => {
                revealTimerRef.current = null;
                revealHumanNow();
            }, wait);
            return;
        }

        setSessionStatus(session.status);
        setAssignedAdminName(session.assignedAdminName || null);
        setAssignedAdminAvatar(session.assignedAdminAvatar || null);
    };

    const sendChatMessage = async (textToSend: string) => {
        const trimmed = textToSend.trim();
        if (!trimmed || isTyping) return;

        const userMsg: ChatMessage = {
            id: `u_${Date.now()}`,
            role: "user",
            content: trimmed,
        };
        const updatedHistory = [...messages, userMsg];
        setMessages(updatedHistory);
        setInputText("");
        setIsTyping(true);
        setChatLeadError(null);
        if (!firstVisitorMsgAtRef.current) {
            firstVisitorMsgAtRef.current = Date.now();
        }
        let keepTypingForHumanReveal = false;

        try {
            const historyPayload = updatedHistory
                .filter((m) => m.id !== "welcome" && (m.role === "user" || m.role === "assistant"))
                .slice(-10)
                .map(({ role, content }) => ({ role, content }));

            const { data } = await axiosClient.post<ChatApiResponse>("/public/chat", {
                message: trimmed,
                history: historyPayload.slice(0, -1),
                courseSlug: activeCourseSlug || journeyCourse?.slug,
                courseTitle: activeCourseTitle || detectedCourse?.title || journeyCourse?.title,
                resourceTitle: activeResourceTitle,
                resourceType: activeResourceType,
                pagePath: pathname,
                sessionId: sessionIdRef.current || undefined,
                visitorName: chatName.trim() || visitorAuthUser?.name || undefined,
                visitorEmail: chatEmail.trim() || visitorAuthUser?.email || undefined,
                visitorPhone: chatPhone.trim() || visitorAuthUser?.phone || undefined,
            });

            if (data?.success && data.data) {
                const payload = data.data;
                if (payload.visitorMessageId) {
                    if (payload.visitorMessageId > lastServerMsgIdRef.current) {
                        lastServerMsgIdRef.current = payload.visitorMessageId;
                    }
                    setMessages((prev) =>
                        prev.map((m) =>
                            m.id === userMsg.id ? { ...m, serverId: payload.visitorMessageId! } : m
                        )
                    );
                }
                if (payload.sessionStatus) {
                    if (payload.sessionStatus === "human_active") {
                        keepTypingForHumanReveal = !humanRevealedRef.current;
                        applySessionFromServer({
                            id: sessionIdRef.current,
                            status: "human_active",
                            assignedAdminName: payload.assignedAdminName,
                            assignedAdminAvatar: payload.assignedAdminAvatar,
                        });
                    } else {
                        setSessionStatus(payload.sessionStatus);
                    }
                }
                if (payload.sessionStatus !== "human_active") {
                    if (payload.assignedAdminName !== undefined) {
                        setAssignedAdminName(payload.assignedAdminName || null);
                    }
                    if (payload.assignedAdminAvatar !== undefined) {
                        setAssignedAdminAvatar(payload.assignedAdminAvatar || null);
                    }
                }
                if (payload.reply) {
                    if (
                        payload.assistantMessageId &&
                        payload.assistantMessageId > lastServerMsgIdRef.current
                    ) {
                        lastServerMsgIdRef.current = payload.assistantMessageId;
                    }
                    setMessages((prev) => [
                        ...prev,
                        {
                            id: payload.assistantMessageId
                                ? `srv_${payload.assistantMessageId}`
                                : `a_${Date.now()}`,
                            serverId: payload.assistantMessageId || undefined,
                            role: payload.mode === "waiting_for_agent" ? "system" : "assistant",
                            content: payload.reply!,
                        },
                    ]);
                }
                if (isCoursePage && payload.mode !== "human_active") {
                    setQuickReplies(
                        isCourseModeChipMessage(trimmed)
                            ? COURSE_PAGE_MODE_WITH_ADVISOR_QUICK_REPLIES
                            : COURSE_PAGE_MODE_QUICK_REPLIES
                    );
                } else if (payload.quickReplies?.length && payload.mode !== "human_active") {
                    setQuickReplies(payload.quickReplies);
                }
                if (payload.detectedCourse) {
                    setDetectedCourse(payload.detectedCourse);
                }
                if (payload.askForLead && !chatLeadSubmitted && payload.mode !== "human_active") {
                    if (payload.leadPromptTitle) {
                        setLeadPromptTitle(payload.leadPromptTitle);
                    }
                    setShowLeadCard(true);
                }
            } else {
                throw new Error("Invalid chat response");
            }
        } catch (err: unknown) {
            const status = axios.isAxiosError(err) ? err.response?.status : undefined;
            const rawApiMsg = axios.isAxiosError<{ message?: string }>(err)
                ? err.response?.data?.message
                : undefined;

            const isRateLimit = status === 429 && rawApiMsg;
            const targetCourse = activeCourseTitle || detectedCourse?.title || journeyCourse?.title;
            let fallbackReply = "";

            if (isRateLimit) {
                fallbackReply = rawApiMsg;
            } else {
                const lower = trimmed.toLowerCase();
                const allCatalog = [...(courses || []), ...(masterPrograms || [])];
                const matchedFromCatalog = allCatalog.filter((c) =>
                    c.title.toLowerCase().includes(lower) ||
                    lower.split(/\s+/).some((w) => w.length >= 3 && c.title.toLowerCase().includes(w))
                );

                const courseModeChip = /^(self[-\s]?paced|live instructor[- ]led(?: courses)?)$/.test(lower);
                if (targetCourse && (courseModeChip || /fee|price|cost|discount|emi|batch|date|timing|schedule|syllabus|demo|trial/.test(lower))) {
                    if (courseModeChip || /fee|price|cost|discount|emi/.test(lower)) {
                        const wantsLive = /\blive\b/.test(lower) || /instructor/.test(lower);
                        const rawPrice = wantsLive
                            ? isCoursePage
                                ? courseDetail?.livePrice
                                : detectedCourse?.livePrice ?? journeyCourse?.livePrice
                            : isCoursePage
                              ? courseDetail?.price
                              : undefined;
                        const priceHint = rawPrice
                            ? `Today's offer${wantsLive ? " (Live)" : " (Self-Paced)"} — Actual ₹${rawPrice}.`
                            : "Share the course name and I will send today's offer price.";
                        fallbackReply = `For **${targetCourse}**: ${priceHint} Share your details below for a callback.`;
                    } else if (/batch|date|timing|schedule/.test(lower)) {
                        fallbackReply = `We run fresh weekday and weekend batches for **${targetCourse}** every week. Share your phone/email below and our coordinator will confirm the earliest slot.`;
                    } else {
                        fallbackReply = `**${targetCourse}** includes live mentor-led sessions, real-time projects, and 100% job assistance. Share your details below for the syllabus & a free demo!`;
                    }
                } else if (/corporate|team|company/.test(lower)) {
                    fallbackReply =
                        "We provide **Corporate & Team Training** with customized curriculum and flexible global schedules. Leave your contact info below for a tailored proposal.";
                } else if (/batch|date|timing|schedule/.test(lower)) {
                    fallbackReply =
                        "We launch new weekday & weekend live batches every week across IST, EST, and PST timezones. Share your details below to get the upcoming schedule for your course!";
                } else if (/explore|course|top|popular/.test(lower)) {
                    const topList = allCatalog
                        .slice(0, 3)
                        .map((c) => `• **${c.title}**`)
                        .join("\n");
                    fallbackReply = topList
                        ? `Here are popular programs at OnlineITGuru:\n${topList}\n\nShare your contact details below and an advisor will recommend the best fit!`
                        : "OnlineITGuru offers 500+ courses across Cloud, DevOps, AI/ML, Data Science, Cyber Security, Salesforce, and SAP. Type any topic or share your details below!";
                } else if (matchedFromCatalog.length > 0) {
                    const topMatch = matchedFromCatalog[0];
                    setDetectedCourse({ title: topMatch.title, slug: topMatch.slug, livePrice: topMatch.price });
                    fallbackReply = `We found **${topMatch.title}**! It includes live mentor-led training, real-time projects, and 100% job assistance. Share your contact details below for fees & upcoming batch dates.`;
                } else if (trimmed.length >= 2) {
                    setDetectedCourse({ title: trimmed });
                    fallbackReply = `Great choice! We offer expert-led **${trimmed}** training with live projects, certification guidance, and 100% job assistance. Share your details below for fees & batch timings!`;
                } else {
                    fallbackReply = `Our Academic Advisors are available 24x7 to help with course fees, batch timings, and syllabus details. Share your phone/email below or call **${SUPPORT_PHONE_DISPLAY}**.`;
                }
            }

            setMessages((prev) => [
                ...prev,
                {
                    id: `a_${Date.now()}`,
                    role: "assistant",
                    content: fallbackReply,
                },
            ]);
            if (isCoursePage) {
                setQuickReplies(
                    isCourseModeChipMessage(trimmed)
                        ? COURSE_PAGE_MODE_WITH_ADVISOR_QUICK_REPLIES
                        : COURSE_PAGE_MODE_QUICK_REPLIES
                );
            }
            if (!chatLeadSubmitted) {
                setLeadPromptTitle("Request a free advisor callback");
                setShowLeadCard(true);
            }
        } finally {
            if (!keepTypingForHumanReveal) {
                setIsTyping(false);
            }
        }
    };

    const handleChatSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        sendChatMessage(inputText);
    };

    const handleChatLeadSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setChatLeadError(null);
        if (!chatPhone.trim() || !chatEmail.trim()) return;

        const cleanName = chatName.trim() || chatEmail.split("@")[0] || "Learner";
        const userQuestions = messages
            .filter((m) => m.role === "user")
            .map((m) => m.content)
            .join(" | ");

        const spamCheck = validateChatSubmission({
            name: cleanName,
            message: userQuestions || "Chat advisor callback request",
            phone: chatPhone,
            email: chatEmail,
        });
        if (spamCheck.isSpam) {
            setChatLeadSubmitted(true);
            return;
        }

        setIsSubmittingLead(true);

        const pageCourse: DetectedCourse | null =
            isCoursePage && courseDetail?.title
                ? {
                      title: courseDetail.title,
                      slug: courseDetail.slug,
                      livePrice: courseDetail.livePrice,
                  }
                : null;

        // If the user explicitly enquired about a course in chat, prioritize it;
        // otherwise use the current course page or last explored course.
        const targetCourse = detectedCourse?.title
            ? detectedCourse
            : pageCourse || journeyCourse;

        const switchedCourseNote =
            detectedCourse?.title &&
            pageCourse?.title &&
            detectedCourse.title.toLowerCase() !== pageCourse.title.toLowerCase()
                ? `[Chat Requested Course: ${detectedCourse.title}] `
                : "";

        const finalMessage = `${switchedCourseNote}${buildContextPrefix(targetCourse)}${
            userQuestions
                ? `Chat Transcript: ${userQuestions}`
                : "Requested advisor callback via live chat"
        }`.slice(0, 4800);

        const courseName = targetCourse?.title || "";
        const livePriceVal = targetCourse?.livePrice
            ? Number(String(targetCourse.livePrice).replace(/[^0-9.]/g, ""))
            : undefined;
        const cleanPhone = formatCleanPhone(chatPhone, chatCountry);

        const res = await createEnquiry({
            name: cleanName,
            email: chatEmail.trim(),
            country: chatCountry.code,
            countryCode: chatCountry.prefix,
            phone: cleanPhone,
            message: finalMessage,
            source: "live_chat_strip",
            course: courseName || undefined,
            selfPaced: isCoursePage ? false : undefined,
            livePrice: Number.isFinite(livePriceVal) && livePriceVal ? livePriceVal : undefined,
        });

        setIsSubmittingLead(false);
        if (res.success) {
            setChatLeadSubmitted(true);
            setShowLeadCard(false);
            if (sessionIdRef.current) {
                axiosClient
                    .post("/public/chat/open", {
                        sessionId: sessionIdRef.current,
                        pagePath: pathname,
                        courseSlug: targetCourse?.slug,
                        courseTitle: courseName || undefined,
                        visitorName: cleanName,
                        visitorEmail: chatEmail.trim(),
                        visitorPhone: cleanPhone,
                    })
                    .catch(() => {});
            }
            setMessages((prev) => [
                ...prev,
                {
                    id: `a_done_${Date.now()}`,
                    role: "assistant",
                    content: `Thanks **${cleanName}**! Your details are saved and an Academic Advisor will reach out shortly at **${cleanPhone}** or via email.`,
                },
            ]);
            try {
                const { trackAppnerveEvent } = await import("@/lib/appnerve");
                trackAppnerveEvent("demo_book", 0, {
                    courseTitle: courseName,
                    email: chatEmail.trim(),
                });
            } catch {
                // Ignore tracking failures
            }
        } else {
            setChatLeadError(res.message || "Failed to submit details. Please try again.");
        }
    };

    const handleResetChat = () => {
        setChatLeadSubmitted(false);
        setShowLeadCard(false);
        setChatLeadError(null);
        setDetectedCourse(null);
        setSessionStatus("ai_active");
        setAssignedAdminName(null);
        setAssignedAdminAvatar(null);
        resetHumanReveal();
        lastServerMsgIdRef.current = 0;
        lastDetailsRequestRef.current = null;
        if (typeof window !== "undefined") {
            const newId = `chat_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
            sessionStorage.setItem("oit_chat_session_id", newId);
            sessionIdRef.current = newId;
        }
        setMessages([{ id: "welcome", role: "assistant", content: initialSetup.greeting }]);
        setQuickReplies(initialSetup.quickReplies);
        resetChatTimer();
        // Bump epoch so the open/poll effect rebinds to the new session id
        setChatEpoch((n) => n + 1);
    };

    const toggleQuery = () => {
        if (queryVisible) {
            setQueryOpen(false);
            return;
        }
        setQueryOpen(true);
        setLeftFront("query");
        resetCallbackTimer();
    };

    const toggleWhatsApp = () => {
        if (whatsappVisible) {
            setShowWhatsAppCard(false);
            return;
        }
        setShowWhatsAppCard(true);
        setLeftFront("whatsapp");
    };

    const closeQuery = () => {
        setQueryOpen(false);
    };

    const closeWhatsApp = () => {
        setShowWhatsAppCard(false);
    };

    const toggleChat = () => {
        setChatOpen((prev) => {
            const next = !prev;
            if (next) resetChatTimer();
            return next;
        });
    };

    const isStripVisible = true;

    const exploringLabel =
        activeCourseTitle ||
        activeResourceTitle ||
        null;

    return (
        <>
            {/* Popup 1: Original "Drop us a Query" Callback Form */}
            {queryVisible && (
                <div
                    className={`fixed ${
                        isStripVisible
                            ? "bottom-14 left-2 sm:left-6"
                            : "bottom-6 right-2 sm:right-6"
                    } z-[10001] w-[94vw] sm:w-[365px] max-w-[365px] bg-white rounded-2xl overflow-hidden shadow-[0_12px_44px_rgba(15,31,69,0.22)] border border-slate-200 flex flex-col font-inter max-h-[80vh] transition-all duration-300`}
                >
                    <div
                        onClick={closeQuery}
                        className="bg-gradient-to-r from-[#0f1f45] to-[#1a3270] px-5 py-3.5 flex items-center justify-between text-white cursor-pointer hover:opacity-95 transition-opacity shrink-0"
                    >
                        <div className="flex items-center gap-2.5">
                            <span className="font-bold text-base tracking-wide">
                                Drop us a Query
                            </span>
                            <span className="h-2.5 w-2.5 rounded-full bg-cyan-400 animate-pulse border border-white" />
                        </div>
                        <ChevronDown className="h-5 w-5 text-white/90" />
                    </div>

                    <div className="p-5 space-y-4 overflow-y-auto">
                        {exploringLabel && (
                            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-100 text-xs text-indigo-800">
                                <Compass className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                                <span className="truncate">
                                    Exploring:{" "}
                                    <strong className="font-bold">{exploringLabel}</strong>
                                </span>
                            </div>
                        )}

                        {!cbSubmitted ? (
                            <div className="space-y-4">
                                <div className="flex flex-col items-center text-center space-y-2.5">
                                    <div className="flex items-center -space-x-3">
                                        <div className="w-11 h-11 rounded-full border-2 border-white overflow-hidden shadow-sm bg-slate-100">
                                            <Image
                                                src="/image1.jpeg"
                                                alt="Support Agent 1"
                                                width={44}
                                                height={44}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="w-11 h-11 rounded-full border-2 border-white overflow-hidden shadow-sm bg-slate-100">
                                            <Image
                                                src="/image2.jpeg"
                                                alt="Support Agent 2"
                                                width={44}
                                                height={44}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                        <div className="w-11 h-11 rounded-full border-2 border-white overflow-hidden shadow-sm bg-slate-100">
                                            <Image
                                                src="/image4.jpeg"
                                                alt="Support Agent 3"
                                                width={44}
                                                height={44}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="p-1.5 bg-blue-50 text-blue-600 rounded-lg">
                                            <Phone className="h-4 w-4" />
                                        </div>
                                        <div className="text-left">
                                            <div className="font-extrabold text-[#1a3270] text-sm leading-none">
                                                {SUPPORT_PHONE_DISPLAY}
                                            </div>
                                            <div className="text-[11px] font-bold text-slate-500 mt-1">
                                                Available 24x7 for your queries
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <form onSubmit={handleCallbackSubmit} className="space-y-3">
                                    <CallbackHoneypotInput />

                                    <input
                                        type="text"
                                        value={cbName}
                                        onChange={(e) => setCbName(e.target.value)}
                                        placeholder="Your Name"
                                        className="w-full text-sm px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 transition-colors text-slate-800 placeholder:text-slate-400"
                                    />

                                    <textarea
                                        required
                                        value={cbQuery}
                                        onChange={(e) => setCbQuery(e.target.value)}
                                        placeholder="Type your query here*"
                                        rows={2}
                                        className="w-full text-sm p-3 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 transition-colors resize-none placeholder:text-slate-400 text-slate-800"
                                    />

                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-slate-500">
                                            Phone Number
                                        </label>
                                        <div className="flex gap-2 items-center">
                                            <div className="relative border border-slate-200 rounded-xl px-2.5 py-2.5 bg-slate-50 text-slate-700 flex items-center justify-between w-24 shrink-0">
                                                <select
                                                    value={cbCountry.code}
                                                    onChange={(e) => {
                                                        const c = countryCodes.find(
                                                            (item) => item.code === e.target.value
                                                        );
                                                        if (c) setCbCountry(c);
                                                    }}
                                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                                >
                                                    {countryCodes.map((c) => (
                                                        <option key={c.code} value={c.code}>
                                                            {c.name} ({c.prefix})
                                                        </option>
                                                    ))}
                                                </select>
                                                <span className="text-xs font-bold">
                                                    {cbCountry.code}
                                                </span>
                                                <span className="text-xs font-bold text-slate-500">
                                                    {cbCountry.prefix}
                                                </span>
                                            </div>

                                            <input
                                                type="tel"
                                                required
                                                value={cbPhone}
                                                onChange={(e) => setCbPhone(e.target.value)}
                                                placeholder="Enter Phone Number"
                                                className="flex-1 min-w-0 text-sm p-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 transition-colors text-slate-800"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-1">
                                        <label className="text-xs font-bold text-slate-500">
                                            Email Id
                                        </label>
                                        <input
                                            type="email"
                                            required
                                            value={cbEmail}
                                            onChange={(e) => setCbEmail(e.target.value)}
                                            placeholder="Enter Email Address"
                                            className="w-full text-sm px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 transition-colors text-slate-800 placeholder:text-slate-400"
                                        />
                                    </div>

                                    {cbError && (
                                        <p className="text-xs text-red-600 font-medium">
                                            {cbError}
                                        </p>
                                    )}

                                    <button
                                        type="submit"
                                        disabled={cbSubmitting}
                                        className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold text-xs sm:text-sm py-3 px-4 rounded-xl shadow-lg shadow-indigo-500/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                                    >
                                        {cbSubmitting ? (
                                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        ) : (
                                            <>
                                                <span className="whitespace-nowrap">
                                                    SUBMIT QUERY
                                                </span>
                                                <Send className="h-4 w-4 shrink-0" />
                                            </>
                                        )}
                                    </button>
                                </form>
                            </div>
                        ) : (
                            <div className="text-center space-y-4 py-5">
                                <div className="mx-auto w-14 h-14 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-500 shadow-inner">
                                    <CheckCircle2 className="w-8 h-8" />
                                </div>
                                <div className="space-y-2">
                                    <h3 className="text-lg font-extrabold text-slate-900">
                                        Query Received!
                                    </h3>
                                    <p className="text-sm text-slate-500 leading-relaxed px-2">
                                        Thank you! An Academic Advisor will contact you shortly at{" "}
                                        <strong className="text-slate-700 font-bold">
                                            {cbCountry.prefix} {cbPhone}
                                        </strong>{" "}
                                        or via email.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setCbSubmitted(false);
                                        setCbQuery("");
                                        setCbError(null);
                                        closeQuery();
                                    }}
                                    className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                                >
                                    Done
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Popup 2: Live Chat Learning Consultant */}
            {chatOpen && (
                <div className="fixed bottom-14 right-2 sm:right-6 z-[9999] w-[94vw] sm:w-[385px] max-w-[385px] bg-white rounded-2xl overflow-hidden shadow-[0_12px_44px_rgba(15,31,69,0.22)] border border-slate-200 flex flex-col font-inter max-h-[80vh]">
                    <div className="bg-gradient-to-r from-[#0f1f45] to-[#1a3270] px-4 py-3.5 flex items-center justify-between text-white shrink-0">
                        <div className="flex items-center gap-3">
                            <div className="flex items-center -space-x-2">
                                {sessionStatus === "human_active" ? (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img
                                        src={
                                            assignedAdminAvatar ||
                                            advisorAvatars[0]?.avatar ||
                                            "/image1.jpeg"
                                        }
                                        alt={assignedAdminName || "Advisor"}
                                        className="w-9 h-9 rounded-full border-2 border-white object-cover bg-slate-100 ring-2 ring-emerald-400/40"
                                        onError={(e) => {
                                            const el = e.currentTarget;
                                            if (el.dataset.fallback === "1") return;
                                            el.dataset.fallback = "1";
                                            el.src = "/image1.jpeg";
                                        }}
                                    />
                                ) : (
                                    (advisorAvatars.length > 0
                                        ? advisorAvatars
                                        : [
                                              { name: "Learning Consultant", avatar: "/image1.jpeg" },
                                              { name: "Academic Advisor", avatar: "/image2.jpeg" },
                                          ]
                                    ).map((advisor, idx) => (
                                        <Image
                                            key={`${advisor.name}-${idx}`}
                                            src={advisor.avatar || "/image1.jpeg"}
                                            alt={advisor.name}
                                            width={32}
                                            height={32}
                                            unoptimized={Boolean(
                                                advisor.avatar && advisor.avatar.startsWith("http")
                                            )}
                                            className="w-8 h-8 rounded-full border-2 border-white object-cover bg-slate-100"
                                        />
                                    ))
                                )}
                            </div>
                            <div>
                                <div className="flex items-center gap-1.5">
                                    <span className="font-bold text-sm tracking-wide">
                                        {sessionStatus === "human_active"
                                            ? assignedAdminName || "Advisor"
                                            : "Learning Consultant"}
                                    </span>
                                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                                    {sessionStatus === "human_active" && (
                                        <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/25 text-emerald-200 border border-emerald-400/30">
                                            Live
                                        </span>
                                    )}
                                </div>
                                <div className="text-[11px] text-blue-100/90 flex items-center gap-1">
                                    <Phone className="h-3 w-3" />
                                    <span>
                                        {sessionStatus === "human_active"
                                            ? "Learning Consultant"
                                            : `${SUPPORT_PHONE_DISPLAY} • 24x7`}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={handleResetChat}
                                title="Start new chat"
                                aria-label="Start new chat"
                                className="p-1.5 rounded-lg hover:bg-white/15 text-white/85 hover:text-white transition-colors cursor-pointer"
                            >
                                <RotateCcw className="h-4 w-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setChatOpen(false)}
                                title="Minimize chat"
                                aria-label="Minimize chat"
                                className="p-1.5 rounded-lg hover:bg-white/15 text-white/90 hover:text-white transition-colors cursor-pointer"
                            >
                                <ChevronDown className="h-4 w-4" />
                            </button>
                        </div>
                    </div>

                    {exploringLabel && (
                        <div className="px-4 py-2 bg-indigo-50/90 border-b border-indigo-100 flex items-center gap-2 text-[11px] text-indigo-800 shrink-0">
                            <Compass className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                            <span className="truncate">
                                Exploring: <strong className="font-bold">{exploringLabel}</strong>
                            </span>
                        </div>
                    )}

                    <div className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3 bg-slate-50/70 min-h-[240px] max-h-[360px]">
                        {messages.map((msg) => {
                            if (msg.role === "system") {
                                return (
                                    <div key={msg.id} className="flex justify-center">
                                        <span className="text-[11px] font-medium text-slate-500 bg-slate-200/80 px-3 py-1 rounded-full text-center">
                                            {msg.content}
                                        </span>
                                    </div>
                                );
                            }

                            return (
                                <div
                                    key={msg.id}
                                    className={`flex flex-col ${
                                        msg.role === "user" ? "items-end" : "items-start"
                                    }`}
                                >
                                    {msg.role === "agent" && (
                                        <span className="text-[10px] font-semibold text-emerald-700 mb-0.5 px-1">
                                            {msg.senderName || assignedAdminName || "Advisor"} • Live
                                        </span>
                                    )}
                                    <div
                                        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs ${
                                            msg.role === "user"
                                                ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-br-sm"
                                                : msg.role === "agent"
                                                  ? "bg-emerald-50 text-slate-800 border border-emerald-200 rounded-bl-sm"
                                                  : "bg-white text-slate-700 border border-slate-200/80 rounded-bl-sm"
                                        }`}
                                    >
                                        {msg.role === "user"
                                            ? msg.content
                                            : renderFormattedText(msg.content)}
                                    </div>
                                </div>
                            );
                        })}

                        {isTyping && (
                            <div className="flex justify-start">
                                <div className="bg-white border border-slate-200/80 rounded-2xl rounded-bl-sm px-3.5 py-2.5 flex items-center gap-1.5">
                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.3s]" />
                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.15s]" />
                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                                </div>
                            </div>
                        )}

                        {!isTyping &&
                            !chatLeadSubmitted &&
                            sessionStatus !== "human_active" &&
                            sessionStatus !== "closed" &&
                            quickReplies.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {quickReplies.map((chip) => (
                                    <button
                                        key={chip}
                                        type="button"
                                        onClick={() => sendChatMessage(chip)}
                                        className="text-xs font-medium px-3 py-1.5 rounded-full bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50 hover:border-indigo-300 transition-colors cursor-pointer shadow-2xs"
                                    >
                                        {chip}
                                    </button>
                                ))}
                            </div>
                        )}

                        {showLeadCard && !chatLeadSubmitted && (
                            <form
                                onSubmit={handleChatLeadSubmit}
                                className="bg-white border border-indigo-100 rounded-xl p-3.5 shadow-sm space-y-2.5 mt-2"
                            >
                                <ChatHoneypotInput />
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#1a3270]">
                                        <Sparkles className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                                        <span>{leadPromptTitle}</span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setShowLeadCard(false)}
                                        className="text-[11px] text-slate-400 hover:text-slate-600 cursor-pointer"
                                    >
                                        Later
                                    </button>
                                </div>

                                <input
                                    type="text"
                                    value={chatName}
                                    onChange={(e) => setChatName(e.target.value)}
                                    placeholder="Your Name (optional)"
                                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 text-slate-800 placeholder:text-slate-400"
                                />

                                <div className="flex gap-1.5 items-center">
                                    <div className="relative border border-slate-200 rounded-lg px-2 py-2 bg-slate-50 text-slate-700 flex items-center justify-between w-20 shrink-0">
                                        <select
                                            value={chatCountry.code}
                                            onChange={(e) => {
                                                const country = countryCodes.find(
                                                    (c) => c.code === e.target.value
                                                );
                                                if (country) setChatCountry(country);
                                            }}
                                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                        >
                                            {countryCodes.map((c) => (
                                                <option key={c.code} value={c.code}>
                                                    {c.name} ({c.prefix})
                                                </option>
                                            ))}
                                        </select>
                                        <span className="text-[11px] font-bold">
                                            {chatCountry.code}
                                        </span>
                                        <span className="text-[11px] font-bold text-slate-500">
                                            {chatCountry.prefix}
                                        </span>
                                    </div>

                                    <input
                                        type="tel"
                                        required
                                        value={chatPhone}
                                        onChange={(e) => setChatPhone(e.target.value)}
                                        placeholder="Phone / WhatsApp*"
                                        className="flex-1 min-w-0 text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 text-slate-800 placeholder:text-slate-400"
                                    />
                                </div>

                                <input
                                    type="email"
                                    required
                                    value={chatEmail}
                                    onChange={(e) => setChatEmail(e.target.value)}
                                    placeholder="Email Address*"
                                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500 text-slate-800 placeholder:text-slate-400"
                                />

                                {chatLeadError && (
                                    <p className="text-[11px] text-red-600 font-medium">
                                        {chatLeadError}
                                    </p>
                                )}

                                <button
                                    type="submit"
                                    disabled={isSubmittingLead}
                                    className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-bold text-xs py-2.5 px-3 rounded-lg shadow-sm transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                                >
                                    {isSubmittingLead ? (
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                    ) : (
                                        <>
                                            <span>Request Free Callback / Syllabus</span>
                                            <Send className="h-3.5 w-3.5" />
                                        </>
                                    )}
                                </button>
                            </form>
                        )}

                        {chatLeadSubmitted && (
                            <div className="bg-emerald-50/90 border border-emerald-200 rounded-xl p-3.5 space-y-2.5">
                                <div className="flex items-center gap-2 text-emerald-800 font-bold text-xs">
                                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                                    <span>Callback Request Confirmed!</span>
                                </div>
                            </div>
                        )}

                        <div ref={messagesEndRef} />
                    </div>

                    <div className="border-t border-slate-200 bg-white px-3 py-2.5 shrink-0 space-y-2">
                        {sessionStatus === "closed" ? (
                            <button
                                type="button"
                                onClick={handleResetChat}
                                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-xs"
                            >
                                <RotateCcw className="h-4 w-4" />
                                <span>Start New Chat</span>
                            </button>
                        ) : (
                            <form onSubmit={handleChatSubmit} className="flex items-center gap-2">
                                <input
                                    type="text"
                                    value={inputText}
                                    onChange={(e) => setInputText(e.target.value)}
                                    placeholder="Ask about fees, batches, syllabus..."
                                    disabled={isTyping}
                                    className="flex-1 text-xs sm:text-sm px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500 text-slate-800 placeholder:text-slate-400"
                                />
                                <button
                                    type="submit"
                                    disabled={!inputText.trim() || isTyping}
                                    aria-label="Send message"
                                    className="p-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700 text-white disabled:opacity-40 transition-all cursor-pointer shrink-0"
                                >
                                    <Send className="h-4 w-4" />
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            )}

            {whatsappVisible && (
                <div
                    className={`fixed z-[10000] w-[min(calc(100vw-1rem),300px)] overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-[0_12px_44px_rgba(15,31,69,0.22)] font-inter ${
                        chatOpen
                            ? "left-2 top-20 sm:left-6 sm:top-auto sm:bottom-16"
                            : "left-2 bottom-14 sm:left-6"
                    }`}
                >
                    <div className="flex items-center justify-between bg-[#075E54] px-3.5 py-3 text-white">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <span className="flex h-9 items-center rounded-md bg-black px-1.5 shrink-0 overflow-hidden">
                                <Image
                                    src="/New.png"
                                    alt="OnlineITGuru"
                                    width={140}
                                    height={36}
                                    className="h-7 w-auto object-contain"
                                />
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={closeWhatsApp}
                            className="rounded-full p-1 text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
                            aria-label="Close WhatsApp chat"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>
                    <div className="bg-[#ECE5DD] px-3 py-3">
                        <div className="max-w-[92%] rounded-xl rounded-tl-sm bg-white px-3 py-2 text-sm leading-relaxed text-slate-800 shadow-xs">
                            {WHATSAPP_CARD_MESSAGE}
                        </div>
                    </div>
                    <div className="bg-white p-3">
                        <a
                            href={WHATSAPP_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] text-sm font-semibold text-white hover:bg-[#1ebe5d]"
                        >
                            <WhatsAppIcon className="h-4 w-4" />
                            Chat with us
                        </a>
                    </div>
                </div>
            )}

            {/* Fixed Bottom Utility Strip (always visible, styled to match brand purple-to-blue palette) */}
            <div className="fixed bottom-0 inset-x-0 z-[9998] h-12 bg-white border-t border-indigo-100 shadow-[0_-4px_24px_rgba(79,70,229,0.12)] font-inter">
                <div className="max-w-7xl mx-auto h-full flex items-stretch justify-between px-2 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-1 sm:gap-3 min-w-0 overflow-x-auto">
                        <button
                            type="button"
                            onClick={toggleQuery}
                            className={`flex items-center gap-1.5 sm:gap-2.5 h-full px-1 sm:px-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                                queryVisible
                                    ? "text-purple-700"
                                    : "text-slate-800 hover:text-purple-700"
                            }`}
                        >
                            <span className="w-7 h-7 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                                <Phone className="h-3.5 w-3.5" />
                            </span>
                            <span className="whitespace-nowrap">
                                <span className="sm:hidden">Query</span>
                                <span className="hidden sm:inline">Drop us a Query</span>
                            </span>
                        </button>

                        <a
                            href={SUPPORT_PHONE_TEL}
                            className="flex items-center gap-1.5 sm:gap-2.5 text-xs sm:text-sm font-medium text-slate-800 hover:text-purple-700 transition-colors px-1 sm:px-2"
                        >
                            <span className="w-7 h-7 rounded-full bg-gradient-to-r from-purple-600 to-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                                <PhoneCall className="h-3.5 w-3.5" />
                            </span>
                            <span className="whitespace-nowrap">
                                <span className="hidden md:inline">Call us on </span>
                                <span className="font-semibold">{SUPPORT_PHONE_DISPLAY}</span>
                            </span>
                        </a>

                        <button
                            type="button"
                            onClick={toggleWhatsApp}
                            className={`flex items-center gap-1.5 sm:gap-2.5 text-xs sm:text-sm font-semibold transition-colors px-1 sm:px-2 cursor-pointer ${
                                whatsappVisible
                                    ? "text-emerald-700"
                                    : "text-slate-800 hover:text-emerald-600"
                            }`}
                            title="WhatsApp support"
                        >
                            <span className="w-7 h-7 rounded-full bg-[#25D366] text-white flex items-center justify-center shrink-0 shadow-xs">
                                <WhatsAppIcon className="h-3.5 w-3.5" />
                            </span>
                            <span className="whitespace-nowrap hidden sm:inline">WhatsApp</span>
                        </button>
                    </div>

                    <button
                        type="button"
                        onClick={toggleChat}
                        className={`h-12 self-stretch px-4 sm:px-6 lg:px-4 flex items-center justify-center gap-2.5 font-semibold text-xs sm:text-sm text-white transition-all cursor-pointer shrink-0 bg-gradient-to-r lg:w-[calc((100%-9rem)/4)] ${
                            chatOpen
                                ? "from-purple-700 to-blue-700"
                                : "from-purple-600 to-blue-600 hover:from-purple-700 hover:to-blue-700"
                        }`}
                    >
                        <span className="w-7 h-7 rounded-full bg-white text-purple-600 flex items-center justify-center shrink-0 shadow-xs">
                            <MessageSquare className="h-3.5 w-3.5" />
                        </span>
                        <span className="whitespace-nowrap">Live Chat</span>
                    </button>
                </div>
            </div>
        </>
    );
}
