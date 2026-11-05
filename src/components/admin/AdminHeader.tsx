"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  ShieldCheck,
  ExternalLink,
  CircleDot,
} from "lucide-react";

interface AdminHeaderProps {
  adminProfile?: {
    id: string;
    email: string;
    full_name: string | null;
    role: string;
    avatar_url: string | null;
  } | null;
  onToggleMobileMenu: () => void;
}

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/admin": {
    title: "Dashboard Overview",
    subtitle: "Real-time metrics, order volume, and operations summary",
  },
  "/admin/orders": {
    title: "Order Management",
    subtitle: "Track, advance, and manage customer orders across all restaurants",
  },
  "/admin/menu": {
    title: "Menu Item Management",
    subtitle: "Catalog curation, pricing, availability toggles, and food items",
  },
  "/admin/restaurants": {
    title: "Restaurant Management",
    subtitle: "Partner listings, operating details, and storefront configurations",
  },
  "/admin/analytics": {
    title: "Analytics & Trends",
    subtitle: "Historical sales volume, revenue velocity, and customer insights",
  },
};

export default function AdminHeader({
  adminProfile,
  onToggleMobileMenu,
}: AdminHeaderProps) {
  const pathname = usePathname();

  // Find matching route info or default
  const routeInfo = ROUTE_TITLES[pathname] || {
    title: "Admin Portal",
    subtitle: "CraveCart Platform Management",
  };

  const displayName =
    adminProfile?.full_name ||
    adminProfile?.email?.split("@")[0] ||
    "Administrator";

  return (
    <header className="h-16 md:h-18 bg-white border-b border-gray-100 px-4 md:px-8 flex items-center justify-between sticky top-0 z-30 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
      {/* Left: Mobile Toggle & Page Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={onToggleMobileMenu}
          className="lg:hidden p-2 rounded-xl text-gray-600 hover:bg-orange-50 hover:text-[#FF6B35] transition-colors"
          aria-label="Toggle navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h1 className="text-base md:text-lg font-black text-[#202020] leading-tight">
            {routeInfo.title}
          </h1>
          <p className="text-[11px] md:text-xs text-gray-500 hidden sm:block">
            {routeInfo.subtitle}
          </p>
        </div>
      </div>

      {/* Right: Status Pill & Actions */}
      <div className="flex items-center gap-3">
        {/* Real-time DB Status Badge */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200/60">
          <CircleDot className="w-3 h-3 text-emerald-500 animate-pulse" />
          <span>Supabase Live</span>
        </div>

        {/* Storefront Link */}
        <Link
          href="/"
          target="_blank"
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:border-orange-300 hover:bg-orange-50/50 hover:text-[#FF6B35] transition-all"
        >
          <span>Storefront</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>

        {/* Admin Profile Pill */}
        <div className="flex items-center gap-2 pl-2 border-l border-gray-100">
          <div className="w-8 h-8 rounded-xl bg-orange-gradient text-white flex items-center justify-center font-bold text-xs shadow-sm">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="hidden xl:block text-left">
            <div className="text-xs font-bold text-[#202020] leading-none">
              {displayName}
            </div>
            <div className="text-[10px] text-orange-600 font-semibold uppercase tracking-wider mt-0.5">
              Admin
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
