"use client";

import { useEffect, useState, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";
import { Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

function LinkedInCallbackInner() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const { loginWithLinkedIn, loginWithToken } = useAuthStore();
    const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
    const [errorMsg, setErrorMsg] = useState("");
    const loginAttempted = useRef(false);

    useEffect(() => {
        if (loginAttempted.current) return;

        const code = searchParams.get("code");
        const token = searchParams.get("token");
        const state = searchParams.get("state") || undefined;
        const error = searchParams.get("error");
        const errorDescription = searchParams.get("error_description");

        if (error) {
            setStatus("error");
            setErrorMsg(errorDescription || `LinkedIn Error: ${error}`);
            return;
        }

        if (!code && !token) {
            setStatus("error");
            setErrorMsg("No authorization code or token received from LinkedIn.");
            return;
        }

        loginAttempted.current = true;

        const performLogin = async () => {
            let res;
            if (token) {
                res = await loginWithToken(token);
            } else if (code) {
                res = await loginWithLinkedIn(code, state);
            }

            if (res && res.success) {
                setStatus("success");
                const nextRedirect = localStorage.getItem("oit_auth_redirect") || "/profile";
                localStorage.removeItem("oit_auth_redirect");
                setTimeout(() => {
                    router.push(nextRedirect);
                }, 1500);
            } else {
                setStatus("error");
                setErrorMsg(res?.message || "Failed to log in with LinkedIn.");
            }
        };

        performLogin();
    }, [loginWithLinkedIn, loginWithToken, router, searchParams]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
            <div className="w-full max-w-md bg-white p-8 rounded-3xl shadow-xl border border-slate-100 text-center space-y-6">
                {status === "loading" && (
                    <div className="space-y-4">
                        <div className="flex justify-center">
                            <Loader2 className="h-12 w-12 text-indigo-600 animate-spin" />
                        </div>
                        <h2 className="text-xl font-bold font-inter text-slate-900">
                            Completing LinkedIn Sign-In
                        </h2>
                        <p className="text-sm text-slate-500">
                            Please wait while we authenticate your account...
                        </p>
                    </div>
                )}

                {status === "success" && (
                    <div className="space-y-4">
                        <div className="flex justify-center">
                            <CheckCircle2 className="h-12 w-12 text-emerald-500" />
                        </div>
                        <h2 className="text-xl font-bold font-inter text-slate-900">
                            Sign-In Successful!
                        </h2>
                        <p className="text-sm text-slate-500">
                            Welcome back. Redirecting you to the home page...
                        </p>
                    </div>
                )}

                {status === "error" && (
                    <div className="space-y-4">
                        <div className="flex justify-center">
                            <AlertCircle className="h-12 w-12 text-red-500" />
                        </div>
                        <h2 className="text-xl font-bold font-inter text-slate-900">
                            Sign-In Failed
                        </h2>
                        <p className="text-sm text-red-500 bg-red-50 p-3 rounded-xl font-semibold text-xs leading-relaxed">
                            {errorMsg}
                        </p>
                        <div className="pt-2">
                            <Link href="/login">
                                <Button className="w-full bg-indigo-600 hover:bg-indigo-700 font-bold text-white shadow-lg shadow-indigo-200">
                                    Back to Login
                                </Button>
                            </Link>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default function LinkedInCallbackPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        }>
            <LinkedInCallbackInner />
        </Suspense>
    );
}
