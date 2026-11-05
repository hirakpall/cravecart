"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Flame,
  ShieldAlert,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";

export default function AdminLoginPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // If already logged in, redirect based on role
  useEffect(() => {
    if (!authLoading && user) {
      if (profile?.role === "admin") {
        router.replace("/admin");
      } else if (profile?.role === "customer") {
        // Redirect customer accounts away from admin routes
        router.replace("/");
      }
    }
  }, [user, profile, authLoading, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage("Please enter your administrator email.");
      return;
    }
    if (!/\S+@\S+\.\S+/.test(trimmedEmail)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setErrorMessage("Please enter your password.");
      return;
    }

    try {
      setIsSubmitting(true);

      // 1. Authenticate with Supabase Auth
      const { data: authData, error: authError } =
        await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

      if (authError || !authData.user) {
        // Generic error message: do not reveal email existence or role
        setErrorMessage("Invalid credentials. Please verify your email and password.");
        setIsSubmitting(false);
        return;
      }

      // 2. Verify user's administrative role in profiles table
      const { data: profileData, error: profileError } = (await (
        supabase.from("profiles") as any
      )
        .select("role")
        .eq("id", authData.user.id)
        .single()) as { data: { role: string } | null; error: any };

      if (profileError || !profileData || profileData.role !== "admin") {
        // Check if user has an admin access request submitted
        const { data: requestData } = (await (
          supabase.from("admin_access_requests") as any
        )
          .select("status, rejection_reason")
          .eq("user_id", authData.user.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle()) as {
          data: { status: string; rejection_reason: string | null } | null;
        };

        // Immediately revoke session so non-admin account is not kept logged into the admin portal
        await supabase.auth.signOut();

        if (requestData?.status === "pending") {
          setErrorMessage(
            "Your admin access request is currently pending review and approval by the platform developer owner. You will be able to access the operations portal once approved."
          );
          setIsSubmitting(false);
          return;
        }

        if (requestData?.status === "rejected") {
          setErrorMessage(
            requestData.rejection_reason
              ? `Your request for admin access was declined: "${requestData.rejection_reason}".`
              : "Your request for admin access was reviewed and declined. Please contact the platform developer owner."
          );
          setIsSubmitting(false);
          return;
        }

        // Generic error message for ordinary non-admin accounts to prevent role probing
        setErrorMessage("Invalid credentials. Please verify your email and password.");
        setIsSubmitting(false);
        return;
      }

      // 3. Authorized Administrator
      setSuccessMessage("Administrator verified. Entering CraveCart Operations Portal...");
      setTimeout(() => {
        router.push("/admin");
        router.refresh();
      }, 500);
    } catch (err: unknown) {
      console.error("Admin sign-in error:", err);
      setErrorMessage("An unexpected authentication error occurred. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#18181B] text-gray-100 flex flex-col justify-center items-center px-4 sm:px-6 lg:px-8 py-12 relative overflow-hidden select-none">
      {/* Subtle ambient glow behind card */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full pointer-events-none opacity-20"
        style={{
          background: "radial-gradient(circle, #FF6B35 0%, transparent 70%)",
          filter: "blur(90px)",
        }}
      />

      {/* Back to Storefront Link */}
      <div className="w-full max-w-md mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Storefront</span>
        </Link>

        <span className="text-[10px] uppercase font-bold tracking-widest text-gray-500">
          Admin Portal v2.0
        </span>
      </div>

      {/* Admin Login Card */}
      <div className="w-full max-w-md bg-[#202024] rounded-3xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] p-8 relative z-10">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="relative w-14 h-14 bg-gradient-to-br from-[#FF6B35] to-amber-600 rounded-2xl flex items-center justify-center shadow-lg shadow-orange-500/20 mb-4">
            <Flame className="w-7 h-7 text-white" />
            <ShieldCheck className="w-4 h-4 text-white/90 absolute -bottom-1 -right-1" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-orange-400 text-[11px] font-extrabold uppercase tracking-wider mb-2">
            Restricted Platform Access
          </div>

          <h1 className="text-2xl font-black text-white tracking-tight">
            Administrator Sign In
          </h1>
          <p className="text-xs text-gray-400 mt-1 max-w-xs">
            Authenticate with verified platform credentials to access operations management.
          </p>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-5 p-3.5 bg-red-950/40 border border-red-500/30 rounded-2xl flex items-center gap-2.5 text-red-200 text-xs animate-shake">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span className="leading-snug">{errorMessage}</span>
          </div>
        )}

        {/* Success Alert */}
        {successMessage && (
          <div className="mb-5 p-3.5 bg-emerald-950/40 border border-emerald-500/30 rounded-2xl flex items-center gap-2.5 text-emerald-200 text-xs">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email */}
          <div>
            <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-1.5">
              Admin Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="admin@cravecart.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSubmitting}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-black/40 border border-white/10 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-[#FF6B35] focus:ring-1 focus:ring-[#FF6B35] transition-all disabled:opacity-50"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isSubmitting}
                className="w-full pl-10 pr-11 py-3 rounded-xl bg-black/40 border border-white/10 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:border-[#FF6B35] focus:ring-1 focus:ring-[#FF6B35] transition-all disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors"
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

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-2 py-3.5 px-4 bg-gradient-to-r from-[#FF6B35] to-orange-600 hover:from-[#e85a26] hover:to-orange-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-orange-500/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying Credentials...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Authenticate Session</span>
                <ArrowRight className="w-4 h-4 ml-1" />
              </>
            )}
          </button>
        </form>

        {/* Security Audit Notice */}
        <div className="mt-8 pt-6 border-t border-white/5 text-center">
          <p className="text-[11px] text-gray-500 leading-relaxed">
            Public registration for administrative privileges is disabled.
            All access logs, sessions, and database operations are strictly audited.
          </p>
        </div>
      </div>
    </div>
  );
}
