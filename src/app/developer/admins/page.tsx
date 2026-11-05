"use client";

import React, { useState, useEffect } from "react";
import {
  Users,
  Shield,
  ShieldAlert,
  UserX,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Loader2,
  Calendar,
  Mail,
  History,
  XCircle,
  Crown,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface AdminProfile {
  id: string;
  full_name: string | null;
  email: string;
  phone: string | null;
  role: string;
  created_at: string;
  updated_at: string;
  isOwner?: boolean;
}

interface AuditLogItem {
  id: string;
  user_id: string;
  full_name: string;
  email: string;
  status: "pending" | "approved" | "rejected";
  created_at: string;
  reviewed_at: string | null;
  rejection_reason: string | null;
}

export default function AdministratorManagementPage() {
  const [admins, setAdmins] = useState<AdminProfile[]>([]);
  const [owners, setOwners] = useState<string[]>([]);
  const [historyLogs, setHistoryLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Revocation state
  const [revokingAdmin, setRevokingAdmin] = useState<AdminProfile | null>(null);
  const [revokeReason, setRevokeReason] = useState("");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetchAdminData = async () => {
    try {
      // 1. Fetch Developer Owners
      const { data: ownersData } = (await (
        supabase.from("developer_owners") as any
      ).select("user_id")) as { data: { user_id: string }[] | null };

      const ownerIds = (ownersData || []).map((o) => o.user_id);
      setOwners(ownerIds);

      // 2. Fetch Administrators
      const { data: adminData, error: adminErr } = (await (
        supabase.from("profiles") as any
      )
        .select("id, full_name, email, phone, role, created_at, updated_at")
        .eq("role", "admin")
        .order("created_at", { ascending: false })) as {
        data: AdminProfile[] | null;
        error: any;
      };

      if (adminErr) throw adminErr;

      const annotatedAdmins = (adminData || []).map((adm) => ({
        ...adm,
        isOwner: ownerIds.includes(adm.id),
      }));

      setAdmins(annotatedAdmins);

      // 3. Fetch Request & Approval History Log
      const { data: historyData } = (await (
        supabase.from("admin_access_requests") as any
      )
        .select("id, user_id, full_name, email, status, created_at, reviewed_at, rejection_reason")
        .order("reviewed_at", { ascending: false, nullsFirst: false })
        .limit(20)) as { data: AuditLogItem[] | null };

      setHistoryLogs(historyData || []);
    } catch (err: unknown) {
      console.error("Error fetching administrators:", err);
      const msg = err instanceof Error ? err.message : "Failed to load admin directory.";
      setErrorMessage(msg);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const confirmRevoke = async () => {
    if (!revokingAdmin) return;

    try {
      setActionLoadingId(revokingAdmin.id);
      setSuccessMessage(null);
      setErrorMessage(null);

      const { data, error } = await (supabase.rpc as any)("revoke_admin_access", {
        p_target_user_id: revokingAdmin.id,
        p_reason: revokeReason.trim() || "Administrative access revoked by Platform Developer Owner",
      });

      if (error) throw error;

      setSuccessMessage(
        `Admin privileges for ${revokingAdmin.full_name || revokingAdmin.email} have been revoked. Account demoted to standard customer.`
      );
      setRevokingAdmin(null);
      setRevokeReason("");
      await fetchAdminData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Revocation failed.";
      setErrorMessage(msg);
    } finally {
      setActionLoadingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Title & Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-black text-white tracking-tight flex items-center gap-2">
            <Users className="w-5 h-5 text-cyan-400" />
            <span>Administrator Directory</span>
          </h2>
          <p className="text-xs text-gray-400 mt-1">
            Active platform administrators with operations portal access.
          </p>
        </div>

        <button
          onClick={() => {
            setRefreshing(true);
            fetchAdminData();
          }}
          disabled={refreshing}
          className="self-start sm:self-auto flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-gray-300 transition-colors"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          <span>Refresh Directory</span>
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

      {/* Administrators Grid */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
          <span className="text-xs text-gray-400 font-mono">
            Loading administrator list...
          </span>
        </div>
      ) : admins.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[#0E131F] border border-cyan-900/30">
          <Users className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-gray-300">
            No Administrators Configured
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            There are currently no active users with the admin role.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {admins.map((adm) => (
            <div
              key={adm.id}
              className={`p-5 rounded-2xl bg-[#0E131F] border transition-all flex flex-col justify-between ${
                adm.isOwner
                  ? "border-cyan-500/40 shadow-[0_0_20px_rgba(6,182,212,0.1)]"
                  : "border-cyan-900/30 hover:border-cyan-500/20"
              }`}
            >
              <div>
                {/* Header */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm text-white ${
                        adm.isOwner
                          ? "bg-gradient-to-br from-cyan-500 to-blue-600 shadow-md shadow-cyan-500/20"
                          : "bg-gradient-to-br from-[#FF6B35] to-amber-600 shadow-sm"
                      }`}
                    >
                      {adm.isOwner ? (
                        <Crown className="w-5 h-5 text-yellow-300" />
                      ) : (
                        <Shield className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-bold text-white flex items-center gap-1.5 truncate">
                        <span>{adm.full_name || "Administrator"}</span>
                      </div>
                      <div className="text-xs text-cyan-400 font-mono truncate">
                        {adm.email}
                      </div>
                    </div>
                  </div>

                  {adm.isOwner ? (
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-500/40 flex items-center gap-1">
                      <Crown className="w-3 h-3 text-yellow-300" />
                      OWNER
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-gray-300 border border-white/10">
                      ADMIN
                    </span>
                  )}
                </div>

                {/* Details */}
                <div className="space-y-1.5 py-3 border-y border-white/5 text-xs text-gray-400 font-mono">
                  <div className="flex items-center justify-between">
                    <span>User ID:</span>
                    <span className="text-gray-300">{adm.id.slice(0, 10)}...</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Joined:</span>
                    <span className="text-gray-300">
                      {new Date(adm.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  {adm.phone && (
                    <div className="flex items-center justify-between">
                      <span>Phone:</span>
                      <span className="text-gray-300">{adm.phone}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Revoke Action */}
              <div className="pt-4 mt-2">
                {adm.isOwner ? (
                  <div className="p-2.5 rounded-xl bg-cyan-950/40 border border-cyan-500/20 text-center text-[11px] font-mono text-cyan-300">
                    Platform Developer Owner (Immutable)
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setRevokingAdmin(adm);
                      setRevokeReason("");
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-red-950/40 hover:bg-red-950/80 border border-red-500/30 text-red-300 text-xs font-bold transition-all flex items-center justify-center gap-2 group"
                  >
                    <UserX className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                    <span>Revoke Admin Access</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Audit History Log Section */}
      <div className="rounded-2xl bg-[#0E131F] border border-cyan-900/30 p-6 space-y-4">
        <div className="flex items-center gap-2">
          <History className="w-5 h-5 text-cyan-400" />
          <h3 className="text-base font-bold text-white">
            Approval & Revocation Audit History
          </h3>
        </div>
        <p className="text-xs text-gray-400">
          Historical record of administrator access requests, approvals, and declinations.
        </p>

        {historyLogs.length === 0 ? (
          <div className="p-6 text-center text-xs text-gray-500 rounded-xl bg-black/20">
            No history logs recorded yet.
          </div>
        ) : (
          <div className="space-y-2.5">
            {historyLogs.map((log) => (
              <div
                key={log.id}
                className="p-3.5 rounded-xl bg-black/30 border border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs font-mono"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white">
                      {log.full_name}
                    </span>
                    <span className="text-gray-400">({log.email})</span>
                  </div>
                  <div className="text-[11px] text-gray-400">
                    Requested on: {new Date(log.created_at).toLocaleDateString()}
                    {log.reviewed_at && (
                      <> • Decision: {new Date(log.reviewed_at).toLocaleDateString()}</>
                    )}
                  </div>
                  {log.rejection_reason && (
                    <div className="text-[11px] text-red-400 italic">
                      Note: &ldquo;{log.rejection_reason}&rdquo;
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2 flex-shrink-0">
                  <span
                    className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold uppercase border ${
                      log.status === "approved"
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                        : log.status === "rejected"
                        ? "bg-red-500/10 border-red-500/30 text-red-400"
                        : "bg-amber-500/10 border-amber-500/30 text-amber-400"
                    }`}
                  >
                    {log.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Revocation Confirmation Modal */}
      {revokingAdmin && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#0E131F] rounded-3xl border border-red-500/30 shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-950/60 border border-red-500/30 flex items-center justify-center text-red-400">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Revoke Administrator Access
                </h3>
                <p className="text-xs text-gray-400">
                  {revokingAdmin.full_name || "Admin"} ({revokingAdmin.email})
                </p>
              </div>
            </div>

            <p className="text-xs text-gray-400 leading-relaxed">
              Are you sure you want to revoke admin privileges for this account?
              The user&apos;s role will immediately be demoted to <strong>customer</strong>,
              and future attempts to access the Operations Portal (`/admin/*`) will be blocked.
            </p>

            <div>
              <label className="block text-xs font-bold text-gray-300 uppercase tracking-wider mb-1.5">
                Revocation Reason (Optional)
              </label>
              <textarea
                value={revokeReason}
                onChange={(e) => setRevokeReason(e.target.value)}
                placeholder="e.g. Employee offboarded, permissions reassigned."
                rows={3}
                className="w-full p-3 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-red-500 transition-all resize-none"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setRevokingAdmin(null)}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-bold text-gray-300 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmRevoke}
                disabled={actionLoadingId === revokingAdmin.id}
                className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold transition-colors shadow-lg shadow-red-900/40 flex items-center gap-1.5 disabled:opacity-50"
              >
                {actionLoadingId === revokingAdmin.id ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <UserX className="w-3.5 h-3.5" />
                )}
                <span>Confirm Revocation</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
