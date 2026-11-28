"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, KeyRound, CheckCircle2, Mail, Lock, ShieldCheck, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/store/auth-store";
import Logo from "@/components/ui/Logo";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const { requestForgotPassword, resetPassword, isLoading } = useAuthStore();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!email) {
      setErrorMessage("Please enter your registered email address.");
      return;
    }

    const res = await requestForgotPassword(email);
    if (res.success) {
      setSuccessMessage("A 6-digit verification code has been sent to your email.");
      setStep(2);
    } else {
      setErrorMessage(res.message || "Failed to send verification code.");
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!otp || otp.length < 4) {
      setErrorMessage("Please enter a valid 6-digit verification code.");
      return;
    }

    if (!newPassword || newPassword.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    const res = await resetPassword(email, otp, newPassword);
    if (res.success) {
      setSuccessMessage("Your password has been reset successfully!");
      setStep(3);
    } else {
      setErrorMessage(res.message || "Failed to reset password. Please check your verification code.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-100 p-8 space-y-6">
        <div className="text-center">
          <Link href="/" className="inline-flex items-center justify-center mb-4">
            <Logo className="h-12 w-auto" />
          </Link>

          <h1 className="text-2xl font-bold font-inter text-slate-900">
            {step === 1 && "Forgot Password?"}
            {step === 2 && "Reset Password"}
            {step === 3 && "Success!"}
          </h1>

          <p className="text-sm text-slate-500 mt-2">
            {step === 1 && "Enter your email address to receive a 6-digit verification code."}
            {step === 2 && `Enter the verification code sent to ${email} and your new password.`}
            {step === 3 && "Your password has been updated. You can now login to your account."}
          </p>
        </div>

        {errorMessage && (
          <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-xl text-center">
            {errorMessage}
          </div>
        )}

        {successMessage && step !== 3 && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold rounded-xl text-center">
            {successMessage}
          </div>
        )}

        {step === 1 && (
          <form onSubmit={handleSendOtp} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Email Address
              </Label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
                <Input
                  id="email"
                  type="email"
                  placeholder="name@example.com"
                  className="pl-10 h-11 border-slate-200 focus:border-indigo-600"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 font-bold text-white shadow-lg shadow-indigo-200"
            >
              {isLoading ? "Sending Code..." : "Send Verification Code"}
            </Button>
          </form>
        )}

        {step === 2 && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="otp" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Verification Code (6 Digits)
              </Label>
              <div className="relative">
                <ShieldCheck className="absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
                <Input
                  id="otp"
                  type="text"
                  placeholder="123456"
                  maxLength={6}
                  className="pl-10 h-11 tracking-widest font-mono text-lg border-slate-200 focus:border-indigo-600"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.trim())}
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="newPassword" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                New Password
              </Label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
                <Input
                  id="newPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className="pl-10 pr-10 h-11 border-slate-200 focus:border-indigo-600"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Confirm New Password
              </Label>
              <div className="relative">
                <KeyRound className="absolute left-3.5 top-3 h-5 w-5 text-slate-400" />
                <Input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className="pl-10 pr-10 h-11 border-slate-200 focus:border-indigo-600"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 font-bold text-white shadow-lg shadow-indigo-200"
            >
              {isLoading ? "Updating Password..." : "Reset Password"}
            </Button>

            <button
              type="button"
              onClick={() => {
                setStep(1);
                setErrorMessage("");
              }}
              className="w-full text-center text-xs font-semibold text-slate-500 hover:text-indigo-600 pt-2"
            >
              Resend OTP or Change Email
            </button>
          </form>
        )}

        {step === 3 && (
          <div className="space-y-6 text-center">
            <div className="flex justify-center">
              <CheckCircle2 className="h-16 w-16 text-emerald-500 animate-bounce" />
            </div>

            <Button
              onClick={() => router.push("/login")}
              className="w-full h-11 bg-indigo-600 hover:bg-indigo-700 font-bold text-white shadow-lg shadow-indigo-200"
            >
              Proceed to Login
            </Button>
          </div>
        )}

        <div className="text-center pt-2 border-t border-slate-100">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-600 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Login
          </Link>
        </div>
      </div>
    </div>
  );
}
