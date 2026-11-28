/**
 * Invisible Anti-Spam & Bot Detection Utilities for OnlineITGuru
 */

export interface AntiSpamCheckOptions {
  honeypotValue?: string;
  mountedAt?: number;
  minDurationMs?: number;
  name?: string;
  phone?: string;
  email?: string;
  message?: string;
  formId?: string;
}

export interface AntiSpamResult {
  isSpam: boolean;
  reason?: string;
}

/**
 * Validates whether a form submission exhibits spam/bot behavior
 */
export function checkSpamSubmission(options: AntiSpamCheckOptions): AntiSpamResult {
  const {
    honeypotValue = "",
    mountedAt,
    minDurationMs = 2200, // 2.2 seconds minimum interaction threshold for humans
    name = "",
    phone = "",
    email = "",
    message = "",
  } = options;

  // 1. Honeypot check: If the hidden field has any content, it's definitely a bot
  if (honeypotValue.trim().length > 0) {
    return { isSpam: true, reason: "honeypot_triggered" };
  }

  // 2. Time trap check: Fast submissions (< minDurationMs) are automated script executions
  if (mountedAt && Date.now() - mountedAt < minDurationMs) {
    return { isSpam: true, reason: "submission_too_fast" };
  }

  // 3. Name/Phone field URL check (bots paste links in name/phone inputs)
  const urlRegex = /(https?:\/\/|www\.|\.[a-z]{2,3}\/)/i;
  if (urlRegex.test(name) || urlRegex.test(phone)) {
    return { isSpam: true, reason: "url_in_restricted_field" };
  }

  // 4. Cyrillic / Russian spam payload detection (common spam bot string patterns)
  const cyrillicRegex = /[\u0400-\u04FF]/;
  if (cyrillicRegex.test(name) || cyrillicRegex.test(message)) {
    return { isSpam: true, reason: "cyrillic_spam_pattern" };
  }

  // 5. Repetitive character sequence check (e.g., "aaaaaaaaa" or "11111111111")
  const repeatRegex = /(.)\1{9,}/;
  if (repeatRegex.test(name) || repeatRegex.test(phone)) {
    return { isSpam: true, reason: "repetitive_characters" };
  }

  return { isSpam: false };
}

/**
 * Checks client submission rate limit (max 1 submit per 15s per form)
 */
export function isRateLimited(formId: string = "default", limitMs: number = 15000): boolean {
  if (typeof window === "undefined") return false;
  try {
    const key = `anti_spam_last_submit_${formId}`;
    const lastSubmit = sessionStorage.getItem(key);
    if (lastSubmit) {
      const elapsed = Date.now() - parseInt(lastSubmit, 10);
      if (elapsed < limitMs) {
        return true;
      }
    }
  } catch (e) {
    // Ignore storage errors
  }
  return false;
}

/**
 * Records a successful submission timestamp for rate-limiting
 */
export function recordFormSubmission(formId: string = "default"): void {
  if (typeof window === "undefined") return;
  try {
    const key = `anti_spam_last_submit_${formId}`;
    sessionStorage.setItem(key, Date.now().toString());
  } catch (e) {
    // Ignore storage errors
  }
}
