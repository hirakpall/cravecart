"use client";

import React, { useEffect, useState, useCallback } from "react";
import {
  TrendingUp,
  IndianRupee,
  ShoppingBag,
  CheckCircle2,
  RefreshCw,
  Store,
  CreditCard,
  Leaf,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface DayData {
  date: string;
  label: string;
  orders: number;
  revenue: number;
}

interface PaymentStat {
  method: string;
  count: number;
  amount: number;
  percentage: number;
}

interface RestaurantStat {
  name: string;
  orderCount: number;
  totalRevenue: number;
}

export default function AdminAnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [metrics, setMetrics] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    avgOrderValue: 0,
    deliveredCount: 0,
    cancelledCount: 0,
    completionRate: 0,
    cancellationRate: 0,
  });

  const [dailyData, setDailyData] = useState<DayData[]>([]);
  const [paymentStats, setPaymentStats] = useState<PaymentStat[]>([]);
  const [restaurantStats, setRestaurantStats] = useState<RestaurantStat[]>([]);
  const [dietStats, setDietStats] = useState({ veg: 0, nonVeg: 0 });

  const fetchAnalytics = useCallback(async () => {
    try {
      setError(null);

      // 1. Fetch Orders
      const { data: orders, error: ordersErr } = (await (supabase.from("orders") as any)
        .select(`
          id,
          total_amount,
          status,
          created_at,
          restaurant_id,
          restaurants (
            name
          )
        `)) as { data: any[] | null; error: any };
      if (ordersErr) throw ordersErr;

      // 2. Fetch Payments
      const { data: payments, error: paymentsErr } = (await (supabase.from("payments") as any)
        .select("order_id, amount, status, payment_method")) as {
        data: any[] | null;
        error: any;
      };
      if (paymentsErr) throw paymentsErr;

      // 3. Fetch Order Items for diet split
      const { data: orderItems, error: itemsErr } = (await (supabase.from("order_items") as any)
        .select("is_veg, quantity")) as { data: any[] | null; error: any };
      if (itemsErr) throw itemsErr;

      const allOrders = orders || [];
      const allPayments = payments || [];
      const allItems = orderItems || [];

      // Payment map
      const paymentByOrder = new Map<string, { status: string; method: string }>();
      const paymentMethodCounts: Record<string, { count: number; amount: number }> = {};

      allPayments.forEach((p: any) => {
        paymentByOrder.set(p.order_id, {
          status: p.status,
          method: p.payment_method,
        });

        const m = p.payment_method || "cod";
        if (!paymentMethodCounts[m]) {
          paymentMethodCounts[m] = { count: 0, amount: 0 };
        }
        paymentMethodCounts[m].count++;
        paymentMethodCounts[m].amount += Number(p.amount) || 0;
      });

      // Calculate total verified revenue & stats
      let verifiedRevenue = 0;
      let delivered = 0;
      let cancelled = 0;
      const restaurantMap: Record<string, { name: string; orders: number; revenue: number }> = {};

      allOrders.forEach((o: any) => {
        const pInfo = paymentByOrder.get(o.id);
        const isPaid = pInfo?.status === "completed" || o.status === "delivered";
        const amt = Number(o.total_amount) || 0;

        if (isPaid && o.status !== "cancelled") {
          verifiedRevenue += amt;
        }

        if (o.status === "delivered") delivered++;
        if (o.status === "cancelled") cancelled++;

        // Restaurant ranking
        const rName = o.restaurants?.name || "Other Restaurant";
        if (!restaurantMap[rName]) {
          restaurantMap[rName] = { name: rName, orders: 0, revenue: 0 };
        }
        restaurantMap[rName].orders++;
        if (isPaid && o.status !== "cancelled") {
          restaurantMap[rName].revenue += amt;
        }
      });

      const totalOrders = allOrders.length;
      const aov = totalOrders > 0 ? verifiedRevenue / (totalOrders - cancelled || 1) : 0;
      const completionRate = totalOrders > 0 ? Math.round((delivered / totalOrders) * 100) : 0;
      const cancellationRate = totalOrders > 0 ? Math.round((cancelled / totalOrders) * 100) : 0;

      // 14-day trends map
      const daysMap = new Map<string, { orders: number; revenue: number; label: string }>();
      const now = new Date();
      for (let i = 13; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const key = d.toISOString().split("T")[0];
        const label = d.toLocaleDateString("en-IN", { month: "short", day: "numeric" });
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

      const trends: DayData[] = [];
      daysMap.forEach((val, key) => {
        trends.push({
          date: key,
          label: val.label,
          orders: val.orders,
          revenue: val.revenue,
        });
      });

      // Format payment stats
      const totalPaymentsCount = allPayments.length || 1;
      const pStats: PaymentStat[] = Object.entries(paymentMethodCounts).map(
        ([method, val]) => ({
          method,
          count: val.count,
          amount: val.amount,
          percentage: Math.round((val.count / totalPaymentsCount) * 100),
        })
      );

      // Top restaurants array
      const rStats: RestaurantStat[] = Object.values(restaurantMap)
        .sort((a, b) => b.orders - a.orders)
        .slice(0, 5)
        .map((r) => ({
          name: r.name,
          orderCount: r.orders,
          totalRevenue: r.revenue,
        }));

      // Dietary breakdown
      let vegItems = 0;
      let nonVegItems = 0;
      allItems.forEach((it: any) => {
        const q = it.quantity || 1;
        if (it.is_veg) vegItems += q;
        else nonVegItems += q;
      });

      setMetrics({
        totalRevenue: verifiedRevenue,
        totalOrders,
        avgOrderValue: aov,
        deliveredCount: delivered,
        cancelledCount: cancelled,
        completionRate,
        cancellationRate,
      });

      setDailyData(trends);
      setPaymentStats(pStats);
      setRestaurantStats(rStats);
      setDietStats({ veg: vegItems, nonVeg: nonVegItems });
    } catch (err: unknown) {
      console.error("Error fetching analytics:", err);
      setError(
        err instanceof Error ? err.message : "Failed to load analytics data from database."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  // Scales for SVG chart
  const maxRevenue = Math.max(...dailyData.map((d) => d.revenue), 1000);
  const maxOrders = Math.max(...dailyData.map((d) => d.orders), 5);

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#202020] tracking-tight">
            Analytics & Operations Intelligence
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Historical sales volume, revenue velocity, order completion, and payment distribution.
          </p>
        </div>

        <button
          onClick={() => {
            setRefreshing(true);
            fetchAnalytics();
          }}
          disabled={refreshing || loading}
          className="flex items-center gap-2 px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-700 hover:border-orange-200 hover:text-[#FF6B35] shadow-sm transition-all disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-[#FF6B35]" : ""}`}
          />
          <span>{refreshing ? "Refreshing..." : "Refresh Analytics"}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-red-700 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <div className="flex-1 font-medium">{error}</div>
        </div>
      )}

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Gross Revenue
            </span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <IndianRupee className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#202020]">
            {loading ? "..." : `₹${metrics.totalRevenue.toLocaleString("en-IN")}`}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">
            Verified completed transactions
          </div>
        </div>

        {/* Total Orders */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Order Volume
            </span>
            <div className="w-8 h-8 rounded-lg bg-orange-50 text-[#FF6B35] flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#202020]">
            {loading ? "..." : metrics.totalOrders}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">
            Total lifetime order placements
          </div>
        </div>

        {/* Average Order Value (AOV) */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Avg Order Value
            </span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#202020]">
            {loading ? "..." : `₹${metrics.avgOrderValue.toFixed(2)}`}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">
            Per fulfilled transaction
          </div>
        </div>

        {/* Fulfillment Rate */}
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
              Completion Rate
            </span>
            <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#202020]">
            {loading ? "..." : `${metrics.completionRate}%`}
          </div>
          <div className="text-[11px] text-gray-400 mt-1">
            {metrics.deliveredCount} delivered • {metrics.cancelledCount} cancelled ({metrics.cancellationRate}%)
          </div>
        </div>
      </div>

      {/* 14-Day Revenue & Volume Trend Chart */}
      <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div>
            <h3 className="text-base font-bold text-[#202020]">
              14-Day Revenue Velocity (₹)
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Daily revenue trajectory and fulfilled volume over the past two weeks
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-500" />
              <span className="text-gray-600">Daily Revenue</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-[#FF6B35]" />
              <span className="text-gray-600">Daily Orders</span>
            </div>
          </div>
        </div>

        {/* SVG Multi-Bar & Axis Chart */}
        <div className="h-72 w-full flex items-end gap-2 pt-6 pb-2 px-2 border-b border-gray-100">
          {dailyData.map((d) => {
            const revHeight = Math.max(
              Math.round((d.revenue / maxRevenue) * 100),
              d.revenue > 0 ? 12 : 3
            );
            const ordHeight = Math.max(
              Math.round((d.orders / maxOrders) * 100),
              d.orders > 0 ? 12 : 3
            );

            return (
              <div
                key={d.date}
                className="flex-1 flex flex-col items-center h-full justify-end group relative"
              >
                {/* Floating Tooltip */}
                <div className="absolute -top-12 opacity-0 group-hover:opacity-100 transition-opacity bg-[#202020] text-white text-[11px] py-1 px-2.5 rounded-lg shadow-lg pointer-events-none whitespace-nowrap z-20">
                  <div className="font-bold">{d.label}</div>
                  <div>₹{d.revenue.toLocaleString("en-IN")} • {d.orders} orders</div>
                </div>

                {/* Bars */}
                <div className="w-full flex items-end justify-center gap-1 h-full pb-1">
                  <div
                    style={{ height: `${revHeight}%` }}
                    className="w-1/2 max-w-[14px] bg-emerald-500 rounded-t-sm hover:brightness-110 transition-all duration-300"
                  />
                  <div
                    style={{ height: `${ordHeight}%` }}
                    className="w-1/2 max-w-[14px] bg-[#FF6B35] rounded-t-sm hover:brightness-110 transition-all duration-300"
                  />
                </div>

                {/* Day Label */}
                <span className="text-[10px] font-semibold text-gray-400 mt-2 truncate w-full text-center">
                  {d.label.split(" ")[0]}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3-Column Breakdown: Payments, Top Restaurants, Dietary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Payment Methods Breakdown */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#202020]">
                Payment Methods
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Channel distribution of customer checkouts
              </p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-orange-50 text-[#FF6B35] flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            {paymentStats.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-400">
                No payment data available.
              </div>
            ) : (
              paymentStats.map((p) => {
                const getMethodColor = (m: string) => {
                  switch (m) {
                    case "cod":
                      return "bg-amber-500";
                    case "upi":
                      return "bg-purple-500";
                    case "card":
                      return "bg-blue-500";
                    case "net_banking":
                      return "bg-emerald-500";
                    default:
                      return "bg-gray-400";
                  }
                };

                return (
                  <div key={p.method} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="uppercase text-gray-700 flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full ${getMethodColor(p.method)}`}
                        />
                        {p.method.replace(/_/g, " ")}
                      </span>
                      <span className="text-gray-900 font-bold">
                        {p.count} orders ({p.percentage}%)
                      </span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        style={{ width: `${p.percentage}%` }}
                        className={`h-full ${getMethodColor(p.method)} transition-all duration-500`}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Top Restaurant Partners */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#202020]">
                Top Restaurant Partners
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Ranked by lifetime orders and transaction volume
              </p>
            </div>
            <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <Store className="w-4 h-4" />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            {restaurantStats.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-400">
                No restaurant sales data yet.
              </div>
            ) : (
              restaurantStats.map((r, i) => (
                <div
                  key={r.name}
                  className="p-3 bg-gray-50/70 rounded-2xl flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-6 h-6 rounded-lg bg-orange-100 text-[#FF6B35] font-black text-[11px] flex items-center justify-center">
                      #{i + 1}
                    </span>
                    <div>
                      <div className="font-bold text-[#202020] truncate max-w-[130px]">
                        {r.name}
                      </div>
                      <div className="text-[10px] text-gray-400">
                        {r.orderCount} orders
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-bold text-[#202020]">
                      ₹{r.totalRevenue.toFixed(2)}
                    </div>
                    <div className="text-[10px] text-emerald-600 font-semibold">
                      Gross Fulfilled
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Dietary Preferences Split */}
        <div className="bg-white rounded-3xl p-6 border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#202020]">
                Dietary Preference Split
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Breakdown of ordered items by food preference
              </p>
            </div>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Leaf className="w-4 h-4" />
            </div>
          </div>

          {dietStats.veg + dietStats.nonVeg === 0 ? (
            <div className="p-8 text-center text-xs text-gray-400">
              No dish items ordered yet.
            </div>
          ) : (
            <div className="space-y-4 pt-2">
              {/* Veg Ratio */}
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-emerald-700 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                    Vegetarian Dishes
                  </span>
                  <span className="font-bold text-[#202020]">
                    {dietStats.veg} items (
                    {Math.round(
                      (dietStats.veg / (dietStats.veg + dietStats.nonVeg || 1)) * 100
                    )}
                    %)
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    style={{
                      width: `${Math.round(
                        (dietStats.veg / (dietStats.veg + dietStats.nonVeg || 1)) * 100
                      )}%`,
                    }}
                    className="h-full bg-emerald-500 rounded-full"
                  />
                </div>
              </div>

              {/* Non-Veg Ratio */}
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1">
                  <span className="text-rose-700 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
                    Non-Vegetarian Dishes
                  </span>
                  <span className="font-bold text-[#202020]">
                    {dietStats.nonVeg} items (
                    {Math.round(
                      (dietStats.nonVeg / (dietStats.veg + dietStats.nonVeg || 1)) * 100
                    )}
                    %)
                  </span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    style={{
                      width: `${Math.round(
                        (dietStats.nonVeg / (dietStats.veg + dietStats.nonVeg || 1)) * 100
                      )}%`,
                    }}
                    className="h-full bg-rose-500 rounded-full"
                  />
                </div>
              </div>

              <div className="p-4 bg-orange-50/50 rounded-2xl border border-orange-100/60 text-xs text-gray-600 leading-relaxed">
                Calculated across all historical ordered line items stored securely in Supabase.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
