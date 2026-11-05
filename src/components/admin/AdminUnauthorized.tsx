"use client";

import React from "react";
import Link from "next/link";
import { ShieldAlert, ArrowLeft, LogOut, Flame, Home } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface AdminUnauthorizedProps {
  userEmail: string;
  userRole?: string;
}

export default function AdminUnauthorized({
  userEmail,
  userRole = "customer",
}: AdminUnauthorizedProps) {
  const { signOut } = useAuth();

  return (
    <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-center items-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-[0_15px_40px_rgba(0,0,0,0.06)] border border-orange-100/80 p-8 text-center relative overflow-hidden">
        {/* Top orange gradient bar */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-[#FF6B35] via-amber-500 to-[#FF6B35]" />

        {/* Brand Icon */}
        <div className="w-16 h-16 mx-auto mb-6 rounded-2xl bg-red-50 border border-red-100 flex items-center justify-center text-red-500 shadow-inner">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-600 text-xs font-bold uppercase tracking-wider mb-3">
          Restricted Area
        </div>

        <h1 className="text-2xl font-black text-[#202020] tracking-tight mb-2">
          Admin Access Required
        </h1>

        <p className="text-sm text-gray-600 mb-6 leading-relaxed">
          The CraveCart Administrator Portal is restricted to authorized platform administrators.
          Your current account does not have administrative permissions.
        </p>

        {/* Account Details Box */}
        <div className="bg-orange-50/50 rounded-2xl p-4 border border-orange-100/60 mb-6 text-left">
          <div className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
            Current Session
          </div>
          <div className="text-sm font-bold text-[#202020] truncate">
            {userEmail}
          </div>
          <div className="flex items-center justify-between mt-2 pt-2 border-t border-orange-100/60 text-xs">
            <span className="text-gray-500">Assigned Role:</span>
            <span className="font-bold text-amber-700 uppercase bg-amber-100/70 px-2 py-0.5 rounded-md text-[10px]">
              {userRole}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <Link
            href="/"
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-[#FF6B35] hover:bg-[#e85a26] text-white font-bold text-sm rounded-xl shadow-md shadow-orange-500/20 transition-all duration-200"
          >
            <Home className="w-4 h-4" />
            Return to Storefront
          </Link>

          <button
            onClick={() => signOut()}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-sm rounded-xl transition-colors duration-200"
          >
            <LogOut className="w-4 h-4" />
            Sign Out & Switch Account
          </button>
        </div>

        <p className="text-[11px] text-gray-400 mt-6">
          If you believe you should have admin access, please contact the system administrator to promote your account role in Supabase.
        </p>
      </div>
    </div>
  );
}
