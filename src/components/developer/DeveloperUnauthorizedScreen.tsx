"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, LayoutDashboard, Store } from "lucide-react";

interface DeveloperUnauthorizedScreenProps {
  userEmail?: string;
}

export default function DeveloperUnauthorizedScreen({
  userEmail,
}: DeveloperUnauthorizedScreenProps) {
  return (
    <div className="min-h-screen bg-[#090D16] text-gray-100 flex flex-col justify-center items-center px-4 sm:px-6 py-12 relative overflow-hidden select-none">
      {/* Background ambient red glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full pointer-events-none opacity-10"
        style={{
          background: "radial-gradient(circle, #EF4444 0%, transparent 70%)",
          filter: "blur(100px)",
        }}
      />

      <div className="w-full max-w-md bg-[#0E131F] rounded-3xl border border-red-500/20 shadow-[0_20px_50px_rgba(0,0,0,0.6)] p-8 text-center relative z-10">
        <div className="w-16 h-16 bg-red-950/40 border border-red-500/30 rounded-2xl flex items-center justify-center mx-auto mb-5 text-red-400">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-950/50 border border-red-500/30 text-red-400 text-[11px] font-mono uppercase tracking-wider mb-3">
          403 Access Denied
        </div>

        <h1 className="text-xl font-black text-white tracking-tight">
          Developer Owner Privileges Required
        </h1>

        <p className="text-xs text-gray-400 mt-2 leading-relaxed">
          The Developer Control Center is strictly restricted to the designated
          platform developer owner. Standard customer and administrator accounts
          do not possess developer governance privileges.
        </p>

        {userEmail && (
          <div className="mt-4 p-2.5 rounded-xl bg-black/40 border border-white/5 text-[11px] font-mono text-gray-400 truncate">
            Current account: <span className="text-gray-200">{userEmail}</span>
          </div>
        )}

        <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
          <Link
            href="/admin"
            className="flex-1 py-3 px-4 bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs rounded-xl shadow-lg shadow-orange-500/20 transition-all flex items-center justify-center gap-2"
          >
            <LayoutDashboard className="w-4 h-4" />
            <span>Admin Dashboard</span>
          </Link>
          <Link
            href="/"
            className="flex-1 py-3 px-4 bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2"
          >
            <Store className="w-4 h-4" />
            <span>Storefront</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
