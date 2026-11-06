"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  Flame,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";

function getSafeRedirect(target: string | null): string {
  if (!target) return "/";
  if (target.startsWith("/") && !target.startsWith("//")) {
    return target;
  }
  return "/";
}

function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading: authLoading } = useAuth();

  const redirectParam = searchParams.get("redirect");
  const targetDestination = getSafeRedirect(redirectParam);

  const [accountType, setAccountType] = useState<"customer" | "admin">("customer");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [adminReason, setAdminReason] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    confirmed: boolean;
    isAdminRequest?: boolean;
    message: string;
  } | null>(null);

  // If already logged in, redirect to destination
  useEffect(() => {
    if (!authLoading && user) {
      router.replace(targetDestination);
    }
  }, [user, authLoading, router, targetDestination]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessInfo(null);

    // Form validations
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName || trimmedName.length < 2) {
      setErrorMessage("Please enter your full name (minimum 2 characters).");
      return;
    }

    if (!trimmedEmail) {
      setErrorMessage("Please enter your email address.");
      return;
    }

    if (!/\S+@\S+\.\S+/.test(trimmedEmail)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }

    if (!password || password.length < 6) {
      setErrorMessage("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match. Please verify your password.");
      return;
    }

    try {
      setIsSubmitting(true);

      const { data, error } = await supabase.auth.signUp({
        email: trimmedEmail,
        password,
        options: {
          data: {
            full_name: trimmedName,
          },
        },
      });

      if (error) {
        if (
          error.message.toLowerCase().includes("already registered") ||
          error.message.toLowerCase().includes("user already exists")
        ) {
          setErrorMessage("An account with this email already exists. Please log in instead.");
        } else {
          setErrorMessage(error.message);
        }
        setIsSubmitting(false);
        return;
      }

      if (!data.user) {
        throw new Error("Unable to create user account. Please try again.");
      }

      // If registering as Admin, insert pending admin access request
      if (accountType === "admin") {
        const { error: requestError } = await (
          supabase.from("admin_access_requests") as any
        ).insert({
          user_id: data.user.id,
          full_name: trimmedName,
          email: trimmedEmail,
          reason: adminReason.trim() || "Requested admin access during registration",
          status: "pending",
        });

        if (requestError) {
          console.warn("Admin request submission notice:", requestError);
        }

        setSuccessInfo({
          confirmed: true,
          isAdminRequest: true,
          message: `Account created for ${trimmedName}! Your request for Admin access has been submitted and is pending review by the platform developer owner. You may browse CraveCart as a customer in the meantime, and sign into the Admin Portal once approved.`,
        });
        setIsSubmitting(false);
        return;
      }

      // Customer Registration
      if (data.session) {
        setSuccessInfo({
          confirmed: true,
          isAdminRequest: false,
          message: `Welcome to CraveCart, ${trimmedName}! Your account is ready. Redirecting...`,
        });
        setTimeout(() => {
          router.push(targetDestination);
          router.refresh();
        }, 1000);
      } else {
        setSuccessInfo({
          confirmed: true,
          isAdminRequest: false,
          message: `Account created successfully for ${trimmedName}! Redirecting to login...`,
        });
        setTimeout(() => {
          router.push(`/login?redirect=${encodeURIComponent(targetDestination)}`);
        }, 1200);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred. Please try again.";
      setErrorMessage(msg);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white rounded-3xl shadow-[0_12px_40px_rgba(0,0,0,0.06)] border border-gray-100 p-8 sm:p-10 relative z-10">
      {/* Brand Header */}
      <div className="text-center mb-8">
        <Link href="/" className="inline-flex items-center gap-2.5 mb-3 group">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF6B35] to-[#FF8C5A] flex items-center justify-center text-white font-extrabold text-xl shadow-md shadow-[#FF6B35]/25 group-hover:scale-105 transition-transform duration-200 font-display">
            C
          </div>
          <span className="text-2xl font-bold text-[#202020] tracking-tight font-display">
            Crave<span className="text-[#FF6B35]">Cart</span>
          </span>
        </Link>
        <h1 className="text-2xl sm:text-3xl font-black text-[#202020] tracking-tight">
          Create an account
        </h1>
        <p className="text-sm text-gray-500 mt-1.5">
          {accountType === "customer"
            ? "Join thousands of foodies and get hot food delivered fast"
            : "Request administrative access to CraveCart Operations"}
        </p>

        {/* Account Type Selector Tab */}
        <div className="mt-5 p-1 bg-gray-100 rounded-2xl grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => setAccountType("customer")}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              accountType === "customer"
                ? "bg-white text-[#FF6B35] shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Customer</span>
          </button>
          <button
            type="button"
            onClick={() => setAccountType("admin")}
            className={`py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              accountType === "admin"
                ? "bg-white text-[#FF6B35] shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin (Request)</span>
          </button>
        </div>
      </div>

      {/* Admin Notice Banner */}
      {accountType === "admin" && !successInfo && (
        <div className="mb-5 p-3.5 bg-amber-50 border border-amber-200/80 rounded-2xl flex items-start gap-2.5 text-xs text-amber-900 leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
          <span>
            Admin accounts are created with standard customer privileges initially. A separate pending request will be dispatched to the platform developer owner for approval.
          </span>
        </div>
      )}

      {/* Error Alert */}
      {errorMessage && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-red-700 leading-snug">{errorMessage}</div>
        </div>
      )}

      {/* Success Alert */}
      {successInfo && (
        <div className="mb-6 p-5 bg-green-50 border border-green-200 rounded-2xl space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm font-semibold text-green-900 leading-snug">
              {successInfo.message}
            </div>
          </div>
          {successInfo.isAdminRequest ? (
            <div className="pt-2 flex flex-col sm:flex-row gap-2">
              <Link
                href="/"
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#FF6B35] hover:bg-[#e85a26] text-white text-xs font-bold rounded-xl shadow-sm transition-colors"
              >
                Explore CraveCart
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link
                href="/admin/login"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-bold rounded-xl transition-colors"
              >
                Admin Portal
              </Link>
            </div>
          ) : !successInfo.confirmed ? (
            <div className="pt-2">
              <Link
                href={redirectParam ? `/login?redirect=${encodeURIComponent(redirectParam)}` : "/login"}
                className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-xl transition-colors"
              >
                Proceed to Login
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : null}
        </div>
      )}

      {/* Sign Up Form */}
      {!successInfo && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Full Name */}
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <User className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                autoComplete="name"
                required
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-[#202020] placeholder:text-gray-400 focus:bg-white focus:border-[#FF6B35] focus:ring-2 focus:ring-[#FF6B35]/20 outline-none transition-all duration-150"
              />
            </div>
          </div>

          {/* Email Address */}
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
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
                className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-[#202020] placeholder:text-gray-400 focus:bg-white focus:border-[#FF6B35] focus:ring-2 focus:ring-[#FF6B35]/20 outline-none transition-all duration-150"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              Password (min. 6 characters)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                required
                minLength={6}
                className="w-full pl-10 pr-11 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-[#202020] placeholder:text-gray-400 focus:bg-white focus:border-[#FF6B35] focus:ring-2 focus:ring-[#FF6B35]/20 outline-none transition-all duration-150"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Confirm Password */}
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              Confirm Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <input
                type={showConfirmPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="new-password"
                required
                minLength={6}
                className="w-full pl-10 pr-11 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-[#202020] placeholder:text-gray-400 focus:bg-white focus:border-[#FF6B35] focus:ring-2 focus:ring-[#FF6B35]/20 outline-none transition-all duration-150"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
                aria-label={
                  showConfirmPassword ? "Hide password" : "Show password"
                }
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Admin Reason / Notes (Only when Admin is selected) */}
          {accountType === "admin" && (
            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                Role / Reason for Access Request (Optional)
              </label>
              <input
                type="text"
                value={adminReason}
                onChange={(e) => setAdminReason(e.target.value)}
                placeholder="e.g. Operations Manager, Kitchen Partner, Support Lead"
                className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-[#202020] placeholder:text-gray-400 focus:bg-white focus:border-[#FF6B35] focus:ring-2 focus:ring-[#FF6B35]/20 outline-none transition-all duration-150"
              />
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 py-3.5 px-4 bg-[#FF6B35] hover:bg-[#e85a27] active:scale-[0.99] text-white text-sm font-bold rounded-xl shadow-lg shadow-orange-500/25 flex items-center justify-center gap-2 transition-all duration-150 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {accountType === "admin"
                  ? "Submitting request..."
                  : "Creating account..."}
              </>
            ) : (
              <>
                {accountType === "admin"
                  ? "Request Admin Access"
                  : "Create Account"}
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      )}

      {/* Footer: Login Switch */}
      <div className="mt-8 pt-6 border-t border-gray-100 text-center">
        <p className="text-sm text-gray-600">
          Already have an account?{" "}
          <Link
            href={redirectParam ? `/login?redirect=${encodeURIComponent(redirectParam)}` : "/login"}
            className="font-bold text-[#FF6B35] hover:underline underline-offset-2 ml-1"
          >
            Log in here
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function SignUpPage() {
  return (
    <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 py-12 relative overflow-hidden">
      {/* Background decorative ambient blobs */}
      <div
        className="absolute top-0 right-10 w-96 h-96 rounded-full opacity-30 pointer-events-none"
        style={{
          background: "radial-gradient(circle, #FF6B35 0%, transparent 70%)",
          filter: "blur(70px)",
        }}
      />
      <div
        className="absolute bottom-0 left-10 w-80 h-80 rounded-full opacity-20 pointer-events-none"
        style={{
          background: "radial-gradient(circle, #FF9F1C 0%, transparent 70%)",
          filter: "blur(60px)",
        }}
      />

      {/* Back to Home Button */}
      <div className="w-full max-w-md mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-[#FF6B35] transition-colors duration-150 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform duration-150" />
          Back to CraveCart
        </Link>
      </div>

      <Suspense
        fallback={
          <div className="w-full max-w-md bg-white rounded-3xl p-10 border border-gray-100 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-[#FF6B35] animate-spin" />
          </div>
        }
      >
        <SignUpForm />
      </Suspense>
    </div>
  );
}
