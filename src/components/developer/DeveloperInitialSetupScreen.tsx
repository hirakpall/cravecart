"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Terminal,
  ShieldAlert,
  Copy,
  Check,
  RotateCcw,
  ArrowLeft,
  Flame,
  ExternalLink,
} from "lucide-react";

interface DeveloperInitialSetupScreenProps {
  currentEmail?: string;
}

export default function DeveloperInitialSetupScreen({
  currentEmail = "your-email@example.com",
}: DeveloperInitialSetupScreenProps) {
  const [copied, setCopied] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const sqlSnippet = `-- Execute in Supabase SQL Editor to grant Developer Owner status
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.developer_owners TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.admin_access_requests TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_developer_owner() TO anon, authenticated, service_role;

DO $$
DECLARE
  v_email text := '${currentEmail}';
  v_user_id uuid;
BEGIN
  SELECT id INTO v_user_id FROM auth.users WHERE email = v_email;

  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'User not found in auth.users for email: %', v_email;
  END IF;

  -- 1. Register as Developer Owner
  INSERT INTO public.developer_owners (user_id)
  VALUES (v_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  -- 2. Upgrade profile role to admin
  UPDATE public.profiles
  SET role = 'admin', updated_at = now()
  WHERE id = v_user_id;

  RAISE NOTICE 'SUCCESS: % configured as Platform Developer Owner.', v_email;
END;
$$;`;

  const handleCopy = () => {
    navigator.clipboard.writeText(sqlSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    // Hard navigate with timestamp to bypass client router cache
    window.location.href = "/developer?t=" + Date.now();
  };

  return (
    <div className="min-h-screen bg-[#090D16] text-gray-100 flex flex-col justify-center items-center px-4 sm:px-6 py-12 relative overflow-hidden select-none">
      {/* Background ambient glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full pointer-events-none opacity-20"
        style={{
          background: "radial-gradient(circle, #06B6D4 0%, transparent 70%)",
          filter: "blur(100px)",
        }}
      />

      {/* Top Bar */}
      <div className="w-full max-w-2xl mb-6 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Storefront</span>
        </Link>
        <span className="text-[11px] font-mono text-cyan-400 border border-cyan-500/30 bg-cyan-950/60 px-2.5 py-1 rounded-full">
          Initial Owner Setup
        </span>
      </div>

      {/* Setup Card */}
      <div className="w-full max-w-2xl bg-[#0E131F] rounded-3xl border border-cyan-900/40 shadow-[0_20px_50px_rgba(0,0,0,0.6)] p-8 relative z-10">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-500/20 mb-4">
            <Terminal className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            Claim Developer Ownership
          </h1>
          <p className="text-xs text-gray-400 mt-2 max-w-md leading-relaxed">
            No platform developer owner is currently configured in the database.
            To claim Developer Owner privileges, execute the following SQL in your
            Supabase SQL Editor with your primary account.
          </p>
        </div>

        {/* SQL Command Preview Box */}
        <div className="relative mb-6 rounded-2xl bg-black/60 border border-cyan-950/80 p-4 font-mono text-xs text-cyan-300 overflow-x-auto">
          <button
            onClick={handleCopy}
            className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-sans transition-all"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400 font-bold">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy SQL</span>
              </>
            )}
          </button>
          <pre className="pr-20 text-[11px] leading-relaxed whitespace-pre-wrap">
            {sqlSnippet}
          </pre>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="w-full sm:flex-1 py-3 px-4 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-cyan-500/20 active:scale-[0.99] transition-all flex items-center justify-center gap-2"
          >
            <RotateCcw
              className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
            <span>Verify & Enter Control Center</span>
          </button>

          <Link
            href="/admin"
            className="w-full sm:w-auto py-3 px-5 bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-gray-300 rounded-xl transition-all text-center"
          >
            Operations Admin
          </Link>
        </div>
      </div>
    </div>
  );
}
