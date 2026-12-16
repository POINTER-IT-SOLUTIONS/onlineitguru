"use client";

export type TrackedPageType =
  | "course"
  | "blog"
  | "tutorial"
  | "interview-question"
  | "corporate"
  | "home"
  | "category"
  | "other";

export interface ExploredPageEntry {
  path: string;
  title: string;
  pageType: TrackedPageType;
  courseTitle?: string;
  courseSlug?: string;
  livePrice?: number | string | null;
  timestamp: string;
}

export interface ExploredJourney {
  currentPage: ExploredPageEntry | null;
  lastExploredCourse: {
    courseTitle: string;
    courseSlug?: string;
    livePrice?: number | string | null;
    path: string;
  } | null;
  exploredCourses: string[];
  exploredPages: string[];
  utmParams: Record<string, string>;
}

const JOURNEY_STORAGE_KEY = "oit_explored_journey_v1";
const UTM_STORAGE_KEY = "oit_utm_context_v1";

function safeReadJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function captureUtmContext(): void {
  if (typeof window === "undefined") return;
  const existing = safeReadJson<Record<string, string>>(UTM_STORAGE_KEY, {});
  const params = new URLSearchParams(window.location.search);
  const next = { ...existing };

  ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"].forEach((k) => {
    const val = params.get(k);
    if (val) next[k] = val;
  });

  if (!next.referrer && document.referrer) {
    try {
      const refUrl = new URL(document.referrer);
      if (refUrl.origin !== window.location.origin) {
        next.referrer = document.referrer.slice(0, 300);
      }
    } catch {
      // Ignore invalid referrer
    }
  }

  safeWriteJson(UTM_STORAGE_KEY, next);
}

export function inferPageType(path: string): TrackedPageType {
  if (!path || path === "/") return "home";
  if (path.startsWith("/corporate-training")) return "corporate";
  if (path.startsWith("/blog")) return "blog";
  if (path.startsWith("/tutorial")) return "tutorial";
  if (path.startsWith("/interview-question")) return "interview-question";
  if (path.startsWith("/categories") || path.startsWith("/category")) return "category";
  if (path.startsWith("/courses")) return "course";
  return "other";
}

export function recordPageVisit(entry: Omit<ExploredPageEntry, "timestamp">): void {
  if (typeof window === "undefined" || !entry.path) return;
  if (entry.path.startsWith("/admin") || entry.path.startsWith("/api")) return;

  const history = safeReadJson<ExploredPageEntry[]>(JOURNEY_STORAGE_KEY, []);
  const timestamp = new Date().toISOString();
  const normalized: ExploredPageEntry = { ...entry, timestamp };

  const last = history[history.length - 1];
  if (last && last.path === normalized.path) {
    // Update the latest entry in-place if courseTitle/title arrived after hydration
    history[history.length - 1] = {
      ...last,
      ...normalized,
      title: normalized.title || last.title,
      courseTitle: normalized.courseTitle || last.courseTitle,
      courseSlug: normalized.courseSlug || last.courseSlug,
      livePrice: normalized.livePrice ?? last.livePrice,
    };
  } else {
    history.push(normalized);
  }

  safeWriteJson(JOURNEY_STORAGE_KEY, history.slice(-12));
}

export function getExploredJourney(): ExploredJourney {
  const history = safeReadJson<ExploredPageEntry[]>(JOURNEY_STORAGE_KEY, []);
  const utmParams = safeReadJson<Record<string, string>>(UTM_STORAGE_KEY, {});

  const currentPage = history.length ? history[history.length - 1] : null;

  const courseEntries = history.filter((item) => Boolean(item.courseTitle));
  const lastCourseEntry = courseEntries.length ? courseEntries[courseEntries.length - 1] : null;

  const exploredCourses = Array.from(
    new Set(courseEntries.map((item) => item.courseTitle!).filter(Boolean))
  );

  const exploredPages = history.slice(-8).map((item) => {
    const label = item.courseTitle || item.title;
    return label ? `${item.path} (${label})` : item.path;
  });

  return {
    currentPage,
    lastExploredCourse: lastCourseEntry?.courseTitle
      ? {
          courseTitle: lastCourseEntry.courseTitle,
          courseSlug: lastCourseEntry.courseSlug,
          livePrice: lastCourseEntry.livePrice,
          path: lastCourseEntry.path,
        }
      : null,
    exploredCourses,
    exploredPages,
    utmParams,
  };
}
