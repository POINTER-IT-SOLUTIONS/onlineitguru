"use client";

import { useState, Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, GraduationCap, Linkedin } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/store/auth-store";
import { useHomeStore } from "@/store/homeStore";

interface AuthFormProps {
    type: "login" | "signup" | "admin";
}

function AuthFormInner({ type }: AuthFormProps) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [name, setName] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [localError, setLocalError] = useState("");
    const router = useRouter();
    const searchParams = useSearchParams();
    const nextPath = searchParams.get("next");
    const { register, login, loginAdmin, isLoading, error: storeError } = useAuthStore();
    const fetchLinkedInUrl = useHomeStore((s) => s.fetchLinkedInUrl);
    const fetchGoogleUrl = useHomeStore((s) => s.fetchGoogleUrl);

    const errorMsg = storeError || localError;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLocalError("");

        if (type === "admin") {
            if (!email || !password) {
                setLocalError("Please fill in all fields.");
                return;
            }
            const res = await loginAdmin({ email, password });
            if (res.success) {
                // Tiny yield so cookie + persist flush settle before hard navigation
                await new Promise((r) => setTimeout(r, 30));
                const dest = nextPath && nextPath.startsWith("/") ? nextPath : "/admin";
                window.location.assign(dest);
            } else {
                setLocalError(res.message || "Admin login failed");
            }
        } else if (type === "signup") {
            if (!email || !password || !name) {
                setLocalError("Please fill in all fields.");
                return;
            }
            const clickid = typeof window !== "undefined" ? localStorage.getItem("appnerve_click_id") || undefined : undefined;
            const trackingDataStr = typeof window !== "undefined" ? localStorage.getItem("appnerve_tracking_data") : null;
            let trackingData: Record<string, string> = trackingDataStr ? JSON.parse(trackingDataStr) : {};
            if (typeof window !== "undefined") {
                trackingData.pageUrl = window.location.href;
                trackingData.email = email;
            }

            const res = await register({ email, password, name, loginType: "Local", clickid, trackingData });
            if (res.success) {
                try {
                    const { trackEvent } = await import('@/lib/tracking');
                    trackEvent('signup', 0, { email });
                } catch {}
                if (typeof window !== "undefined") {
                    localStorage.removeItem("appnerve_click_id");
                    localStorage.removeItem("appnerve_tracking_data");
                }
                router.push(nextPath || "/profile");
            } else {
                setLocalError(res.message || "Registration failed");
            }
        } else {
            if (!email || !password) {
                setLocalError("Please fill in all fields.");
                return;
            }
            const res = await login({ email, password });
            if (res.success) {
                router.push(nextPath || "/profile");
            } else {
                setLocalError(res.message || "Login failed");
            }
        }
    };

    return (
        <div className={`w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 ${type === "signup" ? "p-6 md:p-8 space-y-4" : "p-10 space-y-8"
            }`}>
            <div className="text-center">
                <Link href="/" className={`inline-flex items-center gap-2 ${type === "signup" ? "mb-3" : "mb-6"}`}>
                    <GraduationCap className="h-10 w-10 text-indigo-600" />
                    <span className="text-2xl font-bold font-inter uppercase tracking-tighter">onlineitguru</span>
                </Link>
                <h2 className="text-2xl font-bold font-inter text-slate-900">
                    {type === "login" && "Welcome Back"}
                    {type === "signup" && "Create Your Account"}
                    {type === "admin" && "Admin Access"}
                </h2>
                <p className={`text-sm text-slate-500 ${type === "signup" ? "mt-1" : "mt-2"}`}>
                    {type === "login" && "Enter your credentials to access your dashboard"}
                    {type === "signup" && "Sign up to start learning and tracking your progress"}
                    {type === "admin" && "Authorized personnel only"}
                </p>
            </div>

            <form className={type === "signup" ? "mt-4 space-y-4" : "mt-8 space-y-6"} onSubmit={handleSubmit}>
                {type === "signup" && (
                    <div className="space-y-2">
                        <Label htmlFor="name">Full Name</Label>
                        <Input
                            id="name"
                            type="text"
                            placeholder="John Doe"
                            className="h-11"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                        />
                    </div>
                )}

                <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input
                        id="email"
                        type="email"
                        placeholder="name@example.com"
                        className="h-11"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />
                </div>

                <div className="space-y-1">
                    <div className="flex items-center justify-between">
                        <Label htmlFor="password">Password</Label>
                        {type === "login" && (
                            <Link
                                href="/forgot-password"
                                className="text-xs font-semibold text-indigo-600 hover:text-indigo-500 transition-colors"
                            >
                                Forgot password?
                            </Link>
                        )}
                    </div>
                    <div className="relative">
                        <Input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            placeholder="••••••••"
                            className="h-11 pr-10"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                            title={showPassword ? "Hide password" : "Show password"}
                        >
                            {showPassword ? (
                                <EyeOff className="h-4 w-4" />
                            ) : (
                                <Eye className="h-4 w-4" />
                            )}
                        </button>
                    </div>
                </div>

                {errorMsg && <p className="text-xs font-semibold text-red-500 text-center">{errorMsg}</p>}

                <Button disabled={isLoading} type="submit" className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 font-bold text-white shadow-lg shadow-indigo-200">
                    {isLoading ? "Processing..." : (
                        type === "login" ? "Login to Dashboard" :
                            type === "signup" ? "Create Account" : "Enter Admin Panel"
                    )}
                </Button>

                {(type === "login" || type === "signup") && (
                    <>
                        <div className="relative my-4">
                            <div className="absolute inset-0 flex items-center">
                                <span className="w-full border-t border-slate-200" />
                            </div>
                            <div className="relative flex justify-center text-xs uppercase">
                                <span className="bg-white px-2 text-slate-500">Or continue with</span>
                            </div>
                        </div>

                        <Button
                            type="button"
                            onClick={async () => {
                                if (nextPath) {
                                    localStorage.setItem("oit_auth_redirect", nextPath);
                                } else {
                                    localStorage.removeItem("oit_auth_redirect");
                                }
                                const url = await fetchGoogleUrl();
                                if (url) {
                                    window.location.href = url;
                                } else {
                                    // Fallback if API fails
                                    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";
                                    const redirectUri = encodeURIComponent(process.env.NEXT_PUBLIC_GOOGLE_REDIRECT_URI || "");
                                    window.location.href = `https://accounts.google.com/o/oauth2/v2/auth?response_type=code&client_id=${clientId}&redirect_uri=${redirectUri}&scope=openid%20email%20profile&state=oit_google_auth`;
                                }
                            }}
                            variant="outline"
                            className="w-full h-11 border-slate-200 hover:bg-slate-50 text-slate-700 font-medium flex items-center justify-center gap-2 mb-2"
                        >
                            <svg className="h-5 w-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
                                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 6.53l3.66 2.83c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                            </svg>
                            {type === "login" ? "Sign in with Google" : "Sign up with Google"}
                        </Button>

                        <Button
                            type="button"
                            onClick={async () => {
                                if (nextPath) {
                                    localStorage.setItem("oit_auth_redirect", nextPath);
                                } else {
                                    localStorage.removeItem("oit_auth_redirect");
                                }
                                const url = await fetchLinkedInUrl();
                                if (url) {
                                    window.location.href = url;
                                } else {
                                    // Fallback if API fails
                                    const clientId = process.env.NEXT_PUBLIC_LINKEDIN_CLIENT_ID || "";
                                    const redirectUri = encodeURIComponent(process.env.NEXT_PUBLIC_LINKEDIN_REDIRECT_URI || "");
                                    const scopes = encodeURIComponent(process.env.NEXT_PUBLIC_LINKEDIN_SCOPES || "");
                                    const state = "oit_linkedin_auth";
                                    window.location.href = `https://www.linkedin.com/oauth/v2/authorization?response_type=code&client_id=${clientId}&redirect_uri=${redirectUri}&state=${state}&scope=${scopes}`;
                                }
                            }}
                            variant="outline"
                            className="w-full h-11 border-slate-200 hover:bg-slate-50 text-slate-700 font-medium flex items-center justify-center gap-2"
                        >
                            <Linkedin className="h-5 w-5 text-[#0077b5]" />
                            {type === "login" ? "Sign in with LinkedIn" : "Sign up with LinkedIn"}
                        </Button>
                    </>
                )}
            </form>

            <div className="text-center text-sm">
                {type === "login" ? (
                    <div className="text-slate-500">
                        Don&apos;t have an account?{" "}
                        <Link href={nextPath ? `/signup?next=${encodeURIComponent(nextPath)}` : "/signup"} className="font-bold text-indigo-600 hover:text-indigo-500">
                            Sign up
                        </Link>
                        <div className="mt-4 pt-4 border-t border-slate-100">
                            {/* <Link href="/admin-login" className="text-xs font-medium text-slate-400 hover:text-indigo-600 transition-colors">
                                Admin Access
                            </Link> */}
                        </div>
                    </div>
                ) : type === "signup" ? (
                    <div className="text-slate-500">
                        Already have an account?{" "}
                        <Link href={nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login"} className="font-bold text-indigo-600 hover:text-indigo-500">
                            Log in
                        </Link>
                    </div>
                ) : (
                    <Link href="/login" className="font-bold text-slate-500 hover:text-indigo-600">
                        Go back to user login
                    </Link>
                )}
            </div>
        </div>
    );
}

export default function AuthForm({ type }: AuthFormProps) {
    return (
        <Suspense fallback={
            <div className="w-full max-w-md flex justify-center p-10">
                <div className="w-6 h-6 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        }>
            <AuthFormInner type={type} />
        </Suspense>
    );
}
