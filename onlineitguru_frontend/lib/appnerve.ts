import { trackEvent } from "./tracking";

/**
 * Appnerve S2S & Client Conversion Tracker (Delegates to unified tracker)
 */
export function trackAppnerveEvent(
    eventName: string = "lead",
    value: number = 0,
    extra: { courseTitle?: string; courseId?: string; email?: string; slug?: string } = {}
) {
    trackEvent(eventName, value, extra);
}
