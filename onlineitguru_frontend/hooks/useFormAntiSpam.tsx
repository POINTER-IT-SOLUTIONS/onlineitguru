"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { checkSpamSubmission, isRateLimited, recordFormSubmission, AntiSpamCheckOptions } from "@/lib/anti-spam";

export interface UseFormAntiSpamProps {
  formId?: string;
  minDurationMs?: number;
}

export function useFormAntiSpam({ formId = "contact_form", minDurationMs = 2200 }: UseFormAntiSpamProps = {}) {
  const [honeypot, setHoneypot] = useState("");
  const mountedAtRef = useRef<number>(Date.now());

  // Reset mountedAt timestamp when component mounts or form resets
  const resetFormTimer = useCallback(() => {
    mountedAtRef.current = Date.now();
    setHoneypot("");
  }, []);

  useEffect(() => {
    mountedAtRef.current = Date.now();
  }, []);

  /**
   * Evaluates if submission is clean or spam
   */
  const validateSubmission = useCallback(
    (formData: { name?: string; phone?: string; email?: string; message?: string }) => {
      // 1. Rate limit check
      if (isRateLimited(formId)) {
        return { isSpam: true, isRateLimited: true, reason: "rate_limited" };
      }

      // 2. Comprehensive spam check
      const domHoneypot = typeof document !== "undefined"
        ? (document.querySelector<HTMLInputElement>('input[name="b_website_address_confirm"]')?.value || "")
        : "";

      const options: AntiSpamCheckOptions = {
        honeypotValue: honeypot || domHoneypot,
        mountedAt: mountedAtRef.current,
        minDurationMs,
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        message: formData.message,
        formId,
      };

      const result = checkSpamSubmission(options);
      if (!result.isSpam) {
        recordFormSubmission(formId);
      }

      return result;
    },
    [honeypot, formId, minDurationMs]
  );

  /**
   * Returns an invisible Honeypot input element to render inside <form>
   */
  const HoneypotInput = useCallback(() => {
    return (
      <input
        type="text"
        name="b_website_address_confirm"
        value={honeypot}
        onChange={(e) => setHoneypot(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        style={{
          position: "absolute",
          left: "-9999px",
          top: "-9999px",
          opacity: 0,
          pointerEvents: "none",
          width: 0,
          height: 0,
          overflow: "hidden",
        }}
      />
    );
  }, [honeypot]);

  return {
    honeypot,
    setHoneypot,
    resetFormTimer,
    validateSubmission,
    HoneypotInput,
  };
}
