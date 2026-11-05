"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  UserCheck,
  Users,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowRight,
  Shield,
  RotateCcw,
  Sparkles,
  Loader2,
  ChevronRight,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface RequestItem {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  reason: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

interface AdminItem {
  id: string;
  full_name: string | null;
  email: string;
  created_at: string;
}

export default function DeveloperOverviewPage() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(null);

  // Stats
  const [pendingCount, setPendingCount] = useState(0);
  const [approvedCount, setApprovedCount] = useState(0);
  const [rejectedCount, setRejectedCount] = useState(0);
  const [adminCount, setAdminCount] = useState(0);
  const [ownerCount, setOwnerCount] = useState(0);

  // Recent data
  const [recentRequests, setRecentRequests] = useState<RequestItem[]>([]);
  const [recentAdmins, setRecentAdmins] = useState<AdminItem[]>([]);

  const fetchDashboardData = async () => {
    try {
      // 1. Fetch Request counts & recent items
      const { data: requests, error: reqError } = (await (
        supabase.from("admin_access_requests") as any
      )
        .select("id, user_id, full_name, email, reason, status, created_at")
        .order("created_at", { ascending: false })) as {
        data: RequestItem[] | null;
        error: any;
      };

      if (!reqError && requests) {
        setPendingCount(requests.filter((r) => r.status === "pending").length);
        setApprovedCount(requests.filter((r) => r.status === "approved").length);
        setRejectedCount(requests.filter((r) => r.status === "rejected").length);
        setRecentRequests(requests.slice(0, 5));
      }

      // 2. Fetch Administrators
      const { data: admins, error: adminError } = (await (
        supabase.from("profiles") as any
      )
        .select("id, full_name, email, created_at")
        .eq("role", "admin")
        .order("created_at", { ascending: false })) as {
        data: AdminItem[] | null;
        error: any;
      };

      if (!adminError && admins) {
        setAdminCount(admins.length);
        setRecentAdmins(admins.slice(0, 5));
      }

      // 3. Fetch Owner count
      const { data: owners } = (await (
        supabase.from("developer_owners") as any
      ).select("user_id")) as { data: { user_id: string }[] | null };

      if (owners) {
        setOwnerCount(owners.length);
      }
    } catch (err) {
      console.error("Error loading developer overview data:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleApprove = async (requestId: string) => {
    try {
      setActionLoadingId(requestId);
      setActionSuccessMessage(null);
      setActionErrorMessage(null);

      const { data, error } = await (supabase.rpc as any)(
        "approve_admin_access_request",
        {
          p_request_id: requestId,
        }
      );

      if (error) {
        throw new Error(error.message);
      }

      setActionSuccessMessage("Admin request approved successfully! User promoted to admin.");
      await fetchDashboardData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to approve request.";
      setActionErrorMessage(msg);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReject = async (requestId: string) => {
    try {
      setActionLoadingId(requestId);
      setActionSuccessMessage(null);
      setActionErrorMessage(null);

      const { data, error } = await (supabase.rpc as any)(
        "reject_admin_access_request",
        {
          p_request_id: requestId,
          p_rejection_reason: "Declined by Developer Owner via Control Center",
        }
      );

      if (error) {
        throw new Error(error.message);
      }

      setActionSuccessMessage("Admin request rejected. User remains customer.");
      await fetchDashboardData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to reject request.";
      setActionErrorMessage(msg);
    } finally {
      setActionLoadingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] gap-3">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
        <span className="text-xs text-gray-400 font-mono">
          Loading platform governance metrics...
        </span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Refresh Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-cyan-950/40 via-[#0E131F] to-blue-950/30 border border-cyan-500/20 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-black text-white tracking-tight">
              Platform Governance Dashboard
            </h2>
            <span className="text-[10px] font-mono bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded-full">
              OWNER EXCLUSIVE
            </span>
          </div>
          <p className="text-xs text-gray-400 mt-1">
            Developer approval system active. Only designated owners can approve, reject, or revoke administrative roles.
          </p>
        </div>

        <button
          onClick={() => {
            setRefreshing(true);
            fetchDashboardData();
          }}
          disabled={refreshing}
          className="self-start sm:self-auto flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-gray-300 transition-colors"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          <span>Refresh Live Data</span>
        </button>
      </div>

      {/* Notifications */}
      {actionSuccessMessage && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>{actionSuccessMessage}</span>
          </div>
          <button
            onClick={() => setActionSuccessMessage(null)}
            className="text-xs text-emerald-400 hover:text-emerald-200"
          >
            Dismiss
          </button>
        </div>
      )}

      {actionErrorMessage && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span>{actionErrorMessage}</span>
          </div>
          <button
            onClick={() => setActionErrorMessage(null)}
            className="text-xs text-red-400 hover:text-red-200"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Pending Requests */}
        <Link
          href="/developer/requests"
          className="p-5 rounded-2xl bg-[#0E131F] border border-cyan-900/30 hover:border-cyan-500/50 transition-all duration-200 group relative overflow-hidden"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            {pendingCount > 0 && (
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 animate-pulse">
                ACTION REQUIRED
              </span>
            )}
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {pendingCount}
          </div>
          <div className="text-xs text-gray-400 mt-1 flex items-center justify-between">
            <span>Pending Requests</span>
            <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-cyan-400 transition-colors" />
          </div>
        </Link>

        {/* Active Admins */}
        <Link
          href="/developer/admins"
          className="p-5 rounded-2xl bg-[#0E131F] border border-cyan-900/30 hover:border-cyan-500/50 transition-all duration-200 group"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-mono text-cyan-400">
              ROLE: ADMIN
            </span>
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {adminCount}
          </div>
          <div className="text-xs text-gray-400 mt-1 flex items-center justify-between">
            <span>Active Administrators</span>
            <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-cyan-400 transition-colors" />
          </div>
        </Link>

        {/* Total Processed Requests */}
        <div className="p-5 rounded-2xl bg-[#0E131F] border border-cyan-900/30">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <UserCheck className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-mono text-emerald-400">
              DECISIONS
            </span>
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {approvedCount + rejectedCount}
          </div>
          <div className="text-xs text-gray-400 mt-1 flex items-center justify-between">
            <span>
              {approvedCount} approved • {rejectedCount} rejected
            </span>
          </div>
        </div>

        {/* Platform Owners */}
        <div className="p-5 rounded-2xl bg-[#0E131F] border border-cyan-900/30">
          <div className="flex items-center justify-between mb-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/30 text-purple-400 flex items-center justify-center">
              <Shield className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-mono text-purple-400">
              ROOT
            </span>
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {ownerCount}
          </div>
          <div className="text-xs text-gray-400 mt-1">
            Configured Developer Owner(s)
          </div>
        </div>
      </div>

      {/* Main Split: Pending Queue + Active Admins Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Pending / Recent Requests Queue (2 cols) */}
        <div className="lg:col-span-2 rounded-2xl bg-[#0E131F] border border-cyan-900/30 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>Recent Admin Requests</span>
                {pendingCount > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-mono border border-amber-500/30">
                    {pendingCount} Pending
                  </span>
                )}
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Applicants who requested administrator access during registration
              </p>
            </div>
            <Link
              href="/developer/requests"
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {recentRequests.length === 0 ? (
            <div className="p-8 text-center rounded-xl bg-black/20 border border-white/5">
              <UserCheck className="w-8 h-8 text-gray-600 mx-auto mb-2" />
              <p className="text-xs text-gray-400">
                No admin access requests submitted yet.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {recentRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-xl bg-black/30 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-cyan-500/20 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-white truncate">
                        {req.full_name}
                      </span>
                      <span
                        className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded-md border ${
                          req.status === "pending"
                            ? "bg-amber-500/10 border-amber-500/30 text-amber-400"
                            : req.status === "approved"
                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                            : "bg-red-500/10 border-red-500/30 text-red-400"
                        }`}
                      >
                        {req.status}
                      </span>
                    </div>
                    <div className="text-xs text-gray-400 font-mono truncate">
                      {req.email}
                    </div>
                    {req.reason && (
                      <div className="text-xs text-gray-400 italic">
                        &ldquo;{req.reason}&rdquo;
                      </div>
                    )}
                    <div className="text-[10px] text-gray-400">
                      Requested {new Date(req.created_at).toLocaleString()}
                    </div>
                  </div>

                  {/* Actions for Pending Requests */}
                  {req.status === "pending" && (
                    <div className="flex items-center gap-2 flex-shrink-0 pt-2 sm:pt-0">
                      <button
                        onClick={() => handleApprove(req.id)}
                        disabled={actionLoadingId === req.id}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-sm flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {actionLoadingId === req.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>Approve</span>
                      </button>
                      <button
                        onClick={() => handleReject(req.id)}
                        disabled={actionLoadingId === req.id}
                        className="px-3 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900 border border-red-500/30 text-red-300 text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Active Administrators Preview (1 col) */}
        <div className="rounded-2xl bg-[#0E131F] border border-cyan-900/30 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-cyan-400" />
              <span>Platform Admins</span>
            </h3>
            <Link
              href="/developer/admins"
              className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
            >
              <span>Manage</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-2.5">
            {recentAdmins.map((admin) => (
              <div
                key={admin.id}
                className="p-3 rounded-xl bg-black/30 border border-white/5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">
                    {admin.full_name || "Administrator"}
                  </div>
                  <div className="text-[11px] font-mono text-gray-400 truncate">
                    {admin.email}
                  </div>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/30">
                  ADMIN
                </span>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <Link
              href="/developer/admins"
              className="w-full py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-gray-300 border border-white/10 flex items-center justify-center gap-2 transition-colors"
            >
              <span>View Full Directory & Revocation</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
