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
  Flame,
  ArrowUpRight,
  LogOut,
  ShieldCheck,
  ChevronRight,
  Terminal,
  Star,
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
    label: "Overview",
    href: "/admin",
    icon: LayoutDashboard,
    exact: true,
  },
  {
    label: "Orders",
    href: "/admin/orders",
    icon: ShoppingBag,
    exact: false,
  },
  {
    label: "Menu Items",
    href: "/admin/menu",
    icon: UtensilsCrossed,
    exact: false,
  },
  {
    label: "Restaurants",
    href: "/admin/restaurants",
    icon: Store,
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

  const displayName = adminProfile?.full_name || adminProfile?.email?.split("@")[0] || "Admin";

  return (
    <aside className="w-64 bg-white border-r border-gray-100 flex flex-col h-full select-none">
      {/* Brand & Portal Header */}
      <div className="p-5 border-b border-gray-100 flex items-center justify-between">
        <Link
          href="/admin"
          onClick={handleLinkClick}
          className="flex items-center gap-2.5 group"
        >
          <div className="relative w-9 h-9 bg-orange-gradient rounded-xl flex items-center justify-center shadow-md group-hover:scale-105 transition-transform duration-200">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-black tracking-tight text-[#202020]">
                CRAVE<span className="text-[#FF6B35]">CART</span>
              </span>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-[10px] bg-orange-100 text-[#FF6B35] font-extrabold px-1.5 py-0.2 rounded-md uppercase tracking-wider">
                Admin Portal
              </span>
            </div>
          </div>
        </Link>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        <div className="px-3 py-1.5 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
          Management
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
                  ? "bg-[#FF6B35] text-white shadow-md shadow-orange-500/25 font-bold"
                  : "text-gray-600 hover:text-[#202020] hover:bg-orange-50/60"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 ${
                    isActive ? "text-white" : "text-gray-400 group-hover:text-[#FF6B35]"
                  }`}
                />
                <span>{item.label}</span>
              </div>
              {isActive && <ChevronRight className="w-3.5 h-3.5 text-white/80" />}
            </Link>
          );
        })}

        <div className="pt-4 px-3 py-1.5 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
          Quick Access
        </div>

        {isDeveloperOwner && (
          <Link
            href="/developer"
            onClick={handleLinkClick}
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold text-cyan-700 bg-cyan-50 hover:bg-cyan-100/80 border border-cyan-200/60 transition-colors mb-1"
          >
            <div className="flex items-center gap-2.5">
              <Terminal className="w-4 h-4 text-cyan-600" />
              <span>Developer Console</span>
            </div>
            <ArrowUpRight className="w-3.5 h-3.5 text-cyan-600" />
          </Link>
        )}

        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:text-[#FF6B35] hover:bg-orange-50/60 transition-colors"
        >
          <div className="flex items-center gap-3">
            <Store className="w-4 h-4 text-gray-400" />
            <span>Customer Storefront</span>
          </div>
          <ArrowUpRight className="w-3.5 h-3.5 text-gray-400" />
        </Link>
      </nav>

      {/* Admin User Footer Card */}
      <div className="p-4 border-t border-gray-100 bg-[#FFF9F3]/60">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#FF6B35] to-amber-500 text-white flex items-center justify-center font-bold text-xs shadow-sm flex-shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#202020] truncate">
                {displayName}
              </div>
              <div className="text-[10px] text-gray-500 truncate flex items-center gap-1">
                <span>{adminProfile?.email}</span>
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
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100/70 border border-red-100 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
