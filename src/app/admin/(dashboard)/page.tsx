"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  ShoppingBag,
  IndianRupee,
  Clock,
  Truck,
  Users,
  Store,
  ArrowRight,
  RefreshCw,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  XCircle,
  ChefHat,
  Package,
  Plus,
  UtensilsCrossed,
  Layers,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface DashboardMetrics {
  totalOrders: number;
  totalRevenue: number;
  pendingOrders: number;
  activeOrders: number;
  totalCustomers: number;
  totalRestaurants: number;
  statusCounts: Record<string, number>;
}

interface RecentOrder {
  id: string;
  order_number: string;
  created_at: string;
  status: string;
  total_amount: number;
  restaurant_name: string;
  payment_method: string;
  payment_status: string;
}

interface DailyTrend {
  date: string;
  label: string;
  orders: number;
  revenue: number;
}

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalOrders: 0,
    totalRevenue: 0,
    pendingOrders: 0,
    activeOrders: 0,
    totalCustomers: 0,
    totalRestaurants: 0,
    statusCounts: {},
  });
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [dailyTrends, setDailyTrends] = useState<DailyTrend[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    try {
      setError(null);

      // 1. Fetch Orders with Restaurants
      const { data: orders, error: ordersErr } = (await (supabase.from("orders") as any)
        .select(`
          id,
          order_number,
          created_at,
          status,
          total_amount,
          restaurant_id,
          restaurants (
            name
          )
        `)
        .order("created_at", { ascending: false })) as { data: any[] | null; error: any };

      if (ordersErr) throw ordersErr;

      // 2. Fetch Payments to verify completed revenue
      const { data: payments, error: paymentsErr } = (await (supabase.from("payments") as any)
        .select("order_id, amount, status, payment_method")) as {
        data: any[] | null;
        error: any;
      };

      if (paymentsErr) throw paymentsErr;

      // 3. Fetch Customers count
      const { count: customersCount, error: custErr } = (await (supabase.from("profiles") as any)
        .select("id", { count: "exact", head: true })
        .eq("role", "customer")) as { count: number | null; error: any };

      if (custErr) throw custErr;

      // 4. Fetch Restaurants count
      const { count: restCount, error: restErr } = (await (supabase.from("restaurants") as any)
        .select("id", { count: "exact", head: true })) as {
        count: number | null;
        error: any;
      };

      if (restErr) throw restErr;

      // Calculate KPI metrics
      const allOrders = orders || [];
      const totalOrders = allOrders.length;

      // Revenue: payments with status = 'completed' OR orders that are delivered
      const paymentByOrder = new Map<string, { status: string; method: string }>();
      (payments || []).forEach((p: any) => {
        paymentByOrder.set(p.order_id, {
          status: p.status,
          method: p.payment_method,
        });
      });

      let calculatedRevenue = 0;
      const statusCounts: Record<string, number> = {
        placed: 0,
        confirmed: 0,
        preparing: 0,
        out_for_delivery: 0,
        delivered: 0,
        cancelled: 0,
      };

      allOrders.forEach((o: any) => {
        const pInfo = paymentByOrder.get(o.id);
        const isPaid = pInfo?.status === "completed" || o.status === "delivered";
        if (isPaid && o.status !== "cancelled") {
          calculatedRevenue += Number(o.total_amount) || 0;
        }

        if (statusCounts[o.status] !== undefined) {
          statusCounts[o.status]++;
        }
      });

      const pendingOrders = (statusCounts["placed"] || 0) + (statusCounts["confirmed"] || 0);
      const activeOrders =
        (statusCounts["preparing"] || 0) + (statusCounts["out_for_delivery"] || 0);

      // Build Recent Orders
      const recent: RecentOrder[] = allOrders.slice(0, 6).map((o: any) => {
        const pInfo = paymentByOrder.get(o.id);
        const restName = o.restaurants?.name || "Restaurant";

        return {
          id: o.id,
          order_number: o.order_number,
          created_at: o.created_at,
          status: o.status,
          total_amount: Number(o.total_amount) || 0,
          restaurant_name: restName,
          payment_method: pInfo?.method || "cod",
          payment_status: pInfo?.status || "pending",
        };
      });

      // Calculate last 7 days trends
      const daysMap = new Map<string, { orders: number; revenue: number; label: string }>();
      const now = new Date();
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const key = d.toISOString().split("T")[0];
        const label = d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" });
        daysMap.set(key, { orders: 0, revenue: 0, label });
      }

      allOrders.forEach((o: any) => {
        const key = o.created_at.split("T")[0];
        if (daysMap.has(key)) {
          const entry = daysMap.get(key)!;
          entry.orders++;
          const pInfo = paymentByOrder.get(o.id);
          const isPaid = pInfo?.status === "completed" || o.status === "delivered";
          if (isPaid && o.status !== "cancelled") {
            entry.revenue += Number(o.total_amount) || 0;
          }
        }
      });

      const trends: DailyTrend[] = [];
      daysMap.forEach((val, key) => {
        trends.push({
          date: key,
          label: val.label,
          orders: val.orders,
          revenue: val.revenue,
        });
      });

      setMetrics({
        totalOrders,
        totalRevenue: calculatedRevenue,
        pendingOrders,
        activeOrders,
        totalCustomers: customersCount || 0,
        totalRestaurants: restCount || 0,
        statusCounts,
      });
      setRecentOrders(recent);
      setDailyTrends(trends);
    } catch (err: unknown) {
      console.error("Error fetching dashboard metrics:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load dashboard metrics from database."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "placed":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "confirmed":
        return "bg-sky-50 text-sky-700 border-sky-200";
      case "preparing":
        return "bg-amber-50 text-amber-700 border-amber-200";
      case "out_for_delivery":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "delivered":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "cancelled":
        return "bg-rose-50 text-rose-700 border-rose-200";
      default:
        return "bg-gray-50 text-gray-700 border-gray-200";
    }
  };

  // Find max values for chart scale
  const maxOrders = Math.max(...dailyTrends.map((t) => t.orders), 5);
  const maxRevenue = Math.max(...dailyTrends.map((t) => t.revenue), 1000);

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Top Banner & Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#202020] tracking-tight">
            System Overview
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Real-time operations, verified revenue, and current restaurant activities.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handleManualRefresh}
            disabled={refreshing || loading}
            className="flex items-center gap-2 px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-700 hover:border-orange-200 hover:text-[#FF6B35] shadow-sm transition-all duration-150 disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-[#FF6B35]" : ""}`}
            />
            <span>{refreshing ? "Updating..." : "Refresh Live Data"}</span>
          </button>

          <Link
            href="/admin/orders"
            className="flex items-center gap-1.5 px-4 py-2 bg-[#FF6B35] text-white rounded-xl text-xs font-bold shadow-md shadow-orange-500/20 hover:bg-[#e85a26] transition-all"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Manage Orders</span>
          </Link>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 text-red-700 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-bold">Error loading live data: </span>
            {error}
          </div>
          <button
            onClick={handleManualRefresh}
            className="text-xs font-bold underline hover:no-underline"
          >
            Retry
          </button>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {/* Total Orders */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Total Orders
            </span>
            <div className="w-8 h-8 rounded-lg bg-orange-50 text-[#FF6B35] flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#202020]">
            {loading ? "..." : metrics.totalOrders}
          </div>
          <div className="text-[11px] text-gray-400 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3 text-emerald-500" />
            <span>Lifetime placed</span>
          </div>
        </div>

        {/* Total Verified Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Total Revenue
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#202020]">
            {loading ? "..." : `₹${metrics.totalRevenue.toLocaleString("en-IN")}`}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">
            Verified completed
          </div>
        </div>

        {/* Pending Orders */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Pending
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-blue-600">
            {loading ? "..." : metrics.pendingOrders}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">
            Placed & Confirmed
          </div>
        </div>

        {/* Active Orders */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Active Orders
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-amber-600">
            {loading ? "..." : metrics.activeOrders}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">
            Kitchen & Delivery
          </div>
        </div>

        {/* Total Customers */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Customers
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#202020]">
            {loading ? "..." : metrics.totalCustomers}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">
            Active accounts
          </div>
        </div>

        {/* Total Restaurants */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Restaurants
            </span>
            <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
              <Store className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#202020]">
            {loading ? "..." : metrics.totalRestaurants}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">
            Partner outlets
          </div>
        </div>
      </div>

      {/* Visual Analytics & Status Funnel Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Weekly Revenue & Volume Chart */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div>
              <h3 className="text-base font-bold text-[#202020]">
                7-Day Order Volume & Revenue Trend
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Daily order volume distribution and gross revenue
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-[#FF6B35]" />
                <span className="text-gray-600 font-medium">Orders Count</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-emerald-500" />
                <span className="text-gray-600 font-medium">Revenue (₹)</span>
              </div>
            </div>
          </div>

          {/* SVG Chart Display */}
          <div className="h-64 w-full flex items-end gap-3 pt-6 pb-2 px-2 border-b border-gray-100">
            {dailyTrends.map((day) => {
              const orderHeightPercent = Math.max(
                Math.round((day.orders / maxOrders) * 100),
                day.orders > 0 ? 12 : 4
              );
              const revenueHeightPercent = Math.max(
                Math.round((day.revenue / maxRevenue) * 100),
                day.revenue > 0 ? 12 : 4
              );

              return (
                <div
                  key={day.date}
                  className="flex-1 flex flex-col items-center h-full justify-end group relative"
                >
                  {/* Tooltip */}
                  <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-opacity bg-[#202020] text-white text-[11px] py-1 px-2.5 rounded-lg shadow-lg pointer-events-none whitespace-nowrap z-20">
                    <div>{day.label}</div>
                    <div className="font-bold">
                      {day.orders} orders • ₹{day.revenue.toLocaleString("en-IN")}
                    </div>
                  </div>

                  {/* Bars Container */}
                  <div className="w-full flex items-end justify-center gap-1.5 h-full pb-1">
                    {/* Orders Bar */}
                    <div
                      style={{ height: `${orderHeightPercent}%` }}
                      className="w-1/2 max-w-[18px] bg-[#FF6B35] rounded-t-md hover:brightness-110 transition-all duration-300"
                    />
                    {/* Revenue Bar */}
                    <div
                      style={{ height: `${revenueHeightPercent}%` }}
                      className="w-1/2 max-w-[18px] bg-emerald-500 rounded-t-md hover:brightness-110 transition-all duration-300"
                    />
                  </div>

                  {/* Day Label */}
                  <span className="text-[11px] font-semibold text-gray-500 mt-2 truncate w-full text-center">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-xs text-gray-400 mt-3 pt-1">
            <span>Aggregated from live PostgreSQL database</span>
            <Link
              href="/admin/analytics"
              className="text-[#FF6B35] font-bold hover:underline flex items-center gap-1"
            >
              <span>View In-Depth Analytics</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Order Status Distribution */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-[#202020] mb-1">
              Order Pipeline Funnel
            </h3>
            <p className="text-xs text-gray-400 mb-5">
              Live status across all active & historical orders
            </p>

            <div className="space-y-3">
              {[
                { key: "placed", label: "Placed", color: "bg-blue-500", icon: Clock },
                { key: "confirmed", label: "Confirmed", color: "bg-sky-500", icon: CheckCircle2 },
                { key: "preparing", label: "Preparing", color: "bg-amber-500", icon: ChefHat },
                { key: "out_for_delivery", label: "Out for Delivery", color: "bg-purple-500", icon: Truck },
                { key: "delivered", label: "Delivered", color: "bg-emerald-500", icon: Package },
                { key: "cancelled", label: "Cancelled", color: "bg-rose-500", icon: XCircle },
              ].map((st) => {
                const count = metrics.statusCounts[st.key] || 0;
                const percentage =
                  metrics.totalOrders > 0
                    ? Math.round((count / metrics.totalOrders) * 100)
                    : 0;

                return (
                  <div key={st.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-gray-700 flex items-center gap-1.5">
                        <span className={`w-2 h-2 rounded-full ${st.color}`} />
                        {st.label}
                      </span>
                      <span className="text-gray-900 font-bold">
                        {count} <span className="text-gray-400 font-normal">({percentage}%)</span>
                      </span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${percentage}%` }}
                        className={`h-full ${st.color} transition-all duration-500`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-5 border-t border-gray-100 mt-4">
            <Link
              href="/admin/orders"
              className="w-full flex items-center justify-center gap-2 py-2.5 bg-orange-50 hover:bg-orange-100 text-[#FF6B35] font-bold text-xs rounded-xl transition-colors"
            >
              <span>Inspect All Orders</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>

      {/* Quick Operational Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/admin/menu"
          className="group p-5 bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] hover:border-orange-200 hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-orange-50 text-[#FF6B35] flex items-center justify-center group-hover:scale-105 transition-transform">
              <UtensilsCrossed className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#202020] group-hover:text-[#FF6B35] transition-colors">
                Menu Management
              </div>
              <div className="text-xs text-gray-500">
                Add, modify prices & toggle availability
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-[#FF6B35] group-hover:translate-x-1 transition-all" />
        </Link>

        <Link
          href="/admin/restaurants"
          className="group p-5 bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] hover:border-orange-200 hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#202020] group-hover:text-teal-600 transition-colors">
                Restaurant Outlets
              </div>
              <div className="text-xs text-gray-500">
                Manage partner listings & operational status
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-teal-600 group-hover:translate-x-1 transition-all" />
        </Link>

        <Link
          href="/admin/analytics"
          className="group p-5 bg-white rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] hover:border-orange-200 hover:shadow-md transition-all flex items-center justify-between"
        >
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-[#202020] group-hover:text-purple-600 transition-colors">
                Full Analytics Portal
              </div>
              <div className="text-xs text-gray-500">
                In-depth velocity, payment and item charts
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-gray-400 group-hover:text-purple-600 group-hover:translate-x-1 transition-all" />
        </Link>
      </div>

      {/* Recent Orders Preview Table */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#202020]">
              Recent Customer Orders
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Live incoming transactions across all registered restaurants
            </p>
          </div>

          <Link
            href="/admin/orders"
            className="flex items-center gap-1.5 text-xs font-bold text-[#FF6B35] hover:text-[#e85a26] transition-colors"
          >
            <span>View All ({metrics.totalOrders})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-gray-400 text-sm">
              Loading recent orders...
            </div>
          ) : recentOrders.length === 0 ? (
            <div className="p-12 text-center text-gray-500 text-sm">
              No orders found in the database.
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFF9F3]/60 text-gray-400 uppercase tracking-wider font-bold border-b border-gray-100">
                <tr>
                  <th className="py-3.5 px-6">Order ID</th>
                  <th className="py-3.5 px-6">Restaurant</th>
                  <th className="py-3.5 px-6">Placed At</th>
                  <th className="py-3.5 px-6">Amount</th>
                  <th className="py-3.5 px-6">Payment</th>
                  <th className="py-3.5 px-6">Status</th>
                  <th className="py-3.5 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentOrders.map((ord) => {
                  const dateStr = new Date(ord.created_at).toLocaleString("en-IN", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  return (
                    <tr
                      key={ord.id}
                      className="hover:bg-orange-50/40 transition-colors font-medium text-gray-700"
                    >
                      <td className="py-4 px-6 font-mono font-bold text-[#202020]">
                        #{ord.order_number}
                      </td>
                      <td className="py-4 px-6 font-semibold text-[#202020]">
                        {ord.restaurant_name}
                      </td>
                      <td className="py-4 px-6 text-gray-500">
                        {dateStr}
                      </td>
                      <td className="py-4 px-6 font-bold text-[#202020]">
                        ₹{ord.total_amount.toFixed(2)}
                      </td>
                      <td className="py-4 px-6">
                        <span className="uppercase text-[10px] font-bold px-2 py-0.5 rounded-md bg-gray-100 text-gray-700">
                          {ord.payment_method}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${getStatusBadge(
                            ord.status
                          )}`}
                        >
                          {ord.status.replace(/_/g, " ")}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <Link
                          href={`/admin/orders?search=${ord.order_number}`}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-[#FF6B35] hover:text-white font-bold text-[11px] text-gray-700 transition-colors"
                        >
                          <span>Manage</span>
                          <ArrowRight className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
