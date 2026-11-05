"use client";

import React, { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Package,
  MapPin,
  Clock,
  ArrowRight,
  ShoppingBag,
  Banknote,
  Receipt,
  Leaf,
  ChevronRight,
  AlertCircle,
  Loader2,
  Phone,
  Home,
  Copy,
  Check,
  Sparkles,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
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
  name: string;
  price: number;
  quantity: number;
  total_price: number;
  is_veg: boolean;
}

interface OrderDetail {
  id: string;
  order_number: string;
  user_id: string;
  restaurant_id: string;
  status: string;
  subtotal: number;
  delivery_fee: number;
  tax_amount: number;
  discount_amount: number;
  total_amount: number;
  promo_code: string | null;
  special_instructions: string | null;
  delivery_address_snapshot: AddressSnapshot;
  created_at: string;
  restaurant?: {
    name?: string;
    image_url?: string;
    cuisine?: string;
    delivery_time_display?: string;
  } | null;
  order_items: OrderItemRow[];
  payment?: {
    payment_method: string;
    status: string;
    amount: number;
  } | null;
}

const STATUS_LABELS: Record<string, { label: string; color: string }> = {
  placed: { label: "Order Placed", color: "bg-blue-100 text-blue-800" },
  confirmed: { label: "Confirmed", color: "bg-indigo-100 text-indigo-800" },
  preparing: { label: "Preparing", color: "bg-amber-100 text-amber-800" },
  out_for_delivery: { label: "Out for Delivery", color: "bg-purple-100 text-purple-800" },
  delivered: { label: "Delivered", color: "bg-green-100 text-green-800" },
  cancelled: { label: "Cancelled", color: "bg-red-100 text-red-800" },
};

export default function OrderSuccessPage({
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
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const handleCopyOrderNumber = () => {
    if (order?.order_number) {
      navigator.clipboard.writeText(order.order_number);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push(`/login?redirectTo=/order-success/${orderId}`);
      return;
    }

    let isMounted = true;
    async function loadOrder() {
      if (!user) return;
      try {
        setLoading(true);

        // Fetch order strictly scoped to authenticated user_id
        const { data: orderData, error: orderErr } = (await supabase
          .from("orders")
          .select("*")
          .eq("id", orderId)
          .eq("user_id", user.id)
          .maybeSingle()) as unknown as {
          data: any | null;
          error: { message: string } | null;
        };

        if (orderErr || !orderData) {
          throw new Error("Order not found or you do not have permission to view this order.");
        }

        // Fetch associated restaurant
        let restData: any = null;
        if (orderData.restaurant_id) {
          const { data } = await supabase
            .from("restaurants")
            .select("name, image_url, cuisine, delivery_time_display")
            .eq("id", orderData.restaurant_id)
            .maybeSingle();
          restData = data;
        }

        // Fetch frozen order_items
        const { data: itemsData } = await supabase
          .from("order_items")
          .select("id, name, price, quantity, total_price, is_veg")
          .eq("order_id", orderId);

        // Fetch payment
        const { data: payData } = await supabase
          .from("payments")
          .select("payment_method, status, amount")
          .eq("order_id", orderId)
          .maybeSingle();

        if (isMounted) {
          setOrder({
            ...orderData,
            restaurant: restData,
            order_items: (itemsData as OrderItemRow[]) || [],
            payment: payData || null,
          });
        }
      } catch (err: unknown) {
        console.error("Failed to load order confirmation:", err);
        if (isMounted) {
          setErrorMessage(
            err instanceof Error ? err.message : "Failed to load order details"
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadOrder();

    return () => {
      isMounted = false;
    };
  }, [user, authLoading, orderId, router]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
        <Navbar />
        <div className="flex-1 max-w-7xl mx-auto px-4 py-20 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-[#FF6B35]" />
          <p className="text-sm font-bold text-[#202020]">Retrieving order confirmation...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (errorMessage || !order) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
        <Navbar />
        <div className="flex-1 max-w-md mx-auto px-4 pt-28 pb-16 flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-3xl bg-red-100 text-red-600 flex items-center justify-center mb-5">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-[#202020] mb-2">Order Not Found</h1>
          <p className="text-sm text-gray-500 mb-6 leading-relaxed">
            {errorMessage || "We could not find the order you are looking for."}
          </p>
          <Link
            href="/my-orders"
            className="btn-primary text-white font-bold px-6 py-3.5 rounded-2xl shadow-md text-sm"
          >
            Go to My Orders
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  const addr = order.delivery_address_snapshot || {};
  const statusInfo = STATUS_LABELS[order.status] || {
    label: order.status,
    color: "bg-gray-100 text-gray-800",
  };

  return (
    <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
      <Navbar />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 pt-24 sm:pt-28 pb-16">
        {/* Celebration Header Card */}
        <div className="relative overflow-hidden bg-white rounded-[32px] p-6 sm:p-10 border border-[#F0E4D8] shadow-premium text-center space-y-5 mb-8">
          {/* Subtle Ambient Decorative Glow */}
          <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-gradient-to-b from-orange-200/40 via-amber-100/20 to-transparent rounded-full blur-3xl pointer-events-none" />

          {/* Double Animated Glow Icon */}
          <div className="relative inline-flex items-center justify-center">
            <div className="absolute w-24 h-24 rounded-full bg-emerald-400/20 animate-ping opacity-75" />
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white shadow-xl shadow-emerald-500/30 relative z-10 animate-scale-in">
              <CheckCircle2 className="w-12 h-12 sm:w-14 sm:h-14 stroke-[2.5]" />
            </div>
          </div>

          <div className="relative z-10 space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-black uppercase tracking-wider shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              Order Placed Successfully
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-[#202020] tracking-tight">
              Deliciousness is on its way!
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
              Your order has been transmitted directly to the kitchen. Chef is getting ready to prepare your hot &amp; fresh meal.
            </p>
          </div>

          {/* Order Reference Pill with 1-click Copy */}
          <div className="relative z-10 inline-flex items-center gap-2 px-4 py-2 bg-orange-50/70 border border-orange-200/80 rounded-2xl">
            <span className="text-xs text-gray-500 font-medium">Order Reference:</span>
            <span className="text-xs font-black text-[#FF6B35] tracking-wide font-mono">
              #{order.order_number}
            </span>
            <button
              type="button"
              onClick={handleCopyOrderNumber}
              className="p-1 text-orange-600 hover:text-orange-800 hover:bg-orange-100 rounded-lg transition-colors cursor-pointer"
              title="Copy Order ID"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* Quick Info Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 border-t border-[#F5EBE1] text-left relative z-10">
            <div className="p-3.5 bg-[#FFF9F3] rounded-2xl border border-orange-100/60">
              <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">
                Status
              </span>
              <span
                className={`text-[11px] font-black px-2.5 py-0.5 rounded-full inline-block mt-1 ${statusInfo.color}`}
              >
                {statusInfo.label}
              </span>
            </div>

            <div className="p-3.5 bg-[#FFF9F3] rounded-2xl border border-orange-100/60">
              <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">
                Est. Delivery
              </span>
              <span className="text-xs font-black text-emerald-700 flex items-center gap-1 mt-1">
                <Clock className="w-3.5 h-3.5" />
                {order.restaurant?.delivery_time_display || "30-40 mins"}
              </span>
            </div>

            <div className="p-3.5 bg-[#FFF9F3] rounded-2xl border border-orange-100/60">
              <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">
                Payment Mode
              </span>
              <span className="text-xs font-black text-[#202020] block mt-1">
                Cash on Delivery
              </span>
            </div>

            <div className="p-3.5 bg-[#FFF9F3] rounded-2xl border border-orange-100/60">
              <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">
                Amount Due
              </span>
              <span className="text-xs font-black text-[#FF6B35] block mt-1">
                ₹{Number(order.total_amount).toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Detailed Breakdown Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* Restaurant & Ordered Items */}
          <div className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#F0E4D8] shadow-premium space-y-4">
            <div className="flex items-center gap-3.5 pb-4 border-b border-[#F5EBE1]">
              <img
                src={
                  order.restaurant?.image_url ||
                  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&h=400&fit=crop&auto=format"
                }
                alt={order.restaurant?.name || "Restaurant"}
                className="w-14 h-14 rounded-2xl object-cover shadow-sm border border-gray-100 flex-shrink-0"
              />
              <div className="min-w-0">
                <h3 className="text-base font-black text-[#202020] truncate">
                  {order.restaurant?.name || "Partner Restaurant"}
                </h3>
                <p className="text-xs text-gray-500 truncate">
                  {order.restaurant?.cuisine || "Specialty Kitchen"}
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-black text-gray-400 uppercase tracking-wider">
                Receipt Items ({order.order_items.length})
              </h4>
              <div className="divide-y divide-gray-50">
                {order.order_items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.is_veg ? (
                        <span className="w-3.5 h-3.5 rounded border border-green-600 flex items-center justify-center flex-shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-600" />
                        </span>
                      ) : (
                        <span className="w-3.5 h-3.5 rounded border border-red-600 flex items-center justify-center flex-shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                        </span>
                      )}
                      <div className="truncate">
                        <span className="font-bold text-[#202020]">{item.name}</span>
                        <span className="text-gray-400 ml-1.5 font-semibold">
                          × {item.quantity}
                        </span>
                      </div>
                    </div>
                    <span className="font-black text-[#202020] tabular-nums">
                      ₹{Number(item.total_price).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Bill Calculation */}
            <div className="pt-3 border-t border-[#F5EBE1] space-y-2 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Item Subtotal</span>
                <span className="font-bold text-[#202020]">
                  ₹{Number(order.subtotal).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery Partner Fee</span>
                {Number(order.delivery_fee) === 0 ? (
                  <span className="font-bold text-emerald-700">FREE</span>
                ) : (
                  <span className="font-semibold text-[#202020]">₹{Number(order.delivery_fee).toFixed(2)}</span>
                )}
              </div>
              <div className="flex justify-between text-gray-600">
                <span>GST &amp; Restaurant Tax (5%)</span>
                <span>₹{Number(order.tax_amount).toFixed(2)}</span>
              </div>
              {Number(order.discount_amount) > 0 && (
                <div className="flex justify-between text-emerald-700 font-black">
                  <span>Promo Discount ({order.promo_code || "Applied"})</span>
                  <span>-₹{Number(order.discount_amount).toFixed(2)}</span>
                </div>
              )}
              <div className="h-px bg-[#F5EBE1] my-1" />
              <div className="flex justify-between text-base font-black text-[#202020]">
                <span>Total COD Amount</span>
                <span className="text-[#FF6B35]">
                  ₹{Number(order.total_amount).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Delivery & Payment Snapshot */}
          <div className="space-y-6">
            {/* Address Snapshot */}
            <div className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#F0E4D8] shadow-premium space-y-3.5">
              <div className="flex items-center gap-2.5 text-xs font-black text-gray-400 uppercase tracking-wider">
                <MapPin className="w-4 h-4 text-[#FF6B35]" />
                Delivery Address Destination
              </div>

              <div className="text-xs text-[#202020] space-y-1.5">
                <p className="font-black text-sm">
                  {addr.recipient_name || "Customer"}
                  <span className="ml-2 font-normal text-gray-500">
                    {addr.recipient_phone}
                  </span>
                </p>
                <p className="text-gray-600 leading-relaxed">
                  {addr.street_address}
                  {addr.landmark ? `, Near ${addr.landmark}` : ""}
                </p>
                <p className="text-gray-600 font-medium">
                  {addr.city}, {addr.state} - {addr.postal_code}
                </p>
              </div>

              {order.special_instructions && (
                <div className="p-3 bg-orange-50/70 border border-orange-200/60 rounded-2xl text-xs text-gray-700 mt-2">
                  <span className="font-bold text-[#FF6B35] block text-[10px] uppercase tracking-wide">
                    Delivery Instructions:
                  </span>
                  {order.special_instructions}
                </div>
              )}
            </div>

            {/* Payment Method Details */}
            <div className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#F0E4D8] shadow-premium space-y-3.5">
              <div className="flex items-center gap-2.5 text-xs font-black text-gray-400 uppercase tracking-wider">
                <Banknote className="w-4 h-4 text-[#FF6B35]" />
                Payment Settlement
              </div>

              <div className="p-4 bg-gradient-to-r from-orange-50/40 via-amber-50/20 to-orange-50/40 rounded-2xl border border-orange-200/60 flex items-center justify-between text-xs">
                <div>
                  <span className="font-black text-[#202020] block text-sm">
                    Cash on Delivery (COD)
                  </span>
                  <span className="text-gray-500 text-[11px]">
                    Settlement: <strong className="text-amber-700">Pay on Delivery</strong> (Cash or UPI)
                  </span>
                </div>
                <span className="font-black text-base text-[#FF6B35]">
                  ₹{Number(order.total_amount).toFixed(2)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Action Navigation Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href={`/my-orders/${orderId}`}
            className="w-full sm:w-auto btn-primary text-white font-black px-8 py-4 rounded-2xl shadow-xl shadow-orange-500/30 hover:shadow-orange-500/40 active:scale-98 transition-all flex items-center justify-center gap-2.5 text-sm cursor-pointer"
          >
            <Clock className="w-4 h-4" />
            Track Live Order Status
            <ArrowRight className="w-4 h-4" />
          </Link>

          <Link
            href="/my-orders"
            className="w-full sm:w-auto bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 font-bold px-7 py-4 rounded-2xl text-sm text-center transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <Package className="w-4 h-4" />
            View Order History
          </Link>

          <Link
            href="/"
            className="w-full sm:w-auto bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 font-bold px-7 py-4 rounded-2xl text-sm text-center transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <ShoppingBag className="w-4 h-4" />
            Order More Food
          </Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}
