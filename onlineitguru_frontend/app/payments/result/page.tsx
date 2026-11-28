"use client";

import { useEffect,useRef, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { CheckCircle2, XCircle, Loader2, Key, User, Phone, ArrowRight, ShieldCheck, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { getPaymentStatus, completePaidUserProfile, checkIciciStatusManually } from "@/lib/payment-api";
import { useAuthStore } from "@/store/auth-store";
declare global {
  interface Window {
    dataLayer: Record<string, unknown>[];
  }
}

function PaymentResultContent() {
    const searchParams = useSearchParams();
    const router = useRouter();
    const paymentId = searchParams.get("paymentId");
    const statusParam = searchParams.get("status");

    const [loading, setLoading] = useState(true);
    const [paymentData, setPaymentData] = useState<any>(null);
    const [error, setError] = useState<string | null>(null);

    // Profile completion form states
    const [name, setName] = useState("");
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [phone, setPhone] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [completed, setCompleted] = useState(() => searchParams.get("completed") === "true");
    const [reconciling, setReconciling] = useState(false);

    const { user: authUser, hasHydrated: authHydrated } = useAuthStore();
    const isPaid = paymentData?.status === "paid" || statusParam === "paid";
    
    const isPending =
        paymentData?.status === "initiated" ||
        paymentData?.status === "pending" ||
        paymentData?.status === "redirect_pending" ||
        statusParam === "pending" ||
        statusParam === "redirect_pending";
    // Wait for the persisted auth session to finish loading before deciding whether this is an
    // existing logged-in user or a brand new one — otherwise an existing user can briefly (or
    // permanently, on a hard redirect from the bank) get misidentified as "new" and shown the
    // signup/password form + "Log In to Dashboard" button instead of going straight to their profile.
    const hasAccount = authHydrated && !!(authUser && paymentData?.userEmail && authUser.email.toLowerCase() === paymentData.userEmail.toLowerCase());
    const googleAdsTracked = useRef(false);
    const hasAutoReconciled = useRef(false);

useEffect(() => {
  if (!isPaid || googleAdsTracked.current) {
    return;
  }

  googleAdsTracked.current = true;

  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: "google_ads_enroll_success",
  });
}, [isPaid]);

    useEffect(() => {
        if (!loading && isPaid && hasAccount) {
            const timer = setTimeout(() => {
                router.push("/profile");
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [loading, isPaid, hasAccount, router]);

    useEffect(() => {
        if (!paymentId) {
            setError("No payment ID provided in URL.");
            setLoading(false);
            return;
        }

        let isMounted = true;
        let pollCount = 0;
        const maxPolls = 8; // ~20 seconds max
        let timerId: NodeJS.Timeout;

        const fetchStatus = async () => {
            try {
                const res = await getPaymentStatus(paymentId);
                if (!isMounted) return;

                if (res.success && res.data) {
                    let currentData = res.data;
                    let status = currentData.status;

                    // If status is not confirmed 'paid', auto-check with bank once via reconciliation
                    if (status !== "paid" && currentData.merchantTxnNo && !hasAutoReconciled.current) {
                        hasAutoReconciled.current = true;
                        try {
                            const reconRes = await checkIciciStatusManually(currentData.merchantTxnNo);
                            if (reconRes?.success) {
                                const fresh = await getPaymentStatus(paymentId);
                                if (fresh?.success && fresh?.data) {
                                    currentData = fresh.data;
                                    status = fresh.data.status;
                                }
                            }
                        } catch {
                            // If auto-reconciliation fails, continue with current status
                        }
                    }

                    if (!isMounted) return;

                    setPaymentData(currentData);
                    setName(currentData.userName || "");
                    setPhone(currentData.userPhone || "");

                    // Pre-fill first/last name if name exists
                    if (currentData.userName) {
                        const parts = currentData.userName.trim().split(/\s+/);
                        if (parts.length > 0) setFirstName(parts[0]);
                        if (parts.length > 1) setLastName(parts.slice(1).join(" "));
                    }

                    // If status is still initiated, redirect_pending, or pending, auto-poll for updates
                    const isStillPending = status === "initiated" || status === "pending" || status === "redirect_pending";
                    if (isStillPending && pollCount < maxPolls) {
                        pollCount++;
                        setLoading(true);
                        timerId = setTimeout(fetchStatus, 2500);
                    } else {
                        setLoading(false);
                    }
                } else {
                    setError("Failed to fetch payment details.");
                    setLoading(false);
                }
            } catch (err: any) {
                if (!isMounted) return;
                setError(err.response?.data?.message || err.message || "An error occurred while loading transaction status.");
                setLoading(false);
            }
        };

        fetchStatus();

        return () => {
            isMounted = false;
            if (timerId) clearTimeout(timerId);
        };
    }, [paymentId]);
    const conversionTracked = useRef(false);

useEffect(() => {
  if (!isPaid || conversionTracked.current) {
    return;
  }

  conversionTracked.current = true;

  const paidAmount = Number(paymentData?.amount || 0);

  // 1. Google Tag Manager / Google Ads DataLayer push
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: "payment_success",
    transaction_id: paymentId,
    value: paidAmount,
    currency: "INR",
  });

  // 2. Appnerve Postback & Google DoubleClick Floodlight conversion pixel
  import("@/lib/tracking")
    .then(({ trackEvent }) => {
      const courseTitle = paymentData?.courseTitle || paymentData?.payment?.courseTitle || paymentData?.course?.title || "";
      const slug = paymentData?.courseSlug || paymentData?.course?.slug || "";
      const courseId = paymentData?.courseId || paymentData?.course?.id || "";
      const email = paymentData?.userEmail || "";

      trackEvent("payment_success", paidAmount, {
        courseTitle,
        slug,
        courseId,
        email,
      });
      if (process.env.NODE_ENV !== "production") {
        console.log("[Tracker 💰 Payment Success] Dispatched to DataLayer & Tracking:", { paidAmount, courseTitle, slug, email });
      }
    })
    .catch((err) => {
      console.error("[Tracker] Failed to dispatch payment_success event:", err);
    });
}, [isPaid, paymentId, paymentData]);

    const handleReconcile = async () => {
        if (!paymentData?.merchantTxnNo || !paymentId) return;
        setReconciling(true);
        setError(null);
        try {
            const res = await checkIciciStatusManually(paymentData.merchantTxnNo);
            if (res && res.success) {
                // Re-fetch standard status
                const statusRes = await getPaymentStatus(paymentId);
                if (statusRes.success && statusRes.data) {
                    setPaymentData(statusRes.data);
                } else {
                    setError("Status checked with bank but failed to reload fresh details.");
                }
            } else {
                setError(res?.message || "Reconciliation did not update status. Please try again.");
            }
        } catch (err: any) {
            setError(err.response?.data?.message || err.message || "Bank status check failed. Your bank might still be processing it.");
        } finally {
            setReconciling(false);
        }
    };

    const handleCompleteProfile = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!paymentId || !paymentData) return;
        setSubmitting(true);
        setError(null);

        try {
            const parts = name.trim().split(/\s+/);
            const resolvedFirstName = parts[0] || undefined;
            const resolvedLastName = parts.slice(1).join(" ") || undefined;
            const resolvedPhone = phone.trim() || undefined;

            const res = await completePaidUserProfile(paymentId, {
                email: paymentData.userEmail,
                name: name.trim(),
                firstName: resolvedFirstName,
                lastName: resolvedLastName,
                phone: resolvedPhone,
                password
            });

            if (res.success) {
                setCompleted(true);
            } else {
                setError("Failed to complete profile creation.");
            }
        } catch (err: any) {
            const data = err.response?.data;
            if (data?.message === "Validation failed" && Array.isArray(data?.details)) {
                setError(data.details.map((d: any) => `${d.path}: ${d.message}`).join(", "));
            } else {
                setError(data?.message || err.message || "Profile completion failed.");
            }
        } finally {
            setSubmitting(false);
        }
    };

    useEffect(() => {
        if (!loading) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }, [completed, isPaid, loading]);

    if (loading || !authHydrated) {
        return (
            <div className="min-h-screen pt-36 sm:pt-40 md:pt-44 pb-12 flex flex-col items-center justify-start bg-slate-950 text-white p-4">
                <Loader2 className="h-10 w-10 animate-spin text-indigo-500 mb-4" />
                <p className="text-slate-400 font-medium font-inter">Verifying payment status, please wait...</p>
            </div>
        );
    }

    return (
        <div className="min-h-screen pt-36 sm:pt-40 md:pt-44 pb-16 bg-slate-950 text-white flex items-start justify-center p-4 relative">
            {/* Background Atmosphere */}
            <div className="absolute top-[-20%] left-[-10%] w-[400px] h-[400px] bg-indigo-600/10 rounded-full blur-[100px] pointer-events-none" />
            <div className="absolute bottom-[-20%] right-[-10%] w-[400px] h-[400px] bg-pink-600/10 rounded-full blur-[100px] pointer-events-none" />

            <div className="w-full max-w-xl relative z-10">
                {!isPaid ? (
                    isPending ? (
                        /* Pending/Initiated Confirmation Card */
                        <Card className="bg-slate-900/60 backdrop-blur-xl border-white/10 text-white shadow-2xl rounded-3xl p-6 md:p-8 text-center space-y-6">
                            <div className="mx-auto w-16 h-16 bg-amber-550/10 text-amber-400 rounded-full flex items-center justify-center">
                                <Clock className="w-10 h-10 animate-pulse text-amber-400" />
                            </div>
                            <CardHeader className="p-0">
                                <CardTitle className="text-2xl font-black font-inter tracking-tight">Confirming with Bank...</CardTitle>
                                <CardDescription className="text-slate-400 text-sm mt-2">
                                    We are waiting for final confirmation from ICICI Bank. If the transaction was successful and the amount was debited, click verify below.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-0 space-y-4">
                                <div className="bg-slate-950/50 rounded-2xl p-4 border border-white/5 text-left text-xs font-mono space-y-2 text-slate-300">
                                    <div className="flex justify-between"><span className="text-slate-500">Transaction Ref:</span><span>{paymentData?.merchantTxnNo || "N/A"}</span></div>
                                    <div className="flex justify-between"><span className="text-slate-500">Amount:</span><span>₹{Number(paymentData?.amount || 0).toLocaleString("en-IN")}</span></div>
                                    <div className="flex justify-between"><span className="text-slate-500">Status:</span><span className="text-amber-400 font-bold uppercase">{paymentData?.status}</span></div>
                                    <div className="flex justify-between"><span className="text-slate-500">Course:</span><span>{paymentData?.courseTitle || paymentData?.payment?.courseTitle || paymentData?.course?.title || "Selected Course"}</span></div>
                                </div>
                                {error && <p className="text-xs text-rose-400 font-semibold bg-rose-500/5 py-2 rounded-lg border border-rose-500/10">{error}</p>}
                                <div className="flex flex-col gap-3 pt-2">
                                    <Button
                                        onClick={handleReconcile}
                                        disabled={reconciling}
                                        className="w-full bg-[#f5a623] hover:bg-[#e0951c] text-black font-bold py-6 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10 cursor-pointer"
                                    >
                                        {reconciling ? (
                                            <>
                                                <Loader2 className="h-5 w-5 animate-spin" />
                                                <span>Verifying...</span>
                                            </>
                                        ) : (
                                            <>
                                                <ShieldCheck className="h-5 w-5" />
                                                <span>Verify Transaction Status</span>
                                            </>
                                        )}
                                    </Button>
                                    <Button onClick={() => router.push("/courses")} variant="ghost" className="w-full hover:bg-white/5 text-slate-300 font-medium">
                                        Back to Courses
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ) : (
                        /* Explicit Failure State Card */
                        <Card className="bg-slate-900/60 backdrop-blur-xl border-white/10 text-white shadow-2xl rounded-3xl p-6 md:p-8 text-center space-y-6">
                            <div className="mx-auto w-16 h-16 bg-rose-500/10 text-rose-500 rounded-full flex items-center justify-center">
                                <XCircle className="w-10 h-10" />
                            </div>
                            <CardHeader className="p-0">
                                <CardTitle className="text-2xl font-black font-inter tracking-tight">Payment Unsuccessful</CardTitle>
                                <CardDescription className="text-slate-400 text-sm mt-2">
                                    We could not confirm your transaction. If money was debited from your account, click verify below to check with the bank.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-0 space-y-4">
                                <div className="bg-slate-950/50 rounded-2xl p-4 border border-white/5 text-left text-xs font-mono space-y-2 text-slate-300">
                                    <div className="flex justify-between"><span className="text-slate-500">Transaction Ref:</span><span>{paymentData?.merchantTxnNo || "N/A"}</span></div>
                                    <div className="flex justify-between"><span className="text-slate-500">Amount:</span><span>₹{Number(paymentData?.amount || 0).toLocaleString("en-IN")}</span></div>
                                    <div className="flex justify-between"><span className="text-slate-500">Course:</span><span>{paymentData?.courseTitle || paymentData?.payment?.courseTitle || paymentData?.course?.title || "Selected Course"}</span></div>
                                    {paymentData?.failureReason && (
                                        <div className="flex justify-between border-t border-white/5 pt-2">
                                            <span className="text-slate-500">Bank Note:</span>
                                            <span className="text-rose-400 font-semibold">{paymentData.failureReason}</span>
                                        </div>
                                    )}
                                </div>
                                {error && <p className="text-xs text-rose-400 font-semibold bg-rose-500/5 py-2 rounded-lg border border-rose-500/10">{error}</p>}
                                <div className="flex flex-col gap-3 pt-2">
                                    <Button
                                        onClick={handleReconcile}
                                        disabled={reconciling}
                                        className="w-full bg-[#f5a623] hover:bg-[#e0951c] text-black font-bold py-6 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10 cursor-pointer"
                                    >
                                        {reconciling ? (
                                            <>
                                                <Loader2 className="h-5 w-5 animate-spin" />
                                                <span>Checking with Bank...</span>
                                            </>
                                        ) : (
                                            <>
                                                <ShieldCheck className="h-5 w-5" />
                                                <span>Verify Transaction with Bank</span>
                                            </>
                                        )}
                                    </Button>
                                    <Button onClick={() => router.push("/courses")} className="w-full bg-white text-slate-950 hover:bg-slate-200 font-bold py-6 rounded-xl">
                                        Try Again
                                    </Button>
                                    <Button onClick={() => router.push("/")} variant="ghost" className="w-full hover:bg-white/5 text-slate-300 font-medium">
                                        Go back to home
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    )
                ) : hasAccount ? (
                    /* Existing User Success Card with Auto-Redirect */
                    <Card className="bg-slate-900/60 backdrop-blur-xl border-white/10 text-white shadow-2xl rounded-3xl p-6 md:p-8 text-center space-y-6">
                        <div className="mx-auto w-16 h-16 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center">
                            <CheckCircle2 className="w-10 h-10" />
                        </div>
                        <CardHeader className="p-0">
                            <CardTitle className="text-2xl font-black font-inter tracking-tight">Payment Successful!</CardTitle>
                            <CardDescription className="text-slate-400 text-sm mt-2">
                                Your enrollment has been successfully activated. Redirecting you to your profile...
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-0 space-y-4">
                            <div className="flex justify-center py-2">
                                <Loader2 className="h-8 w-8 animate-spin text-[#f5a623]" />
                            </div>
                            <Button onClick={() => router.push("/profile")} className="w-full bg-[#f5a623] hover:bg-[#e0951c] text-black font-bold py-6 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-amber-500/10 cursor-pointer">
                                Go to My Courses
                                <ArrowRight className="h-4 w-4" />
                            </Button>
                        </CardContent>
                    </Card>
                ) : completed ? (
                    /* Profile Completed State Card */
                    <Card className="bg-slate-900/60 backdrop-blur-xl border-white/10 text-white shadow-2xl rounded-3xl p-6 md:p-8 text-center space-y-6">
                        <div className="mx-auto w-16 h-16 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center">
                            <CheckCircle2 className="w-10 h-10" />
                        </div>
                        <CardHeader className="p-0">
                            <CardTitle className="text-2xl font-black font-inter tracking-tight">Setup Complete!</CardTitle>
                            <CardDescription className="text-slate-400 text-sm mt-2">
                                Your account is successfully configured. You can now login to access your courses.
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="p-0 space-y-6">
                            <div className="bg-slate-950/50 rounded-2xl p-5 border border-emerald-500/10 text-left space-y-3">
                                <div className="flex items-center gap-2.5 text-slate-300">
                                    <ShieldCheck className="h-5 w-5 text-emerald-400" />
                                    <span className="text-sm font-semibold">Course Enrollment Activated</span>
                                </div>
                                <p className="text-xs text-slate-400 leading-relaxed pl-7">
                                    Your student login credential has been linked with **{paymentData?.courseTitle || paymentData?.payment?.courseTitle || paymentData?.course?.title || "the purchased course"}**.
                                </p>
                            </div>
                            <Button onClick={() => router.push("/login")} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-6 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/30">
                                Log In to Dashboard
                                <ArrowRight className="h-4 w-4" />
                            </Button>
                        </CardContent>
                    </Card>
                ) : (
                    /* Success & Profile Setup Form State Card */
                    <Card className="bg-slate-900/60 backdrop-blur-xl border-white/10 text-white shadow-2xl rounded-3xl overflow-hidden">
                        <div className="p-6 md:p-8 border-b border-white/5 bg-gradient-to-r from-emerald-500/10 to-indigo-500/10 flex items-center gap-4">
                            <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center flex-shrink-0">
                                <CheckCircle2 className="w-7 h-7" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold font-inter">Payment Successful</h2>
                                <p className="text-xs text-slate-400">Transaction ID: {paymentData?.merchantTxnNo}</p>
                            </div>
                        </div>

                        <CardContent className="p-6 md:p-8 space-y-6">
                            <div>
                                <h3 className="text-lg font-bold font-inter mb-1">Set Up Your Password</h3>
                                <p className="text-xs text-slate-400">Complete your profile to create your student account login.</p>
                            </div>

                            <form onSubmit={handleCompleteProfile} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="fullName" className="text-xs font-semibold text-slate-400">Full Name</Label>
                                    <div className="relative">
                                        <User className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                                        <Input
                                            id="fullName"
                                            required
                                            className="bg-slate-950 border-white/10 pl-9 h-11 text-white placeholder-slate-600 focus-visible:ring-indigo-500"
                                            value={name}
                                            onChange={(e) => setName(e.target.value)}
                                            placeholder="Enter your full name"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="email" className="text-xs font-semibold text-slate-400">Email Address (Registered)</Label>
                                    <Input
                                        id="email"
                                        disabled
                                        className="bg-slate-950/50 border-white/5 h-11 text-slate-500 font-mono"
                                        value={paymentData?.userEmail || ""}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="phone" className="text-xs font-semibold text-slate-400">Phone Number</Label>
                                    <div className="relative">
                                        <Phone className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                                        <Input
                                            id="phone"
                                            required
                                            className="bg-slate-950 border-white/10 pl-9 h-11 text-white placeholder-slate-600 focus-visible:ring-indigo-500"
                                            value={phone}
                                            onChange={(e) => setPhone(e.target.value)}
                                            placeholder="Phone Number"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="password" className="text-xs font-semibold text-slate-400">Choose Password</Label>
                                    <div className="relative">
                                        <Key className="absolute left-3 top-3 h-4 w-4 text-slate-500" />
                                        <Input
                                            id="password"
                                            type="password"
                                            required
                                            minLength={8}
                                            className="bg-slate-950 border-white/10 pl-9 h-11 text-white placeholder-slate-600 focus-visible:ring-indigo-500"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="At least 8 characters"
                                        />
                                    </div>
                                </div>

                                {error && <p className="text-xs text-rose-400 font-medium bg-rose-500/5 p-2.5 rounded-lg border border-rose-500/10 text-center">{error}</p>}

                                <Button type="submit" disabled={submitting} className="w-full bg-[#f5a623] hover:bg-[#e0951c] text-black font-extrabold py-6 rounded-xl mt-4 flex items-center justify-center gap-2">
                                    {submitting ? (
                                        <Loader2 className="h-5 w-5 animate-spin" />
                                    ) : (
                                        "SUBMIT & CREATE ACCOUNT"
                                    )}
                                </Button>
                            </form>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}

export default function PaymentResultPage() {
    return (
        <Suspense fallback={
            <div className="min-h-[85vh] pt-24 pb-12 flex flex-col items-center justify-center bg-slate-950 text-white p-4">
                <Loader2 className="h-10 w-10 animate-spin text-indigo-500 mb-4" />
                <p className="text-slate-400 font-medium">Loading...</p>
            </div>
        }>
            <PaymentResultContent />
        </Suspense>
    );
}
