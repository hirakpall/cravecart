"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  Store,
  BarChart3,
  Star,
  Settings,
  LogOut,
  Terminal,
  ArrowUpRight,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

interface AdminSidebarProps {
  adminProfile?: {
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
    label: "Dashboard",
    href: "/admin",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    label: "Restaurants",
    href: "/admin/restaurants",
    icon: Store,
    exact: false,
  },
  {
    label: "Menu Items",
    href: "/admin/menu",
    icon: UtensilsCrossed,
    exact: false,
  },
  {
    label: "Orders",
    href: "/admin/orders",
    icon: ShoppingBag,
    exact: false,
  },
  {
    label: "Reviews",
    href: "/admin/reviews",
    icon: Star,
    exact: false,
  },
  {
    label: "Analytics",
    href: "/admin/analytics",
    icon: BarChart3,
    exact: false,
  },
];

export default function AdminSidebar({
  adminProfile,
  onCloseMobile,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const { signOut } = useAuth();
  const [isDeveloperOwner, setIsDeveloperOwner] = useState(false);

  useEffect(() => {
    if (adminProfile?.id) {
      (supabase.from("developer_owners") as any)
        .select("user_id")
        .eq("user_id", adminProfile.id)
        .maybeSingle()
        .then(({ data }: { data: any }) => {
          if (data) {
            setIsDeveloperOwner(true);
          }
        });
    }
  }, [adminProfile?.id]);

  const handleLinkClick = () => {
    if (onCloseMobile) {
      onCloseMobile();
    }
  };

  const displayName =
    adminProfile?.full_name || adminProfile?.email?.split("@")[0] || "Admin";

  return (
    <aside className="w-64 bg-[#202020] text-white flex flex-col h-full select-none border-r border-[#2d2d2d]">
      {/* Brand & Portal Header */}
      <div className="p-6 flex items-center justify-between">
        <Link
          href="/admin"
          onClick={handleLinkClick}
          className="flex items-center gap-3 group"
        >
          {/* CraveCart Logo Mark */}
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF6B35] to-[#FF8C5A] flex items-center justify-center shadow-md shadow-[#FF6B35]/25 group-hover:scale-105 transition-transform duration-200">
            <span className="font-extrabold text-white text-xl leading-none font-display">
              C
            </span>
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight text-white font-display">
              CraveCart
            </span>
          </div>
        </Link>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-4 py-2 space-y-1.5 overflow-y-auto">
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
              className={`flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-150 ${
                isActive
                  ? "bg-[#FF6B35] text-white font-semibold shadow-md shadow-[#FF6B35]/25"
                  : "text-gray-400 hover:text-white hover:bg-white/5"
              }`}
            >
              <Icon
                className={`w-4 h-4 ${
                  isActive ? "text-white" : "text-gray-400 group-hover:text-white"
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}

        {/* Developer Console (if owner) */}
        {isDeveloperOwner && (
          <Link
            href="/developer"
            onClick={handleLinkClick}
            className="flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-semibold text-cyan-400 hover:text-cyan-300 hover:bg-cyan-950/40 border border-cyan-800/40 transition-colors mt-2"
          >
            <div className="flex items-center gap-2.5">
              <Terminal className="w-4 h-4 text-cyan-400" />
              <span>Developer</span>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-cyan-400" />
          </Link>
        )}

        {/* Customer Storefront Link */}
        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-between px-4 py-2.5 rounded-xl text-xs font-medium text-gray-400 hover:text-white hover:bg-white/5 transition-colors"
        >
          <div className="flex items-center gap-3">
            <Store className="w-4 h-4 text-gray-500" />
            <span>Customer Storefront</span>
          </div>
          <ArrowUpRight className="w-3.5 h-3.5 text-gray-500" />
        </Link>
      </nav>

      {/* Admin User Footer Card & Sign Out */}
      <div className="p-4 border-t border-[#2e2e2e] space-y-3">
        <div className="flex items-center gap-3 px-2">
          <div className="w-9 h-9 rounded-xl bg-[#2e2e2e] text-[#FF6B35] flex items-center justify-center font-bold text-xs border border-white/5 flex-shrink-0">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-white truncate">
              {displayName}
            </div>
            <div className="text-[10px] text-gray-400 truncate">
              {adminProfile?.email}
            </div>
          </div>
        </div>

        <button
          onClick={async () => {
            if (onCloseMobile) onCloseMobile();
            await signOut();
            window.location.href = "/admin/login";
          }}
          className="w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium text-gray-400 hover:text-red-400 hover:bg-white/5 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
