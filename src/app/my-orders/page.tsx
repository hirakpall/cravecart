"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Package,
  Clock,
  Calendar,
  ChevronRight,
  ShoppingBag,
  ArrowRight,
  AlertCircle,
  Loader2,
  MapPin,
  UtensilsCrossed,
  CheckCircle2,
  XCircle,
  Truck,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

interface OrderSummary {
  id: string;
  order_number: string;
  status: string;
  subtotal: number;
  total_amount: number;
  delivery_fee: number;
  tax_amount: number;
  discount_amount: number;
  created_at: string;
  restaurant_id: string;
  restaurant?: {
    name?: string;
    image_url?: string;
    cuisine?: string;
  } | null;
  item_count: number;
  item_names: string[];
}

const STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; icon: React.ComponentType<{ className?: string }> }
> = {
  placed: {
    label: "Order Placed",
    bg: "bg-blue-50 border-blue-200",
    text: "text-blue-700",
    icon: Clock,
  },
  confirmed: {
    label: "Confirmed",
    bg: "bg-indigo-50 border-indigo-200",
    text: "text-indigo-700",
    icon: CheckCircle2,
  },
  preparing: {
    label: "Preparing in Kitchen",
    bg: "bg-amber-50 border-amber-200",
    text: "text-amber-700",
    icon: UtensilsCrossed,
  },
  out_for_delivery: {
    label: "Out for Delivery",
    bg: "bg-purple-50 border-purple-200",
    text: "text-purple-700",
    icon: Truck,
  },
  delivered: {
    label: "Delivered",
    bg: "bg-green-50 border-green-200",
    text: "text-green-700",
    icon: CheckCircle2,
  },
  cancelled: {
    label: "Cancelled",
    bg: "bg-red-50 border-red-200",
    text: "text-red-700",
    icon: XCircle,
  },
};

export default function MyOrdersPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push("/login?redirectTo=/my-orders");
      return;
    }

    let isMounted = true;
    async function fetchOrders() {
      if (!user) return;
      try {
        setLoading(true);

        // Fetch user's orders
        const { data: ordersData, error: ordersErr } = (await supabase
          .from("orders")
          .select("id, order_number, status, subtotal, total_amount, delivery_fee, tax_amount, discount_amount, created_at, restaurant_id")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })) as unknown as {
          data: any[] | null;
          error: { message: string } | null;
        };

        if (ordersErr) throw ordersErr;

        if (!ordersData || ordersData.length === 0) {
          if (isMounted) setOrders([]);
          return;
        }

        // Fetch restaurants and order_items for each order
        const restaurantIds = Array.from(new Set(ordersData.map((o) => o.restaurant_id).filter(Boolean)));
        const orderIds = ordersData.map((o) => o.id);

        const [restaurantsRes, itemsRes] = await Promise.all([
          supabase
            .from("restaurants")
            .select("id, name, image_url, cuisine")
            .in("id", restaurantIds) as unknown as Promise<{ data: any[] | null }>,
          supabase
            .from("order_items")
            .select("order_id, name, quantity")
            .in("order_id", orderIds) as unknown as Promise<{ data: any[] | null }>,
        ]);

        const restaurantsMap = new Map((restaurantsRes.data || []).map((r) => [r.id, r]));

        const itemsByOrder = new Map<string, { count: number; names: string[] }>();
        (itemsRes.data || []).forEach((item) => {
          const entry = itemsByOrder.get(item.order_id) || { count: 0, names: [] };
          entry.count += item.quantity;
          if (entry.names.length < 3) {
            entry.names.push(`${item.quantity}× ${item.name}`);
          }
          itemsByOrder.set(item.order_id, entry);
        });

        const formattedOrders: OrderSummary[] = ordersData.map((o) => {
          const rest = restaurantsMap.get(o.restaurant_id) || null;
          const itemsInfo = itemsByOrder.get(o.id) || { count: 0, names: [] };

          return {
            id: o.id,
            order_number: o.order_number,
            status: o.status,
            subtotal: Number(o.subtotal) || 0,
            total_amount: Number(o.total_amount) || 0,
            delivery_fee: Number(o.delivery_fee) || 0,
            tax_amount: Number(o.tax_amount) || 0,
            discount_amount: Number(o.discount_amount) || 0,
            created_at: o.created_at,
            restaurant_id: o.restaurant_id,
            restaurant: rest,
            item_count: itemsInfo.count,
            item_names: itemsInfo.names,
          };
        });

        if (isMounted) {
          setOrders(formattedOrders);
        }
      } catch (err: unknown) {
        console.error("Failed to fetch order history:", err);
        if (isMounted) {
          setErrorMessage("Failed to load your orders. Please refresh or try again.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchOrders();

    return () => {
      isMounted = false;
    };
  }, [user, authLoading, router]);

  const formatDate = (isoString: string) => {
    try {
      const date = new Date(isoString);
      return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return isoString;
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
        <Navbar />
        <div className="flex-1 max-w-7xl mx-auto px-4 pt-28 pb-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-[#FF6B35]" />
          <p className="text-sm font-bold text-[#202020]">Loading your orders...</p>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-16">
        {/* Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
              <Link href="/" className="hover:text-[#FF6B35] transition-colors">
                Home
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
              <span className="font-bold text-[#202020]">My Orders</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#202020]">
              Your Order History
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">
              View and track all your previous CraveCart orders
            </p>
          </div>

          <Link
            href="/"
            className="btn-primary text-white text-xs font-bold px-5 py-3 rounded-2xl shadow-md inline-flex items-center gap-2 self-start sm:self-auto"
          >
            <ShoppingBag className="w-4 h-4" />
            Explore More Dishes
          </Link>
        </div>

        {/* Error Notification */}
        {errorMessage && (
          <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 flex items-center gap-3 text-sm">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Empty Orders State */}
        {orders.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 border border-gray-100 shadow-sm text-center max-w-lg mx-auto space-y-4 my-8">
            <div className="w-16 h-16 rounded-3xl bg-orange-100 text-[#FF6B35] mx-auto flex items-center justify-center">
              <Package className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#202020]">No Orders Placed Yet</h2>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">
                You haven't placed any orders with CraveCart yet. Discover tasty meals from local favorites and place your first order!
              </p>
            </div>
            <Link
              href="/"
              className="btn-primary text-white text-xs font-bold px-6 py-3 rounded-2xl shadow-md inline-flex items-center gap-2"
            >
              Order Food Now
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const statusCfg = STATUS_CONFIG[order.status] || {
                label: order.status,
                bg: "bg-gray-50 border-gray-200",
                text: "text-gray-700",
                icon: Clock,
              };
              const StatusIcon = statusCfg.icon;

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-[28px] p-5 sm:p-7 border border-[#F0E4D8] shadow-premium hover:shadow-xl hover:border-orange-300/80 transition-all duration-300"
                >
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-[#F5EBE1]">
                    {/* Restaurant Info */}
                    <div className="flex items-center gap-4">
                      <img
                        src={
                          order.restaurant?.image_url ||
                          "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&h=400&fit=crop&auto=format"
                        }
                        alt={order.restaurant?.name || "Restaurant"}
                        className="w-16 h-16 rounded-2xl object-cover shadow-sm border border-gray-100 flex-shrink-0"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base sm:text-lg font-black text-[#202020] tracking-tight">
                            {order.restaurant?.name || "CraveCart Partner"}
                          </h3>
                        </div>
                        <p className="text-xs text-gray-500">
                          {order.restaurant?.cuisine || "Specialty Dishes"}
                        </p>
                        <div className="flex items-center gap-2 text-xs text-gray-400 mt-1.5 font-medium">
                          <span className="font-mono bg-gray-50 px-2 py-0.5 rounded-md border border-gray-200/60 text-[#202020] font-bold">
                            #{order.order_number}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1 text-gray-500">
                            <Calendar className="w-3.5 h-3.5" />
                            {formatDate(order.created_at)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Order Status Badge & Total */}
                    <div className="flex md:flex-col items-center md:items-end justify-between gap-2.5">
                      <div
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-black border ${statusCfg.bg} ${statusCfg.text} shadow-xs`}
                      >
                        <StatusIcon className="w-3.5 h-3.5" />
                        {statusCfg.label}
                      </div>
                      <span className="text-lg font-black text-[#202020] tabular-nums">
                        ₹{order.total_amount.toFixed(2)}
                      </span>
                    </div>
                  </div>

                  {/* Order Footer & Actions */}
                  <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="text-gray-600 max-w-lg">
                      <span className="font-bold text-[#202020]">
                        {order.item_count} {order.item_count === 1 ? "item" : "items"}:
                      </span>{" "}
                      <span className="text-gray-500">
                        {order.item_names.join(", ")}
                        {order.item_count > order.item_names.length ? "..." : ""}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-auto">
                      <span className="text-xs text-gray-400 font-medium">
                        COD Payment
                      </span>
                      <Link
                        href={`/my-orders/${order.id}`}
                        className="btn-primary text-white font-black px-4.5 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm shadow-orange-500/20 active:scale-95 transition-all cursor-pointer"
                      >
                        Track &amp; View
                        <ChevronRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
