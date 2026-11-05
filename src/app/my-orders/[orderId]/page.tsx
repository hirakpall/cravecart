"use client";

import React, { useEffect, useState, useCallback, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Clock,
  CheckCircle2,
  UtensilsCrossed,
  Truck,
  Package,
  XCircle,
  AlertTriangle,
  RefreshCw,
  MapPin,
  Leaf,
  Banknote,
  FileText,
  ChevronRight,
  Calendar,
  ShieldCheck,
  Loader2,
  Phone,
  Home,
  Briefcase,
  Store,
  Sparkles,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import OrderReviewSection from "@/components/reviews/OrderReviewSection";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";

interface AddressSnapshot {
  label?: string;
  recipient_name?: string;
  recipient_phone?: string;
  street_address?: string;
  landmark?: string | null;
  city?: string;
  state?: string;
  postal_code?: string;
}

interface OrderItemRow {
  id: string;
  menu_item_id?: string | null;
  name: string;
  price: number;
  quantity: number;
  total_price: number;
  is_veg: boolean;
  notes?: string | null;
}

interface PaymentRow {
  id: string;
  payment_method: string;
  provider: string;
  status: string;
  amount: number;
  currency: string;
}

interface OrderDetail {
  id: string;
  order_number: string;
  user_id: string;
  restaurant_id: string;
  status: "placed" | "confirmed" | "preparing" | "out_for_delivery" | "delivered" | "cancelled";
  subtotal: number;
  delivery_fee: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  promo_code: string | null;
  special_instructions: string | null;
  delivery_address_snapshot: AddressSnapshot;
  estimated_delivery_time: string | null;
  delivered_at: string | null;
  cancelled_at: string | null;
  cancellation_reason: string | null;
  created_at: string;
  updated_at: string;
  restaurant?: {
    name?: string;
    image_url?: string;
    cuisine?: string;
    delivery_time_display?: string;
  } | null;
  order_items: OrderItemRow[];
  payment?: PaymentRow | null;
}

// 5 Canonical Tracking Stages
const TRACKING_STAGES: Array<{
  key: "placed" | "confirmed" | "preparing" | "out_for_delivery" | "delivered";
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: "placed",
    label: "Order Placed",
    description: "Received & registered by CraveCart",
    icon: Package,
  },
  {
    key: "confirmed",
    label: "Order Confirmed",
    description: "Accepted by restaurant kitchen",
    icon: CheckCircle2,
  },
  {
    key: "preparing",
    label: "Preparing in Kitchen",
    description: "Chef is cooking your fresh food",
    icon: UtensilsCrossed,
  },
  {
    key: "out_for_delivery",
    label: "Out for Delivery",
    description: "Delivery partner is on the way",
    icon: Truck,
  },
  {
    key: "delivered",
    label: "Delivered",
    description: "Delivered fresh to your doorstep",
    icon: CheckCircle2,
  },
];

const STAGE_ORDER: Record<string, number> = {
  placed: 0,
  confirmed: 1,
  preparing: 2,
  out_for_delivery: 3,
  delivered: 4,
};

const CANCELLATION_REASONS = [
  "Changed my mind",
  "Ordered by mistake",
  "Delivery time is too long",
  "Forgot to add items or coupon code",
  "Incorrect delivery address",
  "Other",
];

export default function OrderDetailsPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const resolvedParams = use(params);
  const orderId = resolvedParams.orderId;

  const router = useRouter();
  const { user, loading: authLoading } = useAuth();

  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>("");

  // Cancellation Modal State
  const [cancelModalOpen, setCancelModalOpen] = useState<boolean>(false);
  const [cancelReason, setCancelReason] = useState<string>(CANCELLATION_REASONS[0]);
  const [customReason, setCustomReason] = useState<string>("");
  const [cancelling, setCancelling] = useState<boolean>(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelSuccessMsg, setCancelSuccessMsg] = useState<string | null>(null);

  /**
   * Load Order Details from Supabase
   */
  const loadOrder = useCallback(
    async (isManualRefresh = false) => {
      if (!user) return;
      try {
        if (isManualRefresh) {
          setRefreshing(true);
        }

        // 1. Fetch Order strictly scoped to current user_id (RLS Enforcement)
        const { data: orderData, error: orderErr } = (await supabase
          .from("orders")
          .select("*")
          .eq("id", orderId)
          .eq("user_id", user.id)
          .maybeSingle()) as unknown as {
          data: any | null;
          error: { message: string } | null;
        };

        if (orderErr) throw orderErr;
        if (!orderData) {
          throw new Error("Order not found or you do not have permission to view it.");
        }

        // 2. Fetch Restaurant details
        let restData: any = null;
        if (orderData.restaurant_id) {
          const { data } = await supabase
            .from("restaurants")
            .select("name, image_url, cuisine, delivery_time_display")
            .eq("id", orderData.restaurant_id)
            .maybeSingle();
          restData = data;
        }

        // 3. Fetch Order Items
        const { data: itemsData } = await supabase
          .from("order_items")
          .select("id, menu_item_id, name, price, quantity, total_price, is_veg, notes")
          .eq("order_id", orderId);

        // 4. Fetch Payment Details
        const { data: payData } = await supabase
          .from("payments")
          .select("id, payment_method, provider, status, amount, currency")
          .eq("order_id", orderId)
          .maybeSingle();

        setOrder({
          ...orderData,
          restaurant: restData,
          order_items: (itemsData as OrderItemRow[]) || [],
          payment: (payData as unknown as PaymentRow) || null,
        });

        setLastRefreshedAt(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
        setErrorMessage(null);
      } catch (err: unknown) {
        console.error("Failed to load order details:", err);
        setErrorMessage(
          err instanceof Error ? err.message : "Failed to load order details."
        );
      } finally {
        setLoading(false);
        if (isManualRefresh) {
          setRefreshing(false);
        }
      }
    },
    [user, orderId]
  );

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push(`/login?redirectTo=/my-orders/${orderId}`);
      return;
    }
    loadOrder();
  }, [user, authLoading, orderId, router, loadOrder]);

  /**
   * Periodic Live Polling (every 20s while order is active)
   */
  useEffect(() => {
    if (!order) return;
    // Stop polling if order has reached a terminal state
    if (order.status === "delivered" || order.status === "cancelled") {
      return;
    }

    const interval = setInterval(() => {
      loadOrder(false);
    }, 20000);

    return () => clearInterval(interval);
  }, [order?.status, loadOrder]);

  /**
   * Execute Order Cancellation via Backend PostgreSQL RPC
   */
  const handleCancelOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !order) return;

    try {
      setCancelling(true);
      setCancelError(null);

      const finalReason =
        cancelReason === "Other"
          ? customReason.trim() || "Customer requested cancellation"
          : cancelReason;

      const { data, error } = (await (supabase.rpc as any)("cancel_order", {
        p_order_id: order.id,
        p_reason: finalReason,
      })) as {
        data: { success?: boolean; order_id?: string; status?: string } | null;
        error: { message: string } | null;
      };

      if (error) {
        throw new Error(error.message);
      }

      setCancelModalOpen(false);
      setCancelSuccessMsg("Order cancelled successfully. No payment was collected.");
      // Reload order immediately
      await loadOrder(true);
    } catch (err: unknown) {
      console.error("Order cancellation failed:", err);
      const msg = err instanceof Error ? err.message : "Failed to cancel order.";
      setCancelError(msg);
    } finally {
      setCancelling(false);
    }
  };

  const formatDate = (isoString?: string | null) => {
    if (!isoString) return "";
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("en-IN", {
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

  const getAddressLabelIcon = (label?: string) => {
    switch (label) {
      case "Home":
        return <Home className="w-4 h-4 text-[#FF6B35]" />;
      case "Work":
        return <Briefcase className="w-4 h-4 text-blue-600" />;
      default:
        return <MapPin className="w-4 h-4 text-purple-600" />;
    }
  };

  // 1. Loading State
  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
        <Navbar />
        <div className="flex-1 max-w-7xl mx-auto px-4 pt-28 pb-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-[#FF6B35]" />
          <p className="text-sm font-bold text-[#202020]">Retrieving live order details...</p>
        </div>
        <Footer />
      </div>
    );
  }

  // 2. Error State / Not Found
  if (errorMessage || !order) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
        <Navbar />
        <div className="flex-1 max-w-md mx-auto px-4 pt-28 pb-16 flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-3xl bg-red-100 text-red-600 flex items-center justify-center mb-5">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-[#202020] mb-2">Order Not Available</h1>
          <p className="text-sm text-gray-500 mb-6 leading-relaxed">
            {errorMessage || "You do not have access to view this order or it does not exist."}
          </p>
          <Link
            href="/my-orders"
            className="btn-primary text-white font-bold px-6 py-3.5 rounded-2xl shadow-md text-sm inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to My Orders
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const addr = order.delivery_address_snapshot || {};
  const isCancelled = order.status === "cancelled";
  const currentStageIndex = isCancelled ? -1 : (STAGE_ORDER[order.status] ?? 0);
  const isCancellable = order.status === "placed";

  return (
    <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-16">
        {/* Navigation Breadcrumbs & Back Link */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <Link href="/" className="hover:text-[#FF6B35] transition-colors">
              Home
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
            <Link href="/my-orders" className="hover:text-[#FF6B35] transition-colors">
              My Orders
            </Link>
            <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
            <span className="font-bold text-[#202020]">{order.order_number}</span>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              onClick={() => loadOrder(true)}
              disabled={refreshing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-bold text-gray-700 shadow-2xs transition-all disabled:opacity-60"
              title="Refresh order status"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#FF6B35] ${refreshing ? "animate-spin" : ""}`} />
              <span>{refreshing ? "Refreshing..." : "Refresh Status"}</span>
            </button>

            <Link
              href="/my-orders"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-orange-50 text-[#FF6B35] hover:bg-orange-100/70 text-xs font-bold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              All Orders
            </Link>
          </div>
        </div>

        {/* Cancellation Success Toast */}
        {cancelSuccessMsg && (
          <div className="mb-6 p-4 rounded-2xl bg-green-50 border border-green-200 text-green-800 flex items-center justify-between text-xs sm:text-sm animate-scale-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
              <span className="font-semibold">{cancelSuccessMsg}</span>
            </div>
            <button
              onClick={() => setCancelSuccessMsg(null)}
              className="text-green-700 hover:text-green-900 text-xs font-bold"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* ============================================================= */}
        {/* TOP HERO: Order Header, Live Status Banner & Actions */}
        <div className="bg-white rounded-[28px] p-6 sm:p-8 border border-[#F0E4D8] shadow-premium mb-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#F5EBE1]">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black px-3 py-1 rounded-full bg-orange-50 text-[#FF6B35] border border-orange-200 shadow-xs">
                  Order Details
                </span>
                <span className="text-xs text-gray-400 font-mono font-bold">
                  ID: #{order.order_number}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-[#202020] mt-2 tracking-tight">
                {isCancelled ? "Order Cancelled" : order.status === "delivered" ? "Order Delivered!" : "Order in Progress"}
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 mt-1 flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-gray-400" />
                <span>Placed on {formatDate(order.created_at)}</span>
                {lastRefreshedAt && (
                  <span className="text-[11px] text-gray-400">
                    • Last updated at {lastRefreshedAt}
                  </span>
                )}
              </p>
            </div>

            {/* Cancel Button (strictly enabled only if status is 'placed') */}
            {isCancellable && (
              <div className="flex items-center gap-3">
                <button
                  onClick={() => {
                    setCancelError(null);
                    setCancelModalOpen(true);
                  }}
                  className="px-4.5 py-2.5 rounded-xl border border-red-200 bg-red-50/70 hover:bg-red-100/80 text-red-600 text-xs font-black flex items-center gap-1.5 transition-all shadow-xs active:scale-95 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  Cancel Order
                </button>
              </div>
            )}
          </div>

          {/* =========================================================== */}
          {/* ORDER TRACKING TIMELINE                                     */}
          {/* =========================================================== */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-[#202020] uppercase tracking-wider flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#FF6B35]" />
                Live Order Tracking
              </h2>

              {!isCancelled && order.status !== "delivered" && (
                <div className="flex items-center gap-1.5 text-xs text-green-700 font-bold bg-green-50 px-2.5 py-1 rounded-full border border-green-200">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-ping" />
                  Live Tracking Active
                </div>
              )}
            </div>

            {/* Cancelled State View */}
            {isCancelled ? (
              <div className="p-5 rounded-2xl bg-red-50 border border-red-200 text-red-800 space-y-2">
                <div className="flex items-center gap-2 font-black text-sm">
                  <XCircle className="w-5 h-5 text-red-600" />
                  This order was cancelled
                </div>
                {order.cancelled_at && (
                  <p className="text-xs text-red-700">
                    Cancelled on <strong>{formatDate(order.cancelled_at)}</strong>
                  </p>
                )}
                {order.cancellation_reason && (
                  <p className="text-xs text-red-700">
                    Reason: <em>"{order.cancellation_reason}"</em>
                  </p>
                )}
                <div className="pt-2 text-[11px] text-red-600/80 border-t border-red-200/60 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>
                    No funds were charged. Cash on Delivery payment has been released.
                  </span>
                </div>
              </div>
            ) : (
              /* Normal Active Stages Timeline */
              <div>
                {/* Desktop Horizontal Stepper */}
                <div className="hidden md:flex items-start justify-between relative py-4">
                  {TRACKING_STAGES.map((stage, idx) => {
                    const isCompleted = idx < currentStageIndex;
                    const isCurrent = idx === currentStageIndex;
                    const isUpcoming = idx > currentStageIndex;
                    const StageIcon = stage.icon;

                    return (
                      <div key={stage.key} className="flex-1 relative flex flex-col items-center text-center">
                        {/* Connecting Line (except on the first item) */}
                        {idx > 0 && (
                          <div
                            className={`absolute top-5 -left-1/2 w-full h-1 -z-0 transition-colors duration-500 ${
                              idx <= currentStageIndex ? "bg-[#FF6B35]" : "bg-gray-200"
                            }`}
                          />
                        )}

                        {/* Step Circle Indicator */}
                        <div
                          className={`w-11 h-11 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-300 z-10 ${
                            isCompleted
                              ? "bg-green-500 text-white shadow-md shadow-green-500/20"
                              : isCurrent
                              ? "bg-[#FF6B35] text-white shadow-lg shadow-orange-500/30 ring-4 ring-orange-100 scale-110"
                              : "bg-gray-100 text-gray-400 border border-gray-200"
                          }`}
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="w-5 h-5 stroke-[2.5]" />
                          ) : (
                            <StageIcon className="w-5 h-5" />
                          )}
                        </div>

                        {/* Label & Description */}
                        <div className="mt-3 space-y-0.5 px-2">
                          <p
                            className={`text-xs font-black transition-colors ${
                              isCurrent
                                ? "text-[#FF6B35]"
                                : isCompleted
                                ? "text-[#202020]"
                                : "text-gray-400"
                            }`}
                          >
                            {stage.label}
                          </p>
                          <p className="text-[11px] text-gray-400 leading-tight">
                            {stage.description}
                          </p>

                          {/* Show database timestamp only if present */}
                          {stage.key === "placed" && order.created_at && (
                            <p className="text-[10px] text-gray-500 font-semibold mt-1">
                              {formatDate(order.created_at)}
                            </p>
                          )}
                          {stage.key === "delivered" && order.delivered_at && (
                            <p className="text-[10px] text-green-700 font-semibold mt-1">
                              {formatDate(order.delivered_at)}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Mobile Vertical Stepper */}
                <div className="md:hidden space-y-4 pt-2">
                  {TRACKING_STAGES.map((stage, idx) => {
                    const isCompleted = idx < currentStageIndex;
                    const isCurrent = idx === currentStageIndex;
                    const isUpcoming = idx > currentStageIndex;
                    const StageIcon = stage.icon;

                    return (
                      <div key={stage.key} className="flex items-start gap-3.5 relative">
                        {/* Vertical line connecting nodes */}
                        {idx < TRACKING_STAGES.length - 1 && (
                          <div
                            className={`absolute left-4 top-8 bottom-0 w-0.5 -ml-px ${
                              idx < currentStageIndex ? "bg-[#FF6B35]" : "bg-gray-200"
                            }`}
                          />
                        )}

                        <div
                          className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 z-10 transition-all ${
                            isCompleted
                              ? "bg-green-500 text-white shadow-xs"
                              : isCurrent
                              ? "bg-[#FF6B35] text-white shadow-md ring-4 ring-orange-100"
                              : "bg-gray-100 text-gray-400 border border-gray-200"
                          }`}
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                          ) : (
                            <StageIcon className="w-4 h-4" />
                          )}
                        </div>

                        <div className="flex-1 pb-4">
                          <div className="flex items-center justify-between">
                            <span
                              className={`text-xs font-black ${
                                isCurrent
                                  ? "text-[#FF6B35]"
                                  : isCompleted
                                  ? "text-[#202020]"
                                  : "text-gray-400"
                              }`}
                            >
                              {stage.label}
                            </span>
                            {isCurrent && (
                              <span className="text-[10px] font-bold text-[#FF6B35] bg-orange-50 px-2 py-0.5 rounded-full">
                                Current
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-gray-500 mt-0.5 leading-tight">
                            {stage.description}
                          </p>

                          {stage.key === "placed" && order.created_at && (
                            <p className="text-[10px] text-gray-400 font-medium mt-1">
                              {formatDate(order.created_at)}
                            </p>
                          )}
                          {stage.key === "delivered" && order.delivered_at && (
                            <p className="text-[10px] text-green-700 font-semibold mt-1">
                              {formatDate(order.delivered_at)}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ============================================================= */}
        {/* REVIEW & RATINGS SUBMISSION (DELIVERED ORDERS ONLY)           */}
        {/* ============================================================= */}
        {order.status === "delivered" && (
          <div className="mb-8">
            <OrderReviewSection
              orderId={order.id}
              restaurantId={order.restaurant_id}
              restaurantName={order.restaurant?.name || "Restaurant"}
              orderStatus={order.status}
              orderItems={order.order_items}
            />
          </div>
        )}

        {/* ============================================================= */}
        {/* MAIN 2-COLUMN SECTION: Items & Bill (Left) / Address (Right)  */}
        {/* ============================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Restaurant & Ordered Items (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#F0E4D8] shadow-premium space-y-5">
              {/* Restaurant Banner */}
              <div className="flex items-center gap-3.5 pb-4 border-b border-[#F5EBE1]">
                <img
                  src={
                    order.restaurant?.image_url ||
                    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&h=400&fit=crop&auto=format"
                  }
                  alt={order.restaurant?.name || "Restaurant"}
                  className="w-14 h-14 rounded-2xl object-cover shadow-xs border border-gray-100 flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-black text-[#202020] truncate">
                    {order.restaurant?.name || "Partner Restaurant"}
                  </h3>
                  <p className="text-xs text-gray-500 truncate">
                    {order.restaurant?.cuisine || "Specialty Dishes"}
                  </p>
                  <div className="flex items-center gap-2 text-xs text-emerald-700 font-bold mt-1">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Est. Delivery: {order.restaurant?.delivery_time_display || "30-40 mins"}</span>
                  </div>
                </div>
              </div>

              {/* Order Items List */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                  Ordered Items ({order.order_items.length})
                </h4>
                <div className="divide-y divide-gray-50">
                  {order.order_items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between py-3 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.is_veg ? (
                          <Leaf className="w-4 h-4 text-green-600 flex-shrink-0" />
                        ) : (
                          <span className="w-2.5 h-2.5 rounded-full bg-red-500 flex-shrink-0" />
                        )}
                        <div className="truncate">
                          <p className="font-bold text-[#202020] truncate">{item.name}</p>
                          <p className="text-[11px] text-gray-400 mt-0.5">
                            ₹{Number(item.price).toFixed(2)} × {item.quantity}
                          </p>
                        </div>
                      </div>

                      <span className="font-bold text-[#202020] flex-shrink-0 tabular-nums">
                        ₹{Number(item.total_price).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Detailed Bill Breakdown */}
              <div className="pt-4 border-t border-gray-100 space-y-2.5 text-xs">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                  Bill Summary
                </h4>
                <div className="flex justify-between text-gray-600">
                  <span>Item Subtotal</span>
                  <span className="font-bold text-[#202020] tabular-nums">
                    ₹{Number(order.subtotal).toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between text-gray-600">
                  <span>Delivery Partner Fee</span>
                  {Number(order.delivery_fee) === 0 ? (
                    <span className="font-bold text-green-600">FREE</span>
                  ) : (
                    <span className="font-bold text-[#202020] tabular-nums">
                      ₹{Number(order.delivery_fee).toFixed(2)}
                    </span>
                  )}
                </div>

                <div className="flex justify-between text-gray-600">
                  <span>GST &amp; Restaurant Taxes (5%)</span>
                  <span className="font-bold text-[#202020] tabular-nums">
                    ₹{Number(order.tax_amount).toFixed(2)}
                  </span>
                </div>

                {Number(order.discount_amount) > 0 && (
                  <div className="flex justify-between text-green-700 font-bold">
                    <span>
                      Coupon Discount {order.promo_code ? `(${order.promo_code})` : ""}
                    </span>
                    <span className="tabular-nums">
                      -₹{Number(order.discount_amount).toFixed(2)}
                    </span>
                  </div>
                )}

                <div className="h-px bg-gray-100 my-2" />

                <div className="flex justify-between text-sm sm:text-base font-black text-[#202020]">
                  <span>Total Amount</span>
                  <span className="text-[#FF6B35] tabular-nums">
                    ₹{Number(order.total_amount).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Delivery Address & Payment Summary (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Delivery Address Snapshot */}
            <div className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#F0E4D8] shadow-premium space-y-4">
              <div className="flex items-center gap-3 pb-3.5 border-b border-[#F5EBE1]">
                <div className="w-10 h-10 rounded-2xl bg-orange-50 flex items-center justify-center shadow-xs">
                  {getAddressLabelIcon(addr.label)}
                </div>
                <div>
                  <h3 className="text-base font-black text-[#202020] tracking-tight">Delivery Destination</h3>
                  <p className="text-xs text-gray-500">Address snapshot preserved from order</p>
                </div>
              </div>

              <div className="text-xs text-[#202020] space-y-1.5 leading-relaxed">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm">{addr.recipient_name || "Customer"}</span>
                  {addr.label && (
                    <span className="bg-orange-50 text-orange-700 border border-orange-200/60 text-[10px] font-black px-2.5 py-0.5 rounded-full">
                      {addr.label}
                    </span>
                  )}
                </div>
                <p className="text-gray-500 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-gray-400" />
                  {addr.recipient_phone || "Not provided"}
                </p>
                <p className="text-gray-600 pt-1 font-medium">
                  {addr.street_address}
                  {addr.landmark ? `, Near ${addr.landmark}` : ""}
                </p>
                <p className="text-gray-600">
                  {addr.city}, {addr.state} - {addr.postal_code}
                </p>
              </div>

              {/* Special Instructions if recorded */}
              {order.special_instructions && (
                <div className="p-3.5 bg-orange-50/70 rounded-2xl text-xs text-gray-700 mt-2 border border-orange-200/60">
                  <span className="font-bold text-[#FF6B35] block text-[10px] uppercase tracking-wider mb-0.5">
                    Delivery Instructions:
                  </span>
                  <p className="leading-relaxed">{order.special_instructions}</p>
                </div>
              )}
            </div>

            {/* Payment Summary */}
            <div className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#F0E4D8] shadow-premium space-y-4">
              <div className="flex items-center gap-3 pb-3.5 border-b border-[#F5EBE1]">
                <div className="w-10 h-10 rounded-2xl bg-orange-50 text-[#FF6B35] flex items-center justify-center font-bold shadow-xs">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[#202020] tracking-tight">Payment Information</h3>
                  <p className="text-xs text-gray-500">Settlement verification</p>
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Method</span>
                  <span className="font-bold text-[#202020] uppercase">
                    {order.payment?.payment_method === "cod" ? "Cash on Delivery" : order.payment?.payment_method || "COD"}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Payment Status</span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded-full text-[11px] ${
                      isCancelled
                        ? "bg-gray-100 text-gray-600"
                        : order.payment?.status === "completed"
                        ? "bg-green-100 text-green-800"
                        : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {isCancelled
                      ? "Cancelled"
                      : order.payment?.status === "completed"
                      ? "Paid"
                      : "Pending (Pay on delivery)"}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Amount Due</span>
                  <span className="font-black text-sm text-[#202020]">
                    ₹{Number(order.total_amount).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* Helpful Actions & Navigation */}
            <div className="flex flex-col gap-2.5">
              <Link
                href="/my-orders"
                className="w-full bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 font-bold py-3.5 rounded-2xl text-xs text-center transition-colors flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to My Orders
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* ============================================================= */}
      {/* CANCELLATION CONFIRMATION MODAL                               */}
      {/* ============================================================= */}
      {cancelModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-gray-100 animate-scale-in text-left">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <h3 className="text-lg font-black text-[#202020]">Cancel this Order?</h3>
            <p className="text-xs text-gray-500 mt-1 leading-relaxed">
              Are you sure you want to cancel order <strong>{order.order_number}</strong>? Since the kitchen has not started cooking, cancellation is free.
            </p>

            {cancelError && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
                {cancelError}
              </div>
            )}

            <form onSubmit={handleCancelOrder} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Reason for Cancellation
                </label>
                <select
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 focus:border-[#FF6B35] text-xs text-[#202020] outline-none"
                >
                  {CANCELLATION_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              {cancelReason === "Other" && (
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Please specify
                  </label>
                  <input
                    type="text"
                    value={customReason}
                    onChange={(e) => setCustomReason(e.target.value)}
                    placeholder="Tell us why..."
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:border-[#FF6B35] text-xs text-[#202020] outline-none"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setCancelModalOpen(false)}
                  disabled={cancelling}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Keep Order
                </button>
                <button
                  type="submit"
                  disabled={cancelling}
                  className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md flex items-center gap-1.5 disabled:opacity-60 transition-colors"
                >
                  {cancelling ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Cancelling...
                    </>
                  ) : (
                    "Confirm Cancellation"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
