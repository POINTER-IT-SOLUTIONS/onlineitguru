"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Navbar from "./Navbar";
import Footer from "./Footer";
import QueryWidget from "./QueryWidget";
import GlobalAnnouncementBar from "./GlobalAnnouncementBar";
import { useAuthStore, isJwtExpired } from "@/store/auth-store";
import { useHomeStore } from "@/store/homeStore";
import { captureUtmContext, inferPageType, recordPageVisit } from "@/lib/page-tracker";

export default function AppWrapper({
    children,
    isBannerDismissed
}: {
    children: React.ReactNode;
    isBannerDismissed: boolean;
}) {
    const pathname = usePathname();
    const courseDetail = useHomeStore((s) => s.courseDetail);
    const activeResource = useHomeStore((s) => s.activeResource);

    useEffect(() => {
        captureUtmContext();
    }, []);

    useEffect(() => {
        if (typeof window === "undefined") return;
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

        const rawDocTitle =
            typeof document !== "undefined" && document.title
                ? document.title.split("|")[0].trim()
                : "";

        recordPageVisit({
            path: pathname,
            title: isCoursePage
                ? courseDetail?.title || rawDocTitle
                : isResourcePage
                  ? activeResource?.title || rawDocTitle
                  : rawDocTitle || pathname,
            pageType: isCoursePage
                ? "course"
                : isResourcePage &&
                    (activeResource?.type === "blog" ||
                        activeResource?.type === "tutorial" ||
                        activeResource?.type === "interview-question")
                  ? activeResource.type
                  : inferPageType(pathname),
            courseTitle: isCoursePage ? courseDetail?.title : undefined,
            courseSlug: isCoursePage ? courseDetail?.slug : undefined,
            livePrice: isCoursePage ? courseDetail?.livePrice : undefined,
        });
    }, [pathname, courseDetail, activeResource]);

    // Validate session once on load (skip auth pages to avoid race clearing a fresh login)
    useEffect(() => {
        if (typeof window === "undefined") return;
        const path = window.location.pathname || "";
        const onAuthPage =
            path.startsWith("/login") ||
            path.startsWith("/signup") ||
            path.startsWith("/admin-login") ||
            path.startsWith("/forgot-password");
        // Admin layout owns its own token bootstrap (avoids competing /auth/me clears)
        const onAdminApp = path === "/admin" || path.startsWith("/admin/");
        if (onAuthPage || onAdminApp) return;

        const checkAuth = async () => {
            const tokenKey = process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY ?? "oit_auth_token";
            const token = localStorage.getItem(tokenKey);
            const { user, logout, loginWithToken } = useAuthStore.getState();

            if (token) {
                if (isJwtExpired(token)) {
                    console.warn("[AppWrapper] Token expired. Logging out.");
                    logout();
                } else {
                    console.log("[AppWrapper] Verifying token and refreshing profile on app load...");
                    await loginWithToken(token);
                }
            } else if (user) {
                console.warn("[AppWrapper] No token found but cached user exists. Logging out.");
                logout();
            }
        };

        checkAuth();
    }, []);

    useEffect(() => {
        if (typeof window !== "undefined") {
            const urlParams = new URLSearchParams(window.location.search);
            const clickId = urlParams.get("clickid") || urlParams.get("click_id");
            if (clickId) {
                localStorage.setItem("appnerve_click_id", clickId);

                const pathClean = window.location.pathname.replace(/^\/p\//, "").replace(/^\//, "");
                const dynamicCourseId = pathClean || "home";
                const dynamicCourseTitle = typeof document !== "undefined" && document.title ? document.title.split("|")[0].trim() : dynamicCourseId;

                const trackingData: Record<string, string> = {
                    clickid: clickId,
                    courseId: dynamicCourseId,
                    courseTitle: dynamicCourseTitle
                };
                const trackingKeys = [
                    "impressionid", "appname", "appid", "bundle", "domain",
                    "source_id", "channel_id", "subid1", "subid2", "subid3",
                    "subid4", "subid5", "subid6", "subid7", "idfa", "ifa", "sale_amount"
                ];
                trackingKeys.forEach((key) => {
                    const val = urlParams.get(key);
                    if (val) trackingData[key] = val;
                });
                localStorage.setItem("appnerve_tracking_data", JSON.stringify(trackingData));
            }
            if (urlParams.get("showOffer") === "true" || urlParams.get("clearDismiss") === "true") {
                document.cookie = "dismiss_global_offer=; path=/; expires=Thu, 01 Jan 1970 00:00:00 UTC;";
                window.location.reload();
            }
        }
    }, []);

    // Check if current path is admin-related
    const isAdminPath = pathname.startsWith("/admin");
    const isAuthPath = pathname.startsWith("/login") || pathname.startsWith("/signup") || pathname.startsWith("/admin-login");
    const isCheckoutPath = pathname === "/enroll";

    return (
        <>
            {!isAdminPath && !isAuthPath && (
                <div id="fixed-header-bar" className="fixed top-0 left-0 right-0 z-50 flex flex-col">
                    {!isCheckoutPath && !isBannerDismissed && <GlobalAnnouncementBar />}
                    <Navbar />
                </div>
            )}
            <main>{children}</main>
            {!isAdminPath && !isCheckoutPath && <QueryWidget />}
            {!isAdminPath && !isAuthPath && (
                <div className={!isCheckoutPath ? "pb-12" : undefined}>
                    <Footer />
                </div>
            )}
        </>
    );
}
