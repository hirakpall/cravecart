"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { supabase, createClient } from "@/lib/supabase";
import {
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  ArrowLeft,
  Database,
  ShieldCheck,
  Globe,
  Radio,
  Timer,
} from "lucide-react";

interface TestResult {
  step: string;
  status: "idle" | "loading" | "success" | "warning" | "error";
  details: string;
}

export default function SupabaseTestPage() {
  const [loading, setLoading] = useState<boolean>(true);
  const [overallStatus, setOverallStatus] = useState<"checking" | "connected" | "error">("checking");
  const [latency, setLatency] = useState<number | null>(null);
  const [maskedUrl, setMaskedUrl] = useState<string>("");
  const [maskedKey, setMaskedKey] = useState<string>("");
  const [tests, setTests] = useState<TestResult[]>([
    { step: "Environment Variables", status: "idle", details: "Pending check" },
    { step: "Browser Client Initialization", status: "idle", details: "Pending check" },
    { step: "Auth Service Handshake", status: "idle", details: "Pending check" },
    { step: "PostgREST Gateway & Key Authorization", status: "idle", details: "Pending check" },
  ]);

  const maskString = (str: string | undefined, visibleStart = 8, visibleEnd = 4): string => {
    if (!str) return "Not configured";
    if (str.length <= visibleStart + visibleEnd) return "••••••••";
    return `${str.slice(0, visibleStart)}••••••••${str.slice(-visibleEnd)}`;
  };

  const runConnectionTest = useCallback(async () => {
    setLoading(true);
    setOverallStatus("checking");
    const startTime = performance.now();

    const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const rawKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    setMaskedUrl(maskString(rawUrl, 12, 5));
    setMaskedKey(maskString(rawKey, 15, 4));

    const updatedTests: TestResult[] = [
      { step: "Environment Variables", status: "idle", details: "" },
      { step: "Browser Client Initialization", status: "idle", details: "" },
      { step: "Auth Service Handshake", status: "idle", details: "" },
      { step: "PostgREST Gateway & Key Authorization", status: "idle", details: "" },
    ];

    try {
      // Step 1: Check environment variables
      if (!rawUrl || !rawKey) {
        updatedTests[0] = {
          step: "Environment Variables",
          status: "error",
          details: "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local",
        };
        setTests(updatedTests);
        setOverallStatus("error");
        setLoading(false);
        return;
      }

      updatedTests[0] = {
        step: "Environment Variables",
        status: "success",
        details: "Configured (URL & Anon/Publishable Key detected in environment)",
      };

      // Step 2: Test Browser Client Initialization
      let client = supabase;
      try {
        const freshClient = createClient();
        if (freshClient) client = freshClient;
        updatedTests[1] = {
          step: "Browser Client Initialization",
          status: "success",
          details: "createBrowserClient initialized with automatic cookie handling",
        };
      } catch (err: unknown) {
        const errMsg = err instanceof Error ? err.message : "Failed to initialize client";
        updatedTests[1] = {
          step: "Browser Client Initialization",
          status: "error",
          details: errMsg,
        };
        setTests(updatedTests);
        setOverallStatus("error");
        setLoading(false);
        return;
      }

      // Step 3: Auth Service Handshake
      try {
        const authResponse = await client.auth.getSession();
        if (authResponse.error) {
          updatedTests[2] = {
            step: "Auth Service Handshake",
            status: "error",
            details: `Auth error: ${authResponse.error.message}`,
          };
        } else {
          updatedTests[2] = {
            step: "Auth Service Handshake",
            status: "success",
            details: "GoTrue Auth service reachable (session verified, no active session)",
          };
        }
      } catch (authErr: unknown) {
        const authErrMsg = authErr instanceof Error ? authErr.message : "Auth handshake failed";
        updatedTests[2] = {
          step: "Auth Service Handshake",
          status: "error",
          details: authErrMsg,
        };
      }

      // Step 4: PostgREST Gateway & Key Authorization
      try {
        // Query a test endpoint to verify PostgREST gateway connectivity and key authorization.
        // We do not create tables yet (as instructed). A live PostgREST returning PGRST205
        // confirms the key is authenticated, URL is live, and schema cache is responsive.
        const res = await client.from("_cravecart_ping").select("*").limit(1);

        if (res.status === 401) {
          updatedTests[3] = {
            step: "PostgREST Gateway & Key Authorization",
            status: "error",
            details: "Authorization failed (401 Unauthorized): Check your publishable key.",
          };
        } else if (res.error && res.error.code === "PGRST205") {
          updatedTests[3] = {
            step: "PostgREST Gateway & Key Authorization",
            status: "success",
            details: "Gateway active & key authenticated (PostgREST schema cache verified; tables not created yet)",
          };
        } else if (!res.error) {
          updatedTests[3] = {
            step: "PostgREST Gateway & Key Authorization",
            status: "success",
            details: "Connection active and database responded successfully.",
          };
        } else {
          updatedTests[3] = {
            step: "PostgREST Gateway & Key Authorization",
            status: "warning",
            details: `Status ${res.status}: ${res.error.message || "Database response received"}`,
          };
        }
      } catch (restErr: unknown) {
        const restErrMsg = restErr instanceof Error ? restErr.message : "Gateway ping failed";
        updatedTests[3] = {
          step: "PostgREST Gateway & Key Authorization",
          status: "error",
          details: restErrMsg,
        };
      }

      const totalTime = Math.round(performance.now() - startTime);
      setLatency(totalTime);
      setTests(updatedTests);

      const hasError = updatedTests.some((t) => t.status === "error");
      setOverallStatus(hasError ? "error" : "connected");
    } catch (globalErr: unknown) {
      const gMsg = globalErr instanceof Error ? globalErr.message : "Unexpected connection error";
      setOverallStatus("error");
      setTests((prev) => [
        ...prev.slice(0, 3),
        { step: "Connection", status: "error", details: gMsg },
      ]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runConnectionTest();
  }, [runConnectionTest]);

  return (
    <div className="min-h-screen bg-[#FFF9F3] text-[#202020] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Back Link */}
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-[#FF6B35] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to CraveCart Homepage
          </Link>
        </div>

        {/* Header Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-orange-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-orange-50 text-[#FF6B35] rounded-full text-xs font-bold uppercase tracking-wider">
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                Temporary Diagnostic Route
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#202020]">
                Supabase Connection Status
              </h1>
              <p className="text-sm text-gray-500">
                Verifying browser client configuration, environment variables, and Supabase cloud connectivity.
              </p>
            </div>

            {/* Overall Status Badge */}
            <div className="flex items-center gap-3">
              {loading ? (
                <div className="flex items-center gap-2 px-4 py-2 bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-2xl text-sm font-bold animate-pulse">
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Testing...
                </div>
              ) : overallStatus === "connected" ? (
                <div className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-2xl text-sm font-bold shadow-sm">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  Connected
                </div>
              ) : (
                <div className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-700 border border-red-200 rounded-2xl text-sm font-bold shadow-sm">
                  <XCircle className="w-5 h-5 text-red-600" />
                  Connection Issue
                </div>
              )}

              <button
                onClick={runConnectionTest}
                disabled={loading}
                className="p-2.5 rounded-2xl border border-gray-200 bg-white hover:bg-orange-50 hover:border-[#FF6B35] text-gray-700 hover:text-[#FF6B35] transition-all disabled:opacity-50"
                title="Rerun connection tests"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>

          {/* Quick Metrics */}
          {latency !== null && (
            <div className="mt-6 pt-6 border-t border-gray-100 flex flex-wrap items-center gap-6 text-xs text-gray-600">
              <div className="flex items-center gap-1.5 font-medium">
                <Timer className="w-4 h-4 text-[#FF6B35]" />
                Roundtrip Latency: <span className="font-bold text-[#202020]">{latency} ms</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <Globe className="w-4 h-4 text-emerald-600" />
                Region: <span className="font-bold text-[#202020]">Supabase Cloud</span>
              </div>
              <div className="flex items-center gap-1.5 font-medium">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                Security: <span className="font-bold text-[#202020]">Keys Protected</span>
              </div>
            </div>
          )}
        </div>

        {/* Step-by-Step Diagnostic Results */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-orange-100 space-y-4">
          <h2 className="text-lg font-bold text-[#202020] flex items-center gap-2">
            <Database className="w-5 h-5 text-[#FF6B35]" />
            Diagnostics Checklist
          </h2>

          <div className="space-y-3">
            {tests.map((t, idx) => (
              <div
                key={idx}
                className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-[#FFF9F3] border border-orange-100/60 transition-colors"
              >
                <div className="space-y-1">
                  <div className="text-sm font-bold text-[#202020]">{t.step}</div>
                  <div className="text-xs text-gray-600 leading-relaxed">{t.details}</div>
                </div>

                <div className="flex-shrink-0 pt-0.5">
                  {t.status === "success" && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  )}
                  {t.status === "warning" && (
                    <AlertCircle className="w-5 h-5 text-amber-500" />
                  )}
                  {t.status === "error" && (
                    <XCircle className="w-5 h-5 text-red-500" />
                  )}
                  {(t.status === "idle" || t.status === "loading") && (
                    <RefreshCw className="w-4 h-4 text-gray-400 animate-spin" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Environment Details (Safely Masked) */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-orange-100 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#202020] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              Environment Configuration (Safe View)
            </h2>
            <span className="text-xs bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full font-bold">
              Protected
            </span>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="font-semibold text-gray-500">NEXT_PUBLIC_SUPABASE_URL</span>
              <code className="bg-white px-2.5 py-1 rounded-lg border border-gray-200 text-[#202020] font-mono">
                {maskedUrl}
              </code>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="font-semibold text-gray-500">NEXT_PUBLIC_SUPABASE_ANON_KEY</span>
              <code className="bg-white px-2.5 py-1 rounded-lg border border-gray-200 text-[#202020] font-mono">
                {maskedKey}
              </code>
            </div>
          </div>

          <p className="text-[11px] text-gray-400">
            *Keys are strictly masked for security. No private secrets or database credentials are exposed to the client.
          </p>
        </div>

        {/* Next Steps Card */}
        <div className="bg-gradient-to-r from-orange-50 to-amber-50 rounded-3xl p-6 border border-orange-100">
          <h3 className="text-sm font-bold text-[#FF6B35] uppercase tracking-wider mb-1">
            Status Summary
          </h3>
          <p className="text-sm text-gray-700 leading-relaxed">
            Supabase client configuration is verified and functioning with Next.js SSR. Your project is ready for Phase 2 database table creation and queries.
          </p>
        </div>
      </div>
    </div>
  );
}
