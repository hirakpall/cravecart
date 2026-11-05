"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Terminal, ShieldAlert, CircleDot, ExternalLink } from "lucide-react";

interface DeveloperHeaderProps {
  ownerProfile?: {
    id: string;
    email: string;
    full_name: string | null;
    role: string;
    avatar_url: string | null;
  } | null;
  onToggleMobileMenu: () => void;
}

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/developer": {
    title: "Developer Control Center",
    subtitle: "Platform governance, owner privileges, and administrator authorization",
  },
  "/developer/requests": {
    title: "Admin Access Requests",
    subtitle: "Review, approve, or decline applicant administrator requests",
  },
  "/developer/admins": {
    title: "Administrator Management",
    subtitle: "Active administrators directory, access revocation, and audit log",
  },
};

export default function DeveloperHeader({
  ownerProfile,
  onToggleMobileMenu,
}: DeveloperHeaderProps) {
  const pathname = usePathname();

  const routeInfo = ROUTE_TITLES[pathname] || {
    title: "Developer Console",
    subtitle: "CraveCart Platform Administration",
  };

  return (
    <header className="h-16 md:h-18 bg-[#0E131F] border-b border-cyan-900/30 px-4 md:px-8 flex items-center justify-between sticky top-0 z-30 shadow-[0_4px_20px_rgba(0,0,0,0.3)]">
      {/* Left: Mobile Toggle & Page Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleMobileMenu}
          className="lg:hidden p-2 rounded-xl text-gray-400 hover:bg-white/5 hover:text-cyan-400 transition-colors"
          aria-label="Toggle navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-base md:text-lg font-black text-white leading-tight flex items-center gap-2">
            <span>{routeInfo.title}</span>
            <span className="hidden sm:inline-block text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-950/70 border border-cyan-500/30 text-cyan-400">
              OWNER PRIVILEGED
            </span>
          </h1>
          <p className="text-[11px] md:text-xs text-gray-400 hidden sm:block">
            {routeInfo.subtitle}
          </p>
        </div>
      </div>

      {/* Right: Security Status & Navigation */}
      <div className="flex items-center gap-3">
        {/* PostgreSQL Database Security Pulse */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-950/50 text-cyan-300 text-xs font-semibold border border-cyan-500/30 font-mono">
          <CircleDot className="w-3 h-3 text-cyan-400 animate-pulse" />
          <span>RLS Active</span>
        </div>

        {/* Quick Operations Portal Link */}
        <Link
          href="/admin"
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/10 text-xs font-bold text-gray-300 hover:border-orange-500/40 hover:bg-orange-500/10 hover:text-orange-400 transition-all"
        >
          <span>Operations Admin</span>
          <ExternalLink className="w-3.5 h-3.5 text-gray-400" />
        </Link>
      </div>
    </header>
  );
}
