/**
 * Unified Analytics & Tracking System
 * Handles Appnerve Postbacks & Google DoubleClick Floodlight Tracking
 */

export interface CourseTrackingConfig {
    postbackId: string;
    secret: string;
    doubleClickCat: Record<string, string>;
}

export const COURSE_TRACKING_MAP: Record<string, CourseTrackingConfig> = {
    // 1. Agentic AI
    "agentic-ai-certification-course": {
        postbackId: "82394440",
        secret: "27f3e1b0-8598-4b6e-a576-b21298433819",
        doubleClickCat: {
            course_view: "agent0",
            signup: "agent00",
            enrollment_started: "agent006",
            payment_initiated: "agent000",
            payment_success: "agent001",
            bookademo: "agent002",
            getintouch: "agent003",
            getcertified: "agent004",
            requestfreedemo: "agent005",
        }
    },
    "agentic-ai": {
        postbackId: "82394440",
        secret: "27f3e1b0-8598-4b6e-a576-b21298433819",
        doubleClickCat: {
            course_view: "agent0",
            signup: "agent00",
            enrollment_started: "agent006",
            payment_initiated: "agent000",
            payment_success: "agent001",
            bookademo: "agent002",
            getintouch: "agent003",
            getcertified: "agent004",
            requestfreedemo: "agent005",
        }
    },
    // 2. Generative AI
    "generative-ai-course": {
        postbackId: "14677503",
        secret: "97769d40-a0b9-4fa7-bc49-7bb0ed654c46",
        doubleClickCat: {
            course_view: "gener0",
            signup: "gener00",
            enrollment_started: "gener000",
            payment_initiated: "gener001",
            payment_success: "gener002",
            bookademo: "gener003",
            getintouch: "gener004",
            getcertified: "gener005",
            requestfreedemo: "gener006",
        }
    },
    "generative-ai": {
        postbackId: "14677503",
        secret: "97769d40-a0b9-4fa7-bc49-7bb0ed654c46",
        doubleClickCat: {
            course_view: "gener0",
            signup: "gener00",
            enrollment_started: "gener000",
            payment_initiated: "gener001",
            payment_success: "gener002",
            bookademo: "gener003",
            getintouch: "gener004",
            getcertified: "gener005",
            requestfreedemo: "gener006",
        }
    },
    // 3. AI & Machine Learning
    "online-ai-ml-course": {
        postbackId: "61158263",
        secret: "c90c5257-f97e-43f9-947e-55065ce08183",
        doubleClickCat: {
            course_view: "aiml_0",
            signup: "aiml_00",
            enrollment_started: "aiml_000",
            payment_initiated: "aiml_001",
            payment_success: "aiml_005",
            bookademo: "aiml_002",
            getintouch: "aiml_003",
            getcertified: "aiml_004",
            requestfreedemo: "aiml_006",
        }
    },
    "ai-machine-learning": {
        postbackId: "61158263",
        secret: "c90c5257-f97e-43f9-947e-55065ce08183",
        doubleClickCat: {
            course_view: "aiml_0",
            signup: "aiml_00",
            enrollment_started: "aiml_000",
            payment_initiated: "aiml_001",
            payment_success: "aiml_005",
            bookademo: "aiml_002",
            getintouch: "aiml_003",
            getcertified: "aiml_004",
            requestfreedemo: "aiml_006",
        }
    },
    // 4. Data Analyst
    "data-analyst-course": {
        postbackId: "70684131",
        secret: "82a38347-4afb-4dbe-b261-82b0dc83227f",
        doubleClickCat: {
            course_view: "da_pa0",
            signup: "da_si0",
            enrollment_started: "da_en0",
            payment_initiated: "da_pa00",
            payment_success: "da_pa000",
            bookademo: "da_bo0",
            getintouch: "da_ge0",
            getcertified: "da_ge00",
            requestfreedemo: "da_re0",
        }
    },
    // 5. Workday HCM
    "workday-training": {
        postbackId: "66485621",
        secret: "7337161f-300b-40df-b744-afb9924fb6d8",
        doubleClickCat: {}
    },
    // 6. ServiceNow
    "servicenow-online-training.html": {
        postbackId: "96567695",
        secret: "72b48665-1d20-4ace-8a12-dd8c312805cd",
        doubleClickCat: {}
    },
    // 7. DevOps Engineer
    "devops-course": {
        postbackId: "20975956",
        secret: "9f92afd7-60af-4314-9750-8b45f29e7b49",
        doubleClickCat: {}
    },
    // 8. Azure DevOps
    "azure-devops-course": {
        postbackId: "32876537",
        secret: "9db461d8-bf79-420e-9ee3-59ca6f84e736",
        doubleClickCat: {}
    },
    // 9. Cyber Security
    "cyber-security-course": {
        postbackId: "53699147",
        secret: "08594733-9fbc-4019-9705-9f1c01dd0f63",
        doubleClickCat: {}
    }
};

export function findTrackingConfig(slugOrTitle?: string): CourseTrackingConfig {
    const defaultConfig: CourseTrackingConfig = {
        postbackId: process.env.NEXT_PUBLIC_APPNERVE_POSTBACK_ID || "82394440",
        secret: process.env.NEXT_PUBLIC_APPNERVE_SECRET || "27f3e1b0-8598-4b6e-a576-b21298433819",
        doubleClickCat: {}
    };

    if (!slugOrTitle) return defaultConfig;
    const key = slugOrTitle.toLowerCase().trim();

    if (COURSE_TRACKING_MAP[key]) return COURSE_TRACKING_MAP[key];

    // Search by partial match on title or slug
    const matchedKey = Object.keys(COURSE_TRACKING_MAP).find(k =>
        key.includes(k) || k.includes(key) ||
        (key.includes("agentic") && k.includes("agentic")) ||
        (key.includes("generative") && k.includes("generative")) ||
        (key.includes("machine learning") && k.includes("ai-ml")) ||
        (key.includes("data analyst") && k.includes("data-analyst")) ||
        (key.includes("workday") && k.includes("workday")) ||
        (key.includes("servicenow") && k.includes("servicenow")) ||
        (key.includes("devops") && k.includes("devops")) ||
        (key.includes("azure") && k.includes("azure")) ||
        (key.includes("cyber") && k.includes("cyber"))
    );

    return matchedKey ? COURSE_TRACKING_MAP[matchedKey] : defaultConfig;
}

export function trackEvent(
    eventName: string = "lead",
    value: number = 0,
    extra: { courseTitle?: string; courseId?: string; slug?: string; email?: string } = {}
) {
    if (typeof window === "undefined") return;

    try {
        const getCookie = (name: string) => {
            const val = `; ${document.cookie}`;
            const parts = val.split(`; ${name}=`);
            if (parts.length === 2) return decodeURIComponent(parts.pop()?.split(";").shift() || "");
            return null;
        };

        const clickId = localStorage.getItem("appnerve_click_id") || getCookie("appnerve_click_id");
        const trackingDataStr = localStorage.getItem("appnerve_tracking_data") || getCookie("appnerve_tracking_data");
        let tracking: Record<string, string> = {};
        if (trackingDataStr) {
            try { tracking = JSON.parse(trackingDataStr); } catch { }
        }

        const rawSlug = extra.slug || extra.courseId || tracking.slug || window.location.pathname.replace(/^\/p\//, "").replace(/^\//, "");
        const rawTitle = extra.courseTitle || tracking.courseTitle || (document.title ? document.title.split("|")[0].trim() : "onlineitguru");
        const userEmail = extra.email || tracking.email || "";

        const config = findTrackingConfig(rawSlug || rawTitle);

        // 1. Appnerve Postback Ping (if clickId exists)
        if (clickId) {
            const pageUrl = encodeURIComponent(window.location.href);
            const courseTitleEnc = encodeURIComponent(rawTitle);
            const courseIdEnc = encodeURIComponent(rawSlug);
            const emailEnc = encodeURIComponent(userEmail);

            const postbackUrl = `https://exchange.appnerve.net/postback/${config.postbackId}?secret=${config.secret}&event=${eventName}&value=${value}&clickid=${clickId}&domain=onlineitguru.com&subid1=${courseTitleEnc}&subid2=${courseIdEnc}&subid3=${emailEnc}&subid4=${pageUrl}&subid5=success&sale_amount=${value}`;

            if (process.env.NODE_ENV !== "production") {
                console.log(`[Tracker 🚀 Appnerve] Firing "${eventName}" for ${rawSlug}:`, postbackUrl);
            }
            const img = new Image();
            img.src = postbackUrl;
        } else {
            if (process.env.NODE_ENV !== "production") {
                console.log(`[Tracker ℹ️ Appnerve] Event "${eventName}" triggered (No clickid stored for organic user).`);
            }
        }

        // 2. Google DoubleClick Floodlight / Activity Tag Pixel
        const resolvedEventName = eventName === "demo_book" ? "bookademo" : eventName;
        const doubleClickCat = config.doubleClickCat[resolvedEventName] || config.doubleClickCat[eventName];
        if (doubleClickCat) {
            const ord = Math.floor(Math.random() * 10000000000000);
            const doubleClickUrl = `https://ad.doubleclick.net/ddm/activity/src=17268197;type=invmedia;cat=${doubleClickCat};dc_lat=;dc_rdid=;tag_for_child_directed_treatment=;tfua=;npa=;gdpr=\${GDPR};gdpr_consent=\${GDPR_CONSENT_755};ord=${ord}?`;

            if (process.env.NODE_ENV !== "production") {
                console.log(`[Tracker 🎯 DoubleClick] Firing "${eventName}" (cat=${doubleClickCat}) for ${rawSlug}:`, doubleClickUrl);
            }
            const dcImg = new Image();
            dcImg.src = doubleClickUrl;
        }
    } catch (e) {
        console.error("[Tracker] Event tracking error:", e);
    }
}
