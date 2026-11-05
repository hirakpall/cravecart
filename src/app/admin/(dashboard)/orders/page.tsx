"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  ShoppingBag,
  Search,
  RefreshCw,
  CheckCircle2,
  ChefHat,
  Truck,
  Package,
  XCircle,
  Eye,
  AlertTriangle,
  ChevronDown,
  X,
  Phone,
  Mail,
  ShieldAlert,
  Loader2,
} from "lucide-react";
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
  notes?: string | null;
}

interface PaymentRow {
  id: string;
  payment_method: string;
  provider: string;
  status: string;
  amount: number;
  currency: string;
  transaction_id: string | null;
}

interface AdminOrder {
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
    id: string;
    name: string;
    image_url: string;
    cuisine: string;
  };
  customer?: {
    id: string;
    full_name: string | null;
    email: string;
    phone: string | null;
  };
  payment?: PaymentRow;
}

function OrdersContent() {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get("search") || "";
  const initialStatus = searchParams.get("status") || "all";

  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [dateFilter, setDateFilter] = useState("all");

  // Selected Order for Modal
  const [selectedOrder, setSelectedOrder] = useState<AdminOrder | null>(null);
  const [orderItems, setOrderItems] = useState<OrderItemRow[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);

  // Status advance & cancel states
  const [transitionLoading, setTransitionLoading] = useState(false);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [actionSuccessMessage, setActionSuccessMessage] = useState<string | null>(null);
  const [actionErrorMessage, setActionErrorMessage] = useState<string | null>(null);

  // Close order details modal safely
  const handleCloseModal = useCallback(() => {
    setSelectedOrder(null);
    setCancelModalOpen(false);
    setActionSuccessMessage(null);
    setActionErrorMessage(null);
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      setError(null);

      // Fetch orders with joined restaurants and customer profiles
      const { data, error: ordersErr } = (await (supabase.from("orders") as any)
        .select(`
          id,
          order_number,
          user_id,
          restaurant_id,
          status,
          subtotal,
          delivery_fee,
          tax_amount,
          discount_amount,
          total_amount,
          promo_code,
          special_instructions,
          delivery_address_snapshot,
          estimated_delivery_time,
          delivered_at,
          cancelled_at,
          cancellation_reason,
          created_at,
          updated_at,
          restaurants (
            id,
            name,
            image_url,
            cuisine
          ),
          profiles (
            id,
            full_name,
            email,
            phone
          )
        `)
        .order("created_at", { ascending: false })) as { data: any[] | null; error: any };

      if (ordersErr) throw ordersErr;

      // Fetch payment records to attach
      const { data: paymentsData, error: paymentsErr } = (await (supabase.from("payments") as any)
        .select("id, order_id, payment_method, provider, status, amount, currency, transaction_id")
        .order("attempt_number", { ascending: false })) as { data: any[] | null; error: any };

      if (paymentsErr) throw paymentsErr;

      const paymentMap = new Map<string, PaymentRow>();
      (paymentsData || []).forEach((p: any) => {
        if (!paymentMap.has(p.order_id)) {
          paymentMap.set(p.order_id, p as PaymentRow);
        }
      });

      const formattedOrders: AdminOrder[] = (data || []).map((o: any) => {
        return {
          id: o.id,
          order_number: o.order_number,
          user_id: o.user_id,
          restaurant_id: o.restaurant_id,
          status: o.status as AdminOrder["status"],
          subtotal: Number(o.subtotal) || 0,
          delivery_fee: Number(o.delivery_fee) || 0,
          tax_amount: Number(o.tax_amount) || 0,
          discount_amount: Number(o.discount_amount) || 0,
          total_amount: Number(o.total_amount) || 0,
          promo_code: o.promo_code,
          special_instructions: o.special_instructions,
          delivery_address_snapshot: (o.delivery_address_snapshot as AddressSnapshot) || {},
          estimated_delivery_time: o.estimated_delivery_time,
          delivered_at: o.delivered_at,
          cancelled_at: o.cancelled_at,
          cancellation_reason: o.cancellation_reason,
          created_at: o.created_at,
          updated_at: o.updated_at,
          restaurant: o.restaurants,
          customer: o.profiles,
          payment: paymentMap.get(o.id),
        };
      });

      setOrders(formattedOrders);

      // Keep selected order updated with latest status if open, without re-opening if closed
      setSelectedOrder((current) => {
        if (!current) return null;
        const updated = formattedOrders.find((x) => x.id === current.id);
        return updated || current;
      });
    } catch (err: unknown) {
      console.error("Error loading orders:", err);
      setError(
        err instanceof Error ? err.message : "Failed to load orders from database."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // If initial search changes via URL
  useEffect(() => {
    if (initialSearch) {
      setSearchQuery(initialSearch);
    }
  }, [initialSearch]);

  // Handle Escape key and body scroll lock when modal is open
  useEffect(() => {
    if (!selectedOrder) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (cancelModalOpen) {
          setCancelModalOpen(false);
        } else {
          handleCloseModal();
        }
      }
    };

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [selectedOrder, cancelModalOpen, handleCloseModal]);

  // Open order details modal & load line items
  const handleOpenDetails = async (order: AdminOrder) => {
    setSelectedOrder(order);
    setActionSuccessMessage(null);
    setActionErrorMessage(null);
    setLoadingItems(true);

    try {
      const { data: items, error: itemsErr } = (await (supabase.from("order_items") as any)
        .select("id, name, price, quantity, total_price, is_veg, notes")
        .eq("order_id", order.id)) as { data: any[] | null; error: any };

      if (itemsErr) throw itemsErr;
      setOrderItems((items as OrderItemRow[]) || []);
    } catch (err) {
      console.error("Error loading order items:", err);
    } finally {
      setLoadingItems(false);
    }
  };

  // Status transition handler
  const handleAdvanceStatus = async (orderId: string, nextStatus: string) => {
    setTransitionLoading(true);
    setActionSuccessMessage(null);
    setActionErrorMessage(null);

    try {
      const { error } = await (supabase.rpc as any)("update_partner_order_status", {
        p_order_id: orderId,
        p_next_status: nextStatus,
      });

      if (error) {
        throw new Error(error.message);
      }

      setActionSuccessMessage(
        `Order status successfully transitioned to "${nextStatus.replace(/_/g, " ").toUpperCase()}".`
      );
      await fetchOrders();
    } catch (err: unknown) {
      console.error("Status transition failed:", err);
      setActionErrorMessage(
        err instanceof Error
          ? err.message
          : "Could not advance order status. Please verify transition rules."
      );
    } finally {
      setTransitionLoading(false);
    }
  };

  // Order cancellation handler
  const handleConfirmCancel = async () => {
    if (!selectedOrder) return;
    setTransitionLoading(true);
    setActionSuccessMessage(null);
    setActionErrorMessage(null);

    try {
      const reasonToUse = cancelReason.trim() || "Administrative cancellation";
      const { error } = await (supabase.rpc as any)("cancel_order", {
        p_order_id: selectedOrder.id,
        p_reason: reasonToUse,
      });

      if (error) {
        throw new Error(error.message);
      }

      setActionSuccessMessage("Order was successfully cancelled and recorded.");
      setCancelModalOpen(false);
      setCancelReason("");
      await fetchOrders();
    } catch (err: unknown) {
      console.error("Cancellation failed:", err);
      setActionErrorMessage(
        err instanceof Error ? err.message : "Failed to cancel order."
      );
    } finally {
      setTransitionLoading(false);
    }
  };

  // Determine next valid status in workflow
  const getNextStatusAction = (currentStatus: string) => {
    switch (currentStatus) {
      case "placed":
        return {
          target: "confirmed",
          label: "Confirm Order",
          icon: CheckCircle2,
          btnColor: "bg-sky-600 hover:bg-sky-700 text-white",
        };
      case "confirmed":
        return {
          target: "preparing",
          label: "Start Kitchen Preparation",
          icon: ChefHat,
          btnColor: "bg-amber-600 hover:bg-amber-700 text-white",
        };
      case "preparing":
        return {
          target: "out_for_delivery",
          label: "Dispatch for Delivery",
          icon: Truck,
          btnColor: "bg-purple-600 hover:bg-purple-700 text-white",
        };
      case "out_for_delivery":
        return {
          target: "delivered",
          label: "Mark Order Delivered",
          icon: Package,
          btnColor: "bg-emerald-600 hover:bg-emerald-700 text-white",
        };
      default:
        return null;
    }
  };

  // Filter orders
  const filteredOrders = orders.filter((o) => {
    // Search
    const q = searchQuery.toLowerCase().trim();
    if (q) {
      const matchOrderNum = o.order_number.toLowerCase().includes(q);
      const matchCustomer =
        o.customer?.full_name?.toLowerCase().includes(q) ||
        o.customer?.email?.toLowerCase().includes(q);
      const matchRestaurant = o.restaurant?.name?.toLowerCase().includes(q);
      if (!matchOrderNum && !matchCustomer && !matchRestaurant) {
        return false;
      }
    }

    // Status Filter
    if (statusFilter !== "all" && o.status !== statusFilter) {
      return false;
    }

    // Date Filter
    if (dateFilter !== "all") {
      const orderDate = new Date(o.created_at);
      const now = new Date();
      if (dateFilter === "today") {
        if (orderDate.toDateString() !== now.toDateString()) return false;
      } else if (dateFilter === "7days") {
        const diffDays = (now.getTime() - orderDate.getTime()) / (1000 * 3600 * 24);
        if (diffDays > 7) return false;
      } else if (dateFilter === "30days") {
        const diffDays = (now.getTime() - orderDate.getTime()) / (1000 * 3600 * 24);
        if (diffDays > 30) return false;
      }
    }

    return true;
  });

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

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#202020] tracking-tight">
            Order Management
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Inspect live transactions, advance lifecycle states, or handle cancellations.
          </p>
        </div>

        <button
          onClick={() => {
            setRefreshing(true);
            fetchOrders();
          }}
          disabled={refreshing || loading}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-700 hover:border-orange-200 hover:text-[#FF6B35] shadow-sm transition-all duration-150 disabled:opacity-50 self-start sm:self-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-[#FF6B35]" : ""}`}
          />
          <span>{refreshing ? "Refreshing..." : "Refresh Live Orders"}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-red-700 text-sm">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <div className="flex-1 font-medium">{error}</div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] flex flex-col md:flex-row items-stretch md:items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by order number (ORD-...), customer, or restaurant..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-xs text-[#202020] placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-[#FF6B35] transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Status Dropdown */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="appearance-none bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-700 py-2.5 pl-3 pr-8 rounded-xl focus:bg-white focus:outline-none focus:border-[#FF6B35] transition-all cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="placed">Placed</option>
              <option value="confirmed">Confirmed</option>
              <option value="preparing">Preparing</option>
              <option value="out_for_delivery">Out for Delivery</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Date Filter Dropdown */}
          <div className="relative">
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="appearance-none bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-700 py-2.5 pl-3 pr-8 rounded-xl focus:bg-white focus:outline-none focus:border-[#FF6B35] transition-all cursor-pointer"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="7days">Last 7 Days</option>
              <option value="30days">Last 30 Days</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Orders Count and Active Filter Pills */}
      <div className="flex items-center justify-between text-xs text-gray-500 px-1">
        <div>
          Showing <span className="font-bold text-[#202020]">{filteredOrders.length}</span> of{" "}
          <span className="font-bold text-[#202020]">{orders.length}</span> orders
        </div>

        {(statusFilter !== "all" || searchQuery || dateFilter !== "all") && (
          <button
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
              setDateFilter("all");
            }}
            className="text-[#FF6B35] font-bold hover:underline"
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-16 text-center text-gray-400 text-sm flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#FF6B35]" />
              <span>Loading orders from database...</span>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-16 text-center text-gray-400 text-sm">
              <ShoppingBag className="w-10 h-10 mx-auto text-gray-300 mb-2" />
              <div className="font-bold text-gray-600">No orders matching your criteria</div>
              <p className="text-xs text-gray-400 mt-1">
                Try adjusting your search query or status filter.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFF9F3]/60 text-gray-400 uppercase tracking-wider font-bold border-b border-gray-100">
                <tr>
                  <th className="py-4 px-6">Order ID</th>
                  <th className="py-4 px-6">Customer</th>
                  <th className="py-4 px-6">Restaurant</th>
                  <th className="py-4 px-6">Placed On</th>
                  <th className="py-4 px-6">Total (₹)</th>
                  <th className="py-4 px-6">Payment</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map((ord) => {
                  const dateStr = new Date(ord.created_at).toLocaleString("en-IN", {
                    month: "short",
                    day: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  });

                  const nextAction = getNextStatusAction(ord.status);

                  return (
                    <tr
                      key={ord.id}
                      className="hover:bg-orange-50/40 transition-colors font-medium text-gray-700"
                    >
                      {/* Order Number */}
                      <td className="py-4 px-6">
                        <button
                          type="button"
                          onClick={() => handleOpenDetails(ord)}
                          className="font-mono font-bold text-[#FF6B35] hover:underline cursor-pointer"
                        >
                          #{ord.order_number}
                        </button>
                      </td>

                      {/* Customer */}
                      <td className="py-4 px-6">
                        <div className="font-bold text-[#202020] truncate max-w-[140px]">
                          {ord.customer?.full_name || "Customer"}
                        </div>
                        <div className="text-[10px] text-gray-400 truncate max-w-[140px]">
                          {ord.customer?.email}
                        </div>
                      </td>

                      {/* Restaurant */}
                      <td className="py-4 px-6 font-semibold text-[#202020]">
                        <div className="truncate max-w-[140px]">
                          {ord.restaurant?.name || "Restaurant"}
                        </div>
                        <div className="text-[10px] text-gray-400 truncate max-w-[140px]">
                          {ord.restaurant?.cuisine}
                        </div>
                      </td>

                      {/* Placed At */}
                      <td className="py-4 px-6 text-gray-500 whitespace-nowrap">
                        {dateStr}
                      </td>

                      {/* Amount */}
                      <td className="py-4 px-6 font-black text-[#202020] whitespace-nowrap">
                        ₹{ord.total_amount.toFixed(2)}
                      </td>

                      {/* Payment */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-1.5">
                          <span className="uppercase text-[10px] font-bold px-2 py-0.5 rounded-md bg-gray-100 text-gray-700">
                            {ord.payment?.payment_method || "COD"}
                          </span>
                          <span
                            className={`w-2 h-2 rounded-full ${
                              ord.payment?.status === "completed"
                                ? "bg-emerald-500"
                                : ord.payment?.status === "refund_pending" || ord.payment?.status === "refunded"
                                ? "bg-rose-500"
                                : "bg-amber-400"
                            }`}
                            title={`Payment status: ${ord.payment?.status || "pending"}`}
                          />
                        </div>
                      </td>

                      {/* Order Status */}
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${getStatusBadge(
                            ord.status
                          )}`}
                        >
                          {ord.status.replace(/_/g, " ")}
                        </span>
                      </td>

                      {/* Action buttons */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {/* Quick Advance Button if available */}
                          {nextAction && (
                            <button
                              type="button"
                              onClick={() => handleAdvanceStatus(ord.id, nextAction.target)}
                              disabled={transitionLoading}
                              title={nextAction.label}
                              className={`p-1.5 rounded-lg text-xs font-bold shadow-sm transition-all ${nextAction.btnColor}`}
                            >
                              <nextAction.icon className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleOpenDetails(ord)}
                            className="p-1.5 rounded-lg bg-gray-100 hover:bg-[#FF6B35] hover:text-white text-gray-600 transition-colors"
                            title="Inspect Order Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* ORDER DETAILS MODAL / DRAWER */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 cursor-pointer"
          onClick={handleCloseModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-details-title"
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-gray-100 animate-scale-in overflow-hidden relative cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-orange-50/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FF6B35] text-white flex items-center justify-center font-bold">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 id="order-details-title" className="text-lg font-black text-[#202020]">
                      Order #{selectedOrder.order_number}
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider border ${getStatusBadge(
                        selectedOrder.status
                      )}`}
                    >
                      {selectedOrder.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    Placed on {new Date(selectedOrder.created_at).toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCloseModal();
                }}
                aria-label="Close order details"
                className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Notification messages inside modal */}
            {actionSuccessMessage && (
              <div className="mx-6 mt-4 p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>{actionSuccessMessage}</span>
              </div>
            )}
            {actionErrorMessage && (
              <div className="mx-6 mt-4 p-3 bg-red-50 border border-red-200 text-red-800 text-xs font-semibold rounded-xl flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
                <span>{actionErrorMessage}</span>
              </div>
            )}

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Order Status Action Banner */}
              <div className="p-4 rounded-2xl bg-[#FFF9F3] border border-orange-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                    Current Workflow Stage
                  </div>
                  <div className="text-sm font-black text-[#202020] capitalize mt-0.5">
                    {selectedOrder.status.replace(/_/g, " ")}
                  </div>
                  {selectedOrder.cancelled_at && (
                    <div className="text-xs text-rose-600 mt-1">
                      Reason: {selectedOrder.cancellation_reason || "Administrative cancellation"}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {/* Next Step Transition Button */}
                  {getNextStatusAction(selectedOrder.status) && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = getNextStatusAction(selectedOrder.status);
                        if (next) handleAdvanceStatus(selectedOrder.id, next.target);
                      }}
                      disabled={transitionLoading}
                      className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold shadow-md transition-all ${
                        getNextStatusAction(selectedOrder.status)!.btnColor
                      } disabled:opacity-50`}
                    >
                      {transitionLoading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        React.createElement(
                          getNextStatusAction(selectedOrder.status)!.icon,
                          { className: "w-3.5 h-3.5" }
                        )
                      )}
                      <span>{getNextStatusAction(selectedOrder.status)!.label}</span>
                    </button>
                  )}

                  {/* Cancel Button if eligible */}
                  {["placed", "confirmed", "preparing"].includes(selectedOrder.status) && (
                    <button
                      type="button"
                      onClick={() => setCancelModalOpen(true)}
                      disabled={transitionLoading}
                      className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors disabled:opacity-50"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>
              </div>

              {/* Customer & Restaurant 2-Column Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Customer Details */}
                <div className="p-4 bg-gray-50/70 rounded-2xl border border-gray-100 space-y-2">
                  <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                    Customer Information
                  </div>
                  <div className="font-bold text-sm text-[#202020]">
                    {selectedOrder.customer?.full_name || "Customer"}
                  </div>
                  <div className="text-xs text-gray-600 flex items-center gap-2">
                    <Mail className="w-3.5 h-3.5 text-gray-400" />
                    <span>{selectedOrder.customer?.email}</span>
                  </div>
                  {selectedOrder.customer?.phone && (
                    <div className="text-xs text-gray-600 flex items-center gap-2">
                      <Phone className="w-3.5 h-3.5 text-gray-400" />
                      <span>{selectedOrder.customer.phone}</span>
                    </div>
                  )}

                  {/* Address Snapshot */}
                  <div className="pt-2 border-t border-gray-200/60 mt-2">
                    <div className="text-[10px] font-bold text-gray-400 uppercase">
                      Delivery Address ({selectedOrder.delivery_address_snapshot.label || "Home"})
                    </div>
                    <div className="text-xs text-gray-700 mt-0.5 leading-relaxed">
                      {selectedOrder.delivery_address_snapshot.recipient_name && (
                        <div className="font-semibold">
                          Recipient: {selectedOrder.delivery_address_snapshot.recipient_name}
                        </div>
                      )}
                      {selectedOrder.delivery_address_snapshot.street_address}
                      {selectedOrder.delivery_address_snapshot.landmark &&
                        `, Near ${selectedOrder.delivery_address_snapshot.landmark}`}
                      <br />
                      {selectedOrder.delivery_address_snapshot.city},{" "}
                      {selectedOrder.delivery_address_snapshot.postal_code}
                    </div>
                  </div>
                </div>

                {/* Restaurant & Payment Details */}
                <div className="p-4 bg-gray-50/70 rounded-2xl border border-gray-100 space-y-2">
                  <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                    Restaurant & Payment
                  </div>
                  <div className="font-bold text-sm text-[#202020]">
                    {selectedOrder.restaurant?.name || "Restaurant"}
                  </div>
                  <div className="text-xs text-gray-500">
                    {selectedOrder.restaurant?.cuisine}
                  </div>

                  <div className="pt-2 border-t border-gray-200/60 mt-2 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-500">Payment Method:</span>
                      <span className="font-bold uppercase text-[#202020]">
                        {selectedOrder.payment?.payment_method || "COD"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-gray-500">Payment Status:</span>
                      <span className="font-bold capitalize text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                        {selectedOrder.payment?.status || "pending"}
                      </span>
                    </div>
                    {selectedOrder.payment?.transaction_id && (
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500">Transaction ID:</span>
                        <span className="font-mono text-[10px] text-gray-700 truncate max-w-[140px]">
                          {selectedOrder.payment.transaction_id}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Special Instructions if any */}
              {selectedOrder.special_instructions && (
                <div className="p-3.5 bg-amber-50/70 border border-amber-200/60 rounded-xl text-xs text-amber-900">
                  <span className="font-bold">Customer Note / Special Instructions: </span>
                  {selectedOrder.special_instructions}
                </div>
              )}

              {/* Order Items Table */}
              <div>
                <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">
                  Line Items Snapshot
                </div>
                {loadingItems ? (
                  <div className="p-6 text-center text-xs text-gray-400">
                    Loading item snapshot...
                  </div>
                ) : orderItems.length === 0 ? (
                  <div className="p-4 text-center text-xs text-gray-400 bg-gray-50 rounded-xl">
                    No item rows attached to this order.
                  </div>
                ) : (
                  <div className="border border-gray-100 rounded-2xl overflow-hidden divide-y divide-gray-100">
                    {orderItems.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 flex items-center justify-between text-xs hover:bg-gray-50/50"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                              item.is_veg
                                ? "border-emerald-600 text-emerald-600"
                                : "border-rose-600 text-rose-600"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                item.is_veg ? "bg-emerald-600" : "bg-rose-600"
                              }`}
                            />
                          </span>
                          <div>
                            <div className="font-bold text-[#202020]">
                              {item.name}
                            </div>
                            {item.notes && (
                              <div className="text-[10px] text-gray-400">
                                Note: {item.notes}
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="font-bold text-[#202020]">
                            ₹{item.total_price.toFixed(2)}
                          </div>
                          <div className="text-[10px] text-gray-400">
                            {item.quantity} × ₹{item.price.toFixed(2)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Financial Calculation Breakdown */}
              <div className="p-4 bg-gray-50/80 rounded-2xl space-y-2 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal:</span>
                  <span className="font-semibold">₹{selectedOrder.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Delivery Fee:</span>
                  <span className="font-semibold">₹{selectedOrder.delivery_fee.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Taxes (5% GST):</span>
                  <span className="font-semibold">₹{selectedOrder.tax_amount.toFixed(2)}</span>
                </div>
                {selectedOrder.discount_amount > 0 && (
                  <div className="flex justify-between text-emerald-600 font-semibold">
                    <span>
                      Discount {selectedOrder.promo_code ? `(${selectedOrder.promo_code})` : ""}:
                    </span>
                    <span>-₹{selectedOrder.discount_amount.toFixed(2)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-gray-200 flex justify-between text-sm font-black text-[#202020]">
                  <span>Total Amount:</span>
                  <span>₹{selectedOrder.total_amount.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-gray-100 flex items-center justify-end bg-gray-50/50">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCloseModal();
                }}
                className="px-5 py-2.5 rounded-xl bg-gray-200 hover:bg-gray-300 text-xs font-bold text-gray-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CANCELLATION CONFIRMATION DIALOG */}
      {cancelModalOpen && selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 cursor-pointer"
          onClick={() => setCancelModalOpen(false)}
        >
          <div
            className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-rose-100 animate-scale-in cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-lg font-black text-[#202020]">
                Cancel Order #{selectedOrder.order_number}?
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                Cancelling this order will stop restaurant preparation and dispatch.
                If online payment was completed, it will automatically initiate the refund pending workflow.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                Cancellation Reason:
              </label>
              <textarea
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Customer requested cancellation, Kitchen stock unavailable, etc."
                className="w-full p-3 rounded-xl border border-gray-200 text-xs text-[#202020] placeholder:text-gray-400 focus:outline-none focus:border-rose-400 h-20 resize-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCancelModalOpen(false)}
                disabled={transitionLoading}
                className="py-2.5 rounded-xl text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                Nevermind
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={transitionLoading}
                className="py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-md shadow-rose-600/20 transition-all flex items-center justify-center gap-1.5"
              >
                {transitionLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <XCircle className="w-3.5 h-3.5" />
                )}
                <span>Confirm Cancel</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="p-16 text-center text-gray-400 text-sm flex flex-col items-center justify-center gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-[#FF6B35]" />
          <span>Loading order management portal...</span>
        </div>
      }
    >
      <OrdersContent />
    </Suspense>
  );
}
