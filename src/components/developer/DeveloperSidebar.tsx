"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Terminal,
  UserCheck,
  Users,
  LayoutDashboard,
  Store,
  LogOut,
  Shield,
  Flame,
  ArrowUpRight,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

interface DeveloperSidebarProps {
  ownerProfile?: {
    id: string;
    email: string;
    full_name: string | null;
    role: string;
    avatar_url: string | null;
  } | null;
  onCloseMobile?: () => void;
}

const NAV_ITEMS = [
  {
    label: "Overview",
    href: "/developer",
    icon: Terminal,
    exact: true,
  },
  {
    label: "Admin Requests",
    href: "/developer/requests",
    icon: UserCheck,
    exact: false,
  },
  {
    label: "Administrators",
    href: "/developer/admins",
    icon: Users,
    exact: false,
  },
];

export default function DeveloperSidebar({
  ownerProfile,
  onCloseMobile,
}: DeveloperSidebarProps) {
  const pathname = usePathname();
  const { signOut } = useAuth();

  const handleLinkClick = () => {
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  const displayName =
    ownerProfile?.full_name ||
    ownerProfile?.email?.split("@")[0] ||
    "Developer Owner";

  return (
    <aside className="w-64 bg-[#0E131F] border-r border-cyan-900/30 flex flex-col h-full select-none text-gray-200">
      {/* Brand & Developer Portal Header */}
      <div className="p-5 border-b border-cyan-950/60 flex items-center justify-between">
        <Link
          href="/developer"
          onClick={handleLinkClick}
          className="flex items-center gap-2.5 group"
        >
          <div className="relative w-9 h-9 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-cyan-500/20 group-hover:scale-105 transition-transform duration-200">
            <Terminal className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-black tracking-tight text-white">
                CRAVE<span className="text-cyan-400">DEV</span>
              </span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-[10px] bg-cyan-950/80 text-cyan-300 font-extrabold px-1.5 py-0.5 rounded-md uppercase tracking-wider border border-cyan-500/30 flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5 text-cyan-400" />
                Owner Console
              </span>
            </div>
          </div>
        </Link>
      </div>

      {/* Primary Navigation Links */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
          Governance & Access
        </div>

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={handleLinkClick}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                isActive
                  ? "bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 shadow-[0_0_15px_rgba(6,182,212,0.1)]"
                  : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive ? "text-cyan-400" : "text-gray-500"
                  }`}
                />
                <span>{item.label}</span>
              </div>
            </Link>
          );
        })}

        {/* Quick External Links Section */}
        <div className="pt-5 px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-gray-400">
          Platform Portals
        </div>

        <Link
          href="/admin"
          onClick={handleLinkClick}
          className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-gray-400 hover:text-orange-400 hover:bg-orange-950/20 border border-transparent hover:border-orange-500/20 transition-all duration-150 group"
        >
          <div className="flex items-center gap-2.5">
            <LayoutDashboard className="w-4 h-4 text-orange-400" />
            <span>Admin Operations</span>
          </div>
          <ArrowUpRight className="w-3.5 h-3.5 text-gray-500 group-hover:text-orange-400" />
        </Link>

        <Link
          href="/"
          onClick={handleLinkClick}
          className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-gray-400 hover:text-white hover:bg-white/5 transition-all duration-150 group"
        >
          <div className="flex items-center gap-2.5">
            <Store className="w-4 h-4 text-gray-500" />
            <span>Customer Storefront</span>
          </div>
          <ArrowUpRight className="w-3.5 h-3.5 text-gray-500 group-hover:text-white" />
        </Link>
      </nav>

      {/* Developer Owner Footer Card */}
      <div className="p-4 border-t border-cyan-950/60 bg-[#0B0F19]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white flex items-center justify-center font-bold text-xs shadow-md shadow-cyan-500/20 flex-shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate flex items-center gap-1">
                <span>{displayName}</span>
              </div>
              <div className="text-[10px] text-cyan-400 truncate font-mono">
                {ownerProfile?.email}
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={async () => {
            if (onCloseMobile) onCloseMobile();
            await signOut();
            window.location.href = "/admin/login";
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-red-400 bg-red-950/30 hover:bg-red-950/60 border border-red-500/20 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out Session</span>
        </button>
      </div>
    </aside>
  );
}
