"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Phone,
  Mail,
  Shield,
  Save,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Package,
  MapPin,
  ChevronRight,
  Clock,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AddressManager from "@/components/checkout/AddressManager";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

export default function ProfilePage() {
  const router = useRouter();
  const { user, profile, loading: authLoading, refreshProfile } = useAuth();

  const [fullName, setFullName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [saving, setSaving] = useState<boolean>(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [orderCount, setOrderCount] = useState<number>(0);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push("/login?redirectTo=/profile");
      return;
    }

    if (profile) {
      setFullName(profile.full_name || "");
      setPhone(profile.phone || "");
    }

    // Fetch order count
    async function fetchOrderStats() {
      if (!user) return;
      const { count } = await supabase
        .from("orders")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id);
      if (count !== null) setOrderCount(count);
    }

    fetchOrderStats();
  }, [user, profile, authLoading, router]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setSaving(true);
      setErrorMsg(null);
      setSuccessMsg(null);

      const { error } = await (supabase
        .from("profiles") as any)
        .update({
          full_name: fullName.trim(),
          phone: phone.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);

      if (error) throw error;

      await refreshProfile();
      setSuccessMsg("Profile details updated successfully!");
      setTimeout(() => setSuccessMsg(null), 3500);
    } catch (err: unknown) {
      console.error("Failed to update profile:", err);
      setErrorMsg(err instanceof Error ? err.message : "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || !user) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
        <Navbar />
        <div className="flex-1 max-w-7xl mx-auto px-4 pt-28 pb-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-[#FF6B35]" />
          <p className="text-sm font-bold text-[#202020]">Loading account profile...</p>
        </div>
        <Footer />
      </div>
    );
  }

  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString("en-IN", {
        month: "short",
        year: "numeric",
      })
    : "Recent";

  return (
    <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-16">
        {/* Breadcrumb Navigation */}
        <div className="flex items-center gap-2 text-xs text-gray-500 mb-6">
          <Link href="/" className="hover:text-[#FF6B35] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
          <span className="font-bold text-[#202020]">Profile &amp; Addresses</span>
        </div>

        {/* Top Profile Summary Card */}
        <div className="relative overflow-hidden bg-white rounded-[28px] p-6 sm:p-8 border border-[#F0E4D8] shadow-premium mb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-[#FF6B35] to-amber-500 text-white font-black text-2xl sm:text-3xl flex items-center justify-center shadow-lg shadow-orange-500/25 flex-shrink-0">
                {(fullName || user.email || "U").charAt(0).toUpperCase()}
              </div>

              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="text-xl sm:text-2xl font-black text-[#202020] tracking-tight">
                    {fullName || "Valued Foodie"}
                  </h1>
                  <span className="bg-orange-50 text-orange-700 border border-orange-200/80 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                    {profile?.role || "Customer"}
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-gray-500 mt-1 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-gray-400" />
                  {user.email}
                </p>
                <div className="flex items-center gap-3 text-xs text-gray-400 mt-2 font-medium">
                  <span>Member since {memberSince}</span>
                  <span>•</span>
                  <span className="text-[#202020] font-bold">
                    {orderCount} {orderCount === 1 ? "order" : "orders"} placed
                  </span>
                </div>
              </div>
            </div>

            <Link
              href="/my-orders"
              className="btn-primary text-white text-xs font-black px-5 py-3 rounded-xl shadow-sm shadow-orange-500/20 inline-flex items-center gap-2 cursor-pointer active:scale-95 transition-all"
            >
              <Package className="w-4 h-4" />
              View Order History
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* 2-Column Responsive Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Personal Information Edit Form */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#F0E4D8] shadow-premium space-y-5">
              <div className="flex items-center gap-3 pb-3.5 border-b border-[#F5EBE1]">
                <div className="w-10 h-10 rounded-2xl bg-orange-50 flex items-center justify-center text-[#FF6B35] shadow-xs">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-[#202020] tracking-tight">
                    Personal Details
                  </h2>
                  <p className="text-xs text-gray-500">Update your profile info</p>
                </div>
              </div>

              {successMsg && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-[#FF6B35] text-xs font-bold text-[#202020] outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Phone Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g. +91 9876543210"
                      className="w-full pl-10 pr-4 py-3 rounded-2xl border border-gray-200 focus:border-[#FF6B35] text-xs font-bold text-[#202020] outline-none transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      value={user.email || ""}
                      disabled
                      className="w-full pl-10 pr-4 py-3 rounded-2xl border border-gray-200 bg-gray-50 text-xs text-gray-500 font-medium cursor-not-allowed"
                    />
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1">
                    Managed via Supabase Authentication
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3.5 btn-primary text-white font-black text-xs rounded-2xl flex items-center justify-center gap-2 shadow-sm shadow-orange-500/20 active:scale-98 transition-all cursor-pointer disabled:opacity-60"
                >
                  {saving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving Changes...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Save Profile Changes
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Right: Saved Addresses Manager */}
          <div className="lg:col-span-7 space-y-6">
            <AddressManager
              selectedAddressId={null}
              onSelectAddress={() => {}}
            />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
