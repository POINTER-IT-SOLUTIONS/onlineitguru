"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Navbar from "./Navbar";
import Footer from "./Footer";
import QueryWidget from "./QueryWidget";
import GlobalAnnouncementBar from "./GlobalAnnouncementBar";
import { useAuthStore, isJwtExpired } from "@/store/auth-store";

export default function AppWrapper({
    children,
    isBannerDismissed
}: {
    children: React.ReactNode;
    isBannerDismissed: boolean;
}) {
    const pathname = usePathname();

    // Validate session on application load
    useEffect(() => {
        const checkAuth = async () => {
            const tokenKey = process.env.NEXT_PUBLIC_AUTH_TOKEN_KEY ?? 'oit_auth_token';
            const token = typeof window !== 'undefined' ? localStorage.getItem(tokenKey) : null;
            const { user, logout, loginWithToken } = useAuthStore.getState();

            if (token) {
                if (isJwtExpired(token)) {
                    console.warn("[AppWrapper] Token expired. Logging out.");
                    logout();
                } else {
                    // Token is valid, verify it with backend and refresh profile
                    console.log("[AppWrapper] Verifying token and refreshing profile on app load...");
                    await loginWithToken(token);
                }
            } else if (user) {
                // If there's a cached user but no token, clear the user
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
            {!isAdminPath && !isAuthPath && <Footer />}
        </>
    );
}
