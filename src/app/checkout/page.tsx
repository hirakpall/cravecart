"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ShoppingBag,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Truck,
  Clock,
  Sparkles,
  Banknote,
  CreditCard,
  ChevronRight,
  Loader2,
  Tag,
  Leaf,
  Flame,
  Info,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import AddressManager, {
  type AddressRow,
} from "@/components/checkout/AddressManager";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { supabase } from "@/lib/supabase";
import { validatePromoCode, type PromoValidationResult } from "@/lib/promos";

interface RestaurantDetail {
  id: string;
  name: string;
  cuisine: string;
  delivery_time_display: string;
  delivery_fee: number;
  image_url: string;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const {
    items,
    restaurantId,
    restaurantName,
    isLoading: cartLoading,
    clearCart,
  } = useCart();

  // State
  const [selectedAddress, setSelectedAddress] = useState<AddressRow | null>(null);
  const [specialInstructions, setSpecialInstructions] = useState<string>("");
  const [selectedChips, setSelectedChips] = useState<string[]>([]);
  const [paymentMethod] = useState<"cod">("cod"); // COD is the active method

  // Promo code state
  const [promoInput, setPromoInput] = useState<string>("");
  const [appliedPromo, setAppliedPromo] = useState<PromoValidationResult | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);

  // Restaurant details state
  const [restaurant, setRestaurant] = useState<RestaurantDetail | null>(null);
  const [loadingRestaurant, setLoadingRestaurant] = useState<boolean>(false);

  // Submission state
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  /**
   * Quick instruction chips
   */
  const QUICK_INSTRUCTIONS = [
    "Leave at the door",
    "Don't ring the bell",
    "Call before arriving",
    "Avoid plastic cutlery",
  ];

  const handleToggleChip = (chip: string) => {
    if (selectedChips.includes(chip)) {
      setSelectedChips(selectedChips.filter((c) => c !== chip));
    } else {
      setSelectedChips([...selectedChips, chip]);
    }
  };

  /**
   * Fetch active restaurant details to guarantee accurate delivery fee
   */
  useEffect(() => {
    const activeRestId =
      restaurantId ||
      (items.length > 0 && items[0].dish.restaurantId) ||
      "r1";

    if (!activeRestId) return;

    let isMounted = true;
    async function fetchRestaurant() {
      try {
        setLoadingRestaurant(true);
        const { data, error } = (await supabase
          .from("restaurants")
          .select("id, name, cuisine, delivery_time_display, delivery_fee, image_url")
          .eq("id", activeRestId)
          .maybeSingle()) as unknown as {
          data: RestaurantDetail | null;
          error: { message: string } | null;
        };

        if (!error && data && isMounted) {
          setRestaurant({
            ...data,
            delivery_fee: Number(data.delivery_fee) || 0,
          });
        }
      } catch (err) {
        console.error("Failed to fetch checkout restaurant:", err);
      } finally {
        if (isMounted) setLoadingRestaurant(false);
      }
    }

    fetchRestaurant();

    return () => {
      isMounted = false;
    };
  }, [restaurantId, items]);

  /**
   * Calculations mirroring Postgres create_order_checkout()
   */
  const subtotal = useMemo(() => {
    return items.reduce((sum, i) => sum + i.dish.price * i.quantity, 0);
  }, [items]);

  const deliveryFee = useMemo(() => {
    if (restaurant) {
      return restaurant.delivery_fee;
    }
    // Fallback if not loaded
    return subtotal >= 299 || subtotal === 0 ? 0 : 35;
  }, [restaurant, subtotal]);

  // Taxes: exactly ROUND((v_subtotal * 0.05)::numeric, 2)
  const taxes = useMemo(() => {
    return Math.round(subtotal * 0.05 * 100) / 100;
  }, [subtotal]);

  // Discount
  const discount = useMemo(() => {
    if (!appliedPromo || !appliedPromo.valid) return 0;
    // Re-verify against subtotal in case items changed
    if (appliedPromo.code === "CRAVE40") {
      if (subtotal >= 299) {
        return Math.min(Math.round(subtotal * 0.4 * 100) / 100, 100);
      }
      return 0;
    }
    return appliedPromo.discount;
  }, [appliedPromo, subtotal]);

  // Grand Total: subtotal + deliveryFee + tax - discount
  const grandTotal = useMemo(() => {
    const raw = subtotal + deliveryFee + taxes - discount;
    return Math.max(0, Math.round(raw * 100) / 100);
  }, [subtotal, deliveryFee, taxes, discount]);

  /**
   * Handle Apply Coupon
   */
  const handleApplyCoupon = (codeToApply?: string) => {
    setPromoError(null);
    const targetCode = codeToApply || promoInput;
    const result = validatePromoCode(targetCode, subtotal);

    if (result.valid) {
      setAppliedPromo(result);
      setPromoInput(result.code);
    } else {
      setAppliedPromo(null);
      setPromoError(result.message);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedPromo(null);
    setPromoInput("");
    setPromoError(null);
  };

  /**
   * Handle Final Order Placement via PostgreSQL RPC create_order_checkout()
   */
  const handlePlaceOrder = async () => {
    if (!user) {
      router.push("/login?redirectTo=/checkout");
      return;
    }

    if (!selectedAddress) {
      setCheckoutError("Please select or add a delivery address to place your order.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    if (items.length === 0) {
      setCheckoutError("Your cart is empty. Add items before checking out.");
      return;
    }

    try {
      setSubmitting(true);
      setCheckoutError(null);

      // Assemble final special instructions string
      const chipText = selectedChips.join(", ");
      const combinedInstructions = [chipText, specialInstructions.trim()]
        .filter(Boolean)
        .join(" | ");

      // Execute Trusted Database RPC
      const { data, error } = (await (supabase.rpc as any)("create_order_checkout", {
        p_delivery_address_id: selectedAddress.id,
        p_special_instructions: combinedInstructions || null,
        p_promo_code: appliedPromo?.valid ? appliedPromo.code : null,
        p_payment_method: "cod",
      })) as {
        data: {
          success?: boolean;
          order_id?: string;
          order_number?: string;
          payment_id?: string;
          total_amount?: number;
        } | null;
        error: { message: string } | null;
      };

      if (error) {
        throw new Error(error.message);
      }

      if (!data || !data.order_id) {
        throw new Error("Order creation failed: No order record returned from database.");
      }

      // Order created successfully: Clear frontend cart state
      await clearCart();

      // Redirect directly to Order Confirmation page
      router.push(`/order-success/${data.order_id}`);
    } catch (err: unknown) {
      console.error("Checkout submission failed:", err);
      const msg =
        err instanceof Error
          ? err.message
          : "We encountered an unexpected issue while placing your order. Please try again.";
      setCheckoutError(msg);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSubmitting(false);
    }
  };

  // 1. Loading State
  if (authLoading || cartLoading) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
        <Navbar />
        <div className="flex-1 max-w-7xl mx-auto px-4 pt-28 pb-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-[#FF6B35]" />
          <p className="text-sm font-bold text-[#202020]">Preparing your checkout...</p>
        </div>
        <Footer />
      </div>
    );
  }

  // 2. Unauthenticated State
  if (!user) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
        <Navbar />
        <div className="flex-1 max-w-md mx-auto px-4 pt-28 pb-16 flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-3xl bg-orange-100 flex items-center justify-center text-[#FF6B35] mb-5 shadow-sm">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-[#202020] mb-2">Sign in to Checkout</h1>
          <p className="text-sm text-gray-500 mb-6 leading-relaxed">
            Please log in or create an account to view saved delivery addresses and place your order.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 w-full">
            <Link
              href="/login?redirectTo=/checkout"
              className="flex-1 btn-primary text-white font-bold py-3.5 rounded-2xl shadow-md text-sm text-center"
            >
              Sign In
            </Link>
            <Link
              href="/signup?redirectTo=/checkout"
              className="flex-1 bg-white hover:bg-gray-50 border border-gray-200 text-gray-800 font-bold py-3.5 rounded-2xl text-sm text-center transition-colors"
            >
              Create Account
            </Link>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  // 3. Empty Cart State
  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
        <Navbar />
        <div className="flex-1 max-w-lg mx-auto px-4 pt-28 pb-16 flex flex-col items-center text-center">
          <div className="w-20 h-20 rounded-3xl bg-orange-100 flex items-center justify-center text-[#FF6B35] mb-5 shadow-sm">
            <ShoppingBag className="w-10 h-10" />
          </div>
          <h1 className="text-2xl font-black text-[#202020] mb-2">Your CraveCart is Empty</h1>
          <p className="text-sm text-gray-500 mb-6 leading-relaxed">
            You don't have any delicious dishes in your cart yet. Explore our partner restaurants and hand-picked dishes to start your order.
          </p>
          <Link
            href="/"
            className="btn-primary text-white font-bold px-6 py-3.5 rounded-2xl shadow-lg inline-flex items-center gap-2 text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Explore Restaurants &amp; Dishes
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-16">
        {/* Navigation Breadcrumb */}
        <div className="mb-6 flex items-center gap-2 text-xs text-gray-500">
          <Link href="/" className="hover:text-[#FF6B35] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
          <span className="font-bold text-[#202020]">Checkout &amp; Order Placement</span>
        </div>

        {/* Global Error Alert */}
        {checkoutError && (
          <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-3 shadow-sm animate-scale-in">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div className="flex-1 text-xs sm:text-sm">
              <p className="font-bold">Unable to place order</p>
              <p className="mt-0.5 leading-relaxed">{checkoutError}</p>
            </div>
          </div>
        )}

        {/* Main 2-Column Responsive Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* ============================================================= */}
          {/* LEFT COLUMN: Addresses, Instructions, Payment Method (7 cols) */}
          {/* ============================================================= */}
          <div className="lg:col-span-7 space-y-6">
            {/* 1. Delivery Address Component */}
            <AddressManager
              selectedAddressId={selectedAddress?.id || null}
              onSelectAddress={(addr) => setSelectedAddress(addr)}
            />

            {/* 2. Delivery Instructions */}
            <div className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#F0E4D8] shadow-premium space-y-4">
              <div className="flex items-center gap-3 pb-3.5 border-b border-[#F5EBE1]">
                <div className="w-10 h-10 rounded-2xl bg-orange-50 flex items-center justify-center text-[#FF6B35] shadow-xs">
                  <Truck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-[#202020] tracking-tight">Delivery Instructions</h2>
                  <p className="text-xs text-gray-500">Guide your delivery valet for frictionless arrival</p>
                </div>
              </div>

              {/* Quick Choice Chips */}
              <div className="flex flex-wrap gap-2 pt-1">
                {QUICK_INSTRUCTIONS.map((chip) => {
                  const active = selectedChips.includes(chip);
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleToggleChip(chip)}
                      className={`text-xs font-bold px-3.5 py-2 rounded-xl border transition-all duration-200 cursor-pointer ${
                        active
                          ? "bg-[#FF6B35] border-[#FF6B35] text-white shadow-xs scale-102"
                          : "border-gray-200 text-gray-700 hover:border-orange-300 hover:bg-orange-50/50"
                      }`}
                    >
                      {active ? "✓ " : "+ "}
                      {chip}
                    </button>
                  );
                })}
              </div>

              {/* Custom Textarea */}
              <div>
                <textarea
                  rows={2}
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Any specific instructions? e.g. Ring the bell twice, leave packet on the porch table."
                  className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-[#FF6B35] text-xs text-[#202020] outline-none transition-colors resize-none placeholder:text-gray-400 focus:ring-2 focus:ring-orange-500/10"
                />
              </div>
            </div>

            {/* 3. Payment Method */}
            <div className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#F0E4D8] shadow-premium space-y-4">
              <div className="flex items-center gap-3 pb-3.5 border-b border-[#F5EBE1]">
                <div className="w-10 h-10 rounded-2xl bg-orange-50 flex items-center justify-center text-[#FF6B35] shadow-xs">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-black text-[#202020] tracking-tight">Payment Method</h2>
                  <p className="text-xs text-gray-500">Safe, guaranteed, and verified payment settlement</p>
                </div>
              </div>

              {/* Option A: Cash on Delivery (ACTIVE) */}
              <div className="p-4 sm:p-5 rounded-2xl border-2 border-[#FF6B35] bg-gradient-to-r from-orange-50/40 via-amber-50/20 to-orange-50/40 relative shadow-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center font-bold shadow-md shadow-emerald-500/20 flex-shrink-0">
                      <Banknote className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-black text-[#202020]">
                          Cash on Delivery (COD)
                        </span>
                        <span className="bg-emerald-600 text-white text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                          Active &amp; Ready
                        </span>
                      </div>
                      <p className="text-xs text-gray-600 mt-1">
                        Pay comfortably with cash or any UPI QR code right at your doorstep.
                      </p>
                    </div>
                  </div>

                  <div className="w-6 h-6 rounded-full bg-[#FF6B35] text-white flex items-center justify-center shadow-xs flex-shrink-0">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>
              </div>

              {/* Option B: Online Payment Gateway (COMING SOON) */}
              <div className="p-4 sm:p-5 rounded-2xl border border-gray-200 bg-gray-50/60 opacity-80">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-gray-200 text-gray-400 flex items-center justify-center flex-shrink-0">
                      <CreditCard className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-gray-600">
                          Online UPI / Cards / NetBanking
                        </span>
                        <span className="bg-amber-100 text-amber-900 text-[10px] font-black px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                          Coming Soon
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">
                        Razorpay card and instant UPI gateway is currently undergoing scheduled compliance.
                      </p>
                    </div>
                  </div>

                  <div className="w-5 h-5 rounded-full border border-gray-300 bg-white flex-shrink-0" />
                </div>
              </div>
            </div>
          </div>

          {/* ============================================================= */}
          {/* RIGHT COLUMN: Restaurant, Order Items, Bill Breakdown (5 cols)*/}
          {/* ============================================================= */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            <div className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#F0E4D8] shadow-premium space-y-5">
              {/* Restaurant Header */}
              <div className="flex items-center gap-3.5 pb-4 border-b border-[#F5EBE1]">
                <img
                  src={
                    restaurant?.image_url ||
                    "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&h=400&fit=crop&auto=format"
                  }
                  alt={restaurant?.name || restaurantName || "Restaurant"}
                  className="w-14 h-14 rounded-2xl object-cover shadow-sm border border-gray-100 flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <h3 className="text-base font-black text-[#202020] truncate">
                    {restaurant?.name || restaurantName || "CraveCart Partner"}
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                    <span className="truncate">{restaurant?.cuisine || "Specialty Kitchen"}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full text-[11px]">
                      <Clock className="w-3 h-3" />
                      {restaurant?.delivery_time_display || "25-35 mins"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                {items.map(({ dish, quantity }) => (
                  <div
                    key={dish.id}
                    className="flex items-center justify-between text-xs py-1.5 border-b border-gray-50 last:border-b-0"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {dish.isVeg ? (
                        <span className="w-3.5 h-3.5 rounded border border-green-600 flex items-center justify-center flex-shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-600" />
                        </span>
                      ) : (
                        <span className="w-3.5 h-3.5 rounded border border-red-600 flex items-center justify-center flex-shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                        </span>
                      )}
                      <div className="truncate">
                        <span className="font-bold text-[#202020]">{dish.name}</span>
                        <span className="text-gray-400 ml-1.5 font-semibold">
                          × {quantity}
                        </span>
                      </div>
                    </div>

                    <span className="font-black text-[#202020] flex-shrink-0 tabular-nums">
                      ₹{dish.price * quantity}
                    </span>
                  </div>
                ))}
              </div>

              {/* Promo Code Input */}
              <div className="pt-2 border-t border-gray-100">
                <label className="block text-xs font-bold text-gray-700 mb-1.5 flex items-center justify-between">
                  <span className="flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5 text-[#FF6B35]" />
                    Have a Coupon Code?
                  </span>
                  {appliedPromo && (
                    <button
                      onClick={handleRemoveCoupon}
                      className="text-[11px] text-red-500 hover:underline font-semibold"
                    >
                      Remove
                    </button>
                  )}
                </label>

                {appliedPromo ? (
                  <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-2xl text-xs text-green-800">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-green-600" />
                      <div>
                        <span className="font-bold">{appliedPromo.code}</span> applied!
                        <p className="text-[10px] text-green-700 mt-0.5">
                          {appliedPromo.message}
                        </p>
                      </div>
                    </div>
                    <span className="font-black text-green-700">
                      -₹{discount.toFixed(2)}
                    </span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                        placeholder="Enter coupon code (e.g. CRAVE40)"
                        className="flex-1 px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-[#FF6B35] text-xs font-bold text-[#202020] uppercase outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleApplyCoupon()}
                        className="btn-primary text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xs"
                      >
                        Apply
                      </button>
                    </div>

                    {/* Quick suggestion hint */}
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-gray-500">Popular:</span>
                      <button
                        type="button"
                        onClick={() => handleApplyCoupon("CRAVE40")}
                        className="text-[11px] font-bold text-[#FF6B35] bg-orange-50 hover:bg-orange-100/70 px-2 py-0.5 rounded-lg transition-colors"
                      >
                        CRAVE40 (40% OFF)
                      </button>
                    </div>

                    {promoError && (
                      <p className="text-[11px] text-red-600 font-medium">
                        {promoError}
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Bill Details */}
              <div className="pt-3 border-t border-gray-100 space-y-2.5 text-xs">
                <div className="flex justify-between text-gray-600">
                  <span>Item Subtotal</span>
                  <span className="font-bold text-[#202020] tabular-nums">
                    ₹{subtotal.toFixed(2)}
                  </span>
                </div>

                <div className="flex justify-between text-gray-600">
                  <span>Delivery Partner Fee</span>
                  {deliveryFee === 0 ? (
                    <span className="font-bold text-green-600">FREE</span>
                  ) : (
                    <span className="font-bold text-[#202020] tabular-nums">
                      ₹{deliveryFee.toFixed(2)}
                    </span>
                  )}
                </div>

                <div className="flex justify-between text-gray-600">
                  <span className="flex items-center gap-1">
                    GST &amp; Restaurant Charges (5%)
                    <Info className="w-3 h-3 text-gray-400" />
                  </span>
                  <span className="font-bold text-[#202020] tabular-nums">
                    ₹{taxes.toFixed(2)}
                  </span>
                </div>

                {discount > 0 && (
                  <div className="flex justify-between text-green-700 font-bold">
                    <span>Coupon Discount ({appliedPromo?.code})</span>
                    <span className="tabular-nums">-₹{discount.toFixed(2)}</span>
                  </div>
                )}

                <div className="h-px bg-gray-100 my-2" />

                <div className="flex justify-between text-sm sm:text-base font-black text-[#202020]">
                  <span>To Pay (COD)</span>
                  <span className="text-[#FF6B35] tabular-nums">
                    ₹{grandTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              {/* Trust Badge */}
              <div className="flex items-center gap-2.5 p-3.5 bg-gradient-to-r from-orange-50/60 to-amber-50/40 rounded-2xl border border-orange-100/70 text-xs text-gray-700">
                <ShieldCheck className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                <span className="leading-snug">
                  <strong>100% Genuine CraveCart Guarantee:</strong> Instant kitchen confirmation &amp; live rider tracking.
                </span>
              </div>

              {/* Place Order CTA Button */}
              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={submitting || !selectedAddress}
                className="w-full py-4.5 btn-primary text-white font-black text-base rounded-2xl flex items-center justify-between px-6 shadow-xl shadow-orange-500/30 hover:shadow-orange-500/40 active:scale-[0.98] transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
              >
                <span>Total: ₹{grandTotal.toFixed(2)}</span>
                <span className="flex items-center gap-2">
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Creating Order...
                    </>
                  ) : (
                    <>
                      Place Order (COD)
                      <ChevronRight className="w-5 h-5" />
                    </>
                  )}
                </span>
              </button>

              {!selectedAddress && (
                <p className="text-[11px] text-red-500 text-center font-semibold">
                  * Please select a delivery address above to place your order.
                </p>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
