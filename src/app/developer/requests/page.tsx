"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  UserCheck,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  Filter,
  RotateCcw,
  Loader2,
  MessageSquare,
  ShieldAlert,
  ChevronDown,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface AdminRequest {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  reason: string | null;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  reviewed_at: string | null;
  reviewed_by: string | null;
  rejection_reason: string | null;
}

export default function AdminRequestsManagementPage() {
  const [requests, setRequests] = useState<AdminRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");

  // Action states
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Reject Modal
  const [rejectingRequest, setRejectingRequest] = useState<AdminRequest | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");

  const fetchRequests = async () => {
    try {
      const { data, error } = (await (supabase.from("admin_access_requests") as any)
        .select("*")
        .order("created_at", { ascending: false })) as {
        data: AdminRequest[] | null;
        error: any;
      };

      if (error) throw error;
      setRequests(data || []);
    } catch (err: unknown) {
      console.error("Error fetching admin access requests:", err);
      const msg = err instanceof Error ? err.message : "Failed to load requests.";
      setErrorMessage(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleApprove = async (requestId: string) => {
    try {
      setActionLoadingId(requestId);
      setSuccessMessage(null);
      setErrorMessage(null);

      const { data, error } = await (supabase.rpc as any)(
        "approve_admin_access_request",
        {
          p_request_id: requestId,
        }
      );

      if (error) throw error;

      setSuccessMessage("Admin access request approved! User profile upgraded to admin.");
      await fetchRequests();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Approval failed.";
      setErrorMessage(msg);
    } finally {
      setActionLoadingId(null);
    }
  };

  const confirmReject = async () => {
    if (!rejectingRequest) return;

    try {
      setActionLoadingId(rejectingRequest.id);
      setSuccessMessage(null);
      setErrorMessage(null);

      const { data, error } = await (supabase.rpc as any)(
        "reject_admin_access_request",
        {
          p_request_id: rejectingRequest.id,
          p_rejection_reason: rejectionReason.trim() || "Declined by Developer Owner",
        }
      );

      if (error) throw error;

      setSuccessMessage("Admin request rejected. User remains a standard customer.");
      setRejectingRequest(null);
      setRejectionReason("");
      await fetchRequests();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Rejection failed.";
      setErrorMessage(msg);
    } finally {
      setActionLoadingId(null);
    }
  };

  // Filtered requests
  const filteredRequests = useMemo(() => {
    return requests.filter((req) => {
      // Status filter
      if (statusFilter !== "all" && req.status !== statusFilter) {
        return false;
      }
      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = req.full_name.toLowerCase().includes(q);
        const matchesEmail = req.email.toLowerCase().includes(q);
        const matchesReason = req.reason?.toLowerCase().includes(q);
        return matchesName || matchesEmail || matchesReason;
      }
      return true;
    });
  }, [requests, statusFilter, searchQuery]);

  const counts = useMemo(() => {
    return {
      all: requests.length,
      pending: requests.filter((r) => r.status === "pending").length,
      approved: requests.filter((r) => r.status === "approved").length,
      rejected: requests.filter((r) => r.status === "rejected").length,
    };
  }, [requests]);

  return (
    <div className="space-y-6">
      {/* Page Title & Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-cyan-400" />
            <span>Admin Access Requests</span>
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Review and grant administrator permissions to verified personnel.
          </p>
        </div>

        <button
          onClick={() => {
            setRefreshing(true);
            fetchRequests();
          }}
          disabled={refreshing}
          className="self-start sm:self-auto flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-gray-300 transition-colors"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          <span>Refresh Requests</span>
        </button>
      </div>

      {/* Notifications */}
      {successMessage && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
            <span>{successMessage}</span>
          </div>
          <button
            onClick={() => setSuccessMessage(null)}
            className="text-xs text-emerald-400 hover:text-emerald-200"
          >
            Dismiss
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-xs text-red-400 hover:text-red-200"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search and Tabs Bar */}
      <div className="p-4 rounded-2xl bg-[#0E131F] border border-cyan-900/30 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {(
            [
              { id: "pending", label: "Pending", count: counts.pending, color: "amber" },
              { id: "approved", label: "Approved", count: counts.approved, color: "emerald" },
              { id: "rejected", label: "Rejected", count: counts.rejected, color: "red" },
              { id: "all", label: "All Requests", count: counts.all, color: "cyan" },
            ] as const
          ).map((tab) => {
            const isSelected = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                  isSelected
                    ? "bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-sm"
                    : "text-gray-400 hover:text-white hover:bg-white/5 border border-transparent"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    isSelected
                      ? "bg-cyan-400 text-black font-black"
                      : "bg-white/10 text-gray-300"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Live Search */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500 transition-all"
          />
        </div>
      </div>

      {/* Requests Table / Cards List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
          <span className="text-xs text-gray-400 font-mono">
            Fetching access requests...
          </span>
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[#0E131F] border border-cyan-900/30">
          <UserCheck className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-gray-300">
            No requests found
          </h3>
          <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
            {searchQuery
              ? `No requests matching "${searchQuery}". Try clearing your search.`
              : `There are currently no ${statusFilter !== "all" ? statusFilter : ""} admin access requests.`}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRequests.map((req) => (
            <div
              key={req.id}
              className="p-5 rounded-2xl bg-[#0E131F] border border-cyan-900/30 hover:border-cyan-500/30 transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              {/* Applicant Details */}
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-white">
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
                  <span className="text-[11px] font-mono text-gray-400">
                    ID: {req.user_id.slice(0, 8)}...
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-400 font-mono">
                  <span>Email: <strong className="text-cyan-300 font-normal">{req.email}</strong></span>
                  <span>Requested: {new Date(req.created_at).toLocaleString()}</span>
                </div>

                {req.reason && (
                  <div className="p-3 rounded-xl bg-black/40 border border-white/5 text-xs text-gray-300 flex items-start gap-2">
                    <MessageSquare className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <span className="text-gray-400 text-[10px] uppercase font-bold block mb-0.5">
                        Applicant Notes
                      </span>
                      <span>{req.reason}</span>
                    </div>
                  </div>
                )}

                {req.rejection_reason && (
                  <div className="p-2.5 rounded-xl bg-red-950/30 border border-red-500/20 text-xs text-red-300">
                    <span className="font-bold text-[10px] uppercase block">
                      Rejection Reason
                    </span>
                    <span>{req.rejection_reason}</span>
                  </div>
                )}

                {req.reviewed_at && (
                  <div className="text-[10px] text-gray-400">
                    Decision recorded: {new Date(req.reviewed_at).toLocaleString()}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 flex-shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-white/5">
                {req.status === "pending" && (
                  <>
                    <button
                      onClick={() => handleApprove(req.id)}
                      disabled={actionLoadingId === req.id}
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md shadow-emerald-900/30 flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {actionLoadingId === req.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      )}
                      <span>Approve Request</span>
                    </button>

                    <button
                      onClick={() => {
                        setRejectingRequest(req);
                        setRejectionReason("");
                      }}
                      disabled={actionLoadingId === req.id}
                      className="px-4 py-2 rounded-xl bg-red-950/60 hover:bg-red-900 border border-red-500/30 text-red-300 text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </>
                )}

                {req.status === "approved" && (
                  <span className="px-3 py-1.5 rounded-xl bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Admin Active</span>
                  </span>
                )}

                {req.status === "rejected" && (
                  <span className="px-3 py-1.5 rounded-xl bg-red-950/40 border border-red-500/20 text-red-300 text-xs font-semibold flex items-center gap-1.5">
                    <XCircle className="w-3.5 h-3.5 text-red-400" />
                    <span>Declined</span>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Reject Confirmation Modal */}
      {rejectingRequest && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0E131F] rounded-3xl border border-red-500/30 shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-950/60 border border-red-500/30 flex items-center justify-center text-red-400">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Decline Admin Access Request
                </h3>
                <p className="text-xs text-gray-400">
                  {rejectingRequest.full_name} ({rejectingRequest.email})
                </p>
              </div>
            </div>

            <p className="text-xs text-gray-400 leading-relaxed">
              This will mark the request as rejected. The user will remain a standard customer and will not be permitted to sign into the Operations Admin Portal.
            </p>

            <div>
              <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-1.5">
                Rejection Note / Feedback (Optional)
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. Identity could not be verified; not authorized for ops role."
                rows={3}
                className="w-full p-3 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-red-500 transition-all resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRejectingRequest(null)}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-gray-300 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmReject}
                disabled={actionLoadingId === rejectingRequest.id}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors shadow-lg shadow-red-900/40 flex items-center gap-1.5 disabled:opacity-50"
              >
                {actionLoadingId === rejectingRequest.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                <span>Confirm Decline</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
