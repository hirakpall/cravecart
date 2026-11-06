"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Mail,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Flame,
  KeyRound,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

function ForgotPasswordContent() {
  const searchParams = useSearchParams();
  const emailParam = searchParams.get("email");
  const errorParam = searchParams.get("error");

  const [email, setEmail] = useState<string>(emailParam || "");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(errorParam || null);
  const [successEmail, setSuccessEmail] = useState<string | null>(null);

  useEffect(() => {
    if (emailParam) {
      setEmail(emailParam);
    }
  }, [emailParam]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessEmail(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage("Please enter your registered email address.");
      return;
    }

    if (!/\S+@\S+\.\S+/.test(trimmedEmail)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    try {
      setIsSubmitting(true);

      const redirectTo =
        typeof window !== "undefined"
          ? `${window.location.origin}/auth/callback?type=recovery`
          : undefined;

      const { error } = await supabase.auth.resetPasswordForEmail(trimmedEmail, {
        redirectTo,
      });

      if (error) {
        if (error.message.toLowerCase().includes("rate limit") || error.status === 429) {
          setErrorMessage("Too many password reset requests. Please wait a minute and try again.");
        } else {
          setErrorMessage(error.message);
        }
        setIsSubmitting(false);
        return;
      }

      setSuccessEmail(trimmedEmail);
      setIsSubmitting(false);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Failed to send reset link. Please try again.";
      setErrorMessage(msg);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white rounded-3xl shadow-[0_12px_40px_rgba(0,0,0,0.06)] border border-gray-100 p-8 sm:p-10 relative z-10">
      {/* Brand Header */}
      <div className="text-center mb-8">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-4 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF6B35] to-[#FF8C5A] flex items-center justify-center text-white font-extrabold text-xl shadow-md shadow-[#FF6B35]/25 group-hover:scale-105 transition-transform duration-200 font-display">
            C
          </div>
          <span className="text-2xl font-bold text-[#202020] tracking-tight font-display">
            Crave<span className="text-[#FF6B35]">Cart</span>
          </span>
        </Link>
        <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#FF6B35] flex items-center justify-center mx-auto mb-3 shadow-inner">
          <KeyRound className="w-7 h-7" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-[#202020] tracking-tight">
          Forgot Password?
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-2 leading-relaxed">
          No worries! Enter your registered email address and we'll send you a secure link to reset your password.
        </p>
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 animate-shake">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-red-700 leading-snug">{errorMessage}</div>
        </div>
      )}

      {/* Success Notification */}
      {successEmail ? (
        <div className="space-y-6">
          <div className="p-5 bg-green-50 border border-green-200 rounded-2xl text-left flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 text-green-600 flex-shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-green-900 leading-relaxed">
              <span className="font-bold block text-sm mb-1 text-green-800">
                Password Reset Email Dispatched!
              </span>
              We've sent recovery instructions to{" "}
              <strong className="font-bold underline">{successEmail}</strong>.
              Please check your inbox (and spam folder) and click the link inside to set a new password.
            </div>
          </div>

          <div className="border border-gray-100 rounded-2xl p-4 bg-gray-50/70 text-left text-xs text-gray-500 space-y-1.5">
            <p className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B35]"></span>
              The recovery link remains valid for 24 hours.
            </p>
            <p className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B35]"></span>
              If you remember your password, you can log in directly.
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <button
              onClick={() => {
                setSuccessEmail(null);
                setEmail("");
              }}
              className="flex-1 py-3 px-4 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Try another email
            </button>
            <Link
              href="/login"
              className="flex-1 py-3 px-4 rounded-xl bg-[#FF6B35] hover:bg-[#e85a27] text-white text-xs font-bold text-center transition-all shadow-md flex items-center justify-center gap-1.5"
            >
              <span>Back to Login</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Email Field */}
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
              Email Address
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                required
                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-[#202020] placeholder:text-gray-400 focus:bg-white focus:border-[#FF6B35] focus:ring-2 focus:ring-[#FF6B35]/20 outline-none transition-all duration-150"
              />
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3.5 px-4 bg-[#FF6B35] hover:bg-[#e85a27] disabled:bg-gray-300 text-white font-bold rounded-xl shadow-lg shadow-orange-500/20 hover:shadow-orange-500/30 transition-all duration-200 flex items-center justify-center gap-2 text-sm cursor-pointer disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Sending Reset Link...</span>
              </>
            ) : (
              <>
                <span>Send Reset Link</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>

          {/* Back to Login Link */}
          <div className="pt-3 text-center">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-[#202020] transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Login</span>
            </Link>
          </div>
        </form>
      )}
    </div>
  );
}

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-center items-center p-4 sm:p-6 relative overflow-hidden">
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-[#FF6B35]/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-[#FF6B35]/10 rounded-full blur-3xl pointer-events-none" />

      <Suspense
        fallback={
          <div className="w-full max-w-md bg-white rounded-3xl p-12 text-center border border-gray-100 shadow-sm flex flex-col items-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#FF6B35] mb-3" />
            <p className="text-xs font-bold text-gray-500">Loading reset form...</p>
          </div>
        }
      >
        <ForgotPasswordContent />
      </Suspense>
    </div>
  );
}
