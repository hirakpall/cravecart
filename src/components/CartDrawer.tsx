"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Plus,
  Minus,
  Trash2,
  ShoppingBag,
  Store,
  ArrowRight,
  Leaf,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useCart } from "@/context/CartContext";

export default function CartDrawer() {
  const router = useRouter();
  const {
    items,
    isOpen,
    closeCart,
    restaurantName,
    totalCount,
    totalPrice,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  // Close on Escape key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        closeCart();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closeCart]);

  // Lock body scroll when drawer is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleCheckoutClick = () => {
    closeCart();
    router.push("/checkout");
  };

  const handleBrowseDishes = () => {
    closeCart();
    const section = document.getElementById("categories") || document.getElementById("restaurants");
    section?.scrollIntoView({ behavior: "smooth" });
  };

  if (!isOpen) return null;

  const deliveryFee = totalPrice >= 299 || totalPrice === 0 ? 0 : 40;
  const taxes = Math.round(totalPrice * 0.05);
  const grandTotal = totalPrice + deliveryFee + taxes;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300"
        onClick={closeCart}
        aria-hidden="true"
      />

      {/* Slide-over panel */}
      <aside className="relative w-full max-w-md bg-white h-[100dvh] max-h-[100dvh] shadow-2xl flex flex-col z-10 animate-slide-left overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between bg-[#FFF9F3]">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#FF6B35] text-white flex items-center justify-center shadow-md shadow-orange-500/20">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#202020] leading-tight">
                Your CraveCart
              </h2>
              <p className="text-xs text-gray-500">
                {totalCount} {totalCount === 1 ? "item" : "items"} in cart
              </p>
            </div>
          </div>

          <button
            onClick={closeCart}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-xl hover:bg-white transition-colors"
            aria-label="Close cart"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Restaurant banner if cart has items */}
        {items.length > 0 && restaurantName && (
          <div className="px-5 py-3 bg-gradient-to-r from-orange-50 via-amber-50 to-orange-50 border-b border-orange-100/80 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-[#202020] font-bold truncate">
              <span className="w-7 h-7 rounded-lg bg-white border border-orange-200/70 shadow-xs flex items-center justify-center flex-shrink-0">
                <Store className="w-3.5 h-3.5 text-[#FF6B35]" />
              </span>
              <span className="truncate">From {restaurantName}</span>
            </div>
            <span className="text-[10px] bg-white text-orange-700 font-black px-2.5 py-1 rounded-full border border-orange-200/70 shadow-xs flex-shrink-0 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Kitchen Live
            </span>
          </div>
        )}

        {/* Free Delivery Gamified Progress Bar */}
        {items.length > 0 && (
          <div className="px-5 pt-3">
            {totalPrice < 299 ? (
              <div className="bg-orange-50/70 border border-orange-200/60 rounded-2xl p-3 text-xs shadow-xs">
                <div className="flex justify-between items-center mb-1.5 font-bold text-[#202020]">
                  <span>Add <strong className="text-[#FF6B35]">₹{299 - totalPrice}</strong> more for <span className="text-emerald-700 font-black">FREE Delivery</span></span>
                  <span className="text-[11px] font-bold text-orange-600">{Math.round((totalPrice / 299) * 100)}%</span>
                </div>
                <div className="w-full bg-orange-100/80 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-[#FF6B35] to-amber-500 h-full rounded-full transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.round((totalPrice / 299) * 100))}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="bg-emerald-50 border border-emerald-200/70 rounded-2xl p-2.5 px-3 flex items-center gap-2 text-xs font-bold text-emerald-800 shadow-xs">
                <Sparkles className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Awesome! You unlocked <strong className="text-emerald-700 font-black">FREE Delivery</strong></span>
              </div>
            )}
          </div>
        )}

        {/* Body content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {items.length === 0 ? (
            /* Empty state */
            <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
              <div className="w-20 h-20 bg-orange-50 rounded-full flex items-center justify-center mb-4 text-[#FF6B35]">
                <ShoppingBag className="w-10 h-10" />
              </div>
              <h3 className="text-xl font-black text-[#202020] mb-2">
                Your cart is empty
              </h3>
              <p className="text-sm text-gray-500 max-w-xs mb-6">
                Good food is always just a few clicks away! Explore delicious
                meals from top restaurants.
              </p>
              <button
                onClick={handleBrowseDishes}
                className="px-6 py-3 btn-primary text-white text-sm font-bold rounded-xl shadow-lg shadow-orange-500/25 flex items-center gap-2"
              >
                Browse Popular Dishes
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            /* Cart items list */
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.dish.id}
                  className="flex items-center gap-3 p-3 bg-gray-50/80 hover:bg-gray-50 border border-gray-100 rounded-2xl transition-all"
                >
                  {/* Dish image */}
                  <img
                    src={item.dish.imageUrl}
                    alt={item.dish.name}
                    className="w-16 h-16 rounded-xl object-cover flex-shrink-0 border border-gray-200"
                  />

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      {item.dish.isVeg ? (
                        <span className="w-3.5 h-3.5 rounded border border-green-600 flex items-center justify-center flex-shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-600" />
                        </span>
                      ) : (
                        <span className="w-3.5 h-3.5 rounded border border-red-600 flex items-center justify-center flex-shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                        </span>
                      )}
                      <h4 className="text-sm font-bold text-[#202020] truncate">
                        {item.dish.name}
                      </h4>
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      ₹{item.dish.price} each
                    </div>
                    <div className="text-sm font-black text-[#FF6B35] mt-1">
                      ₹{item.dish.price * item.quantity}
                    </div>
                  </div>

                  {/* Stepper controls */}
                  <div className="flex items-center gap-1.5 bg-white border border-gray-200 rounded-xl p-1 shadow-sm">
                    <button
                      onClick={() =>
                        updateQuantity(item.dish.id, item.quantity - 1)
                      }
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-500 hover:bg-orange-50 hover:text-[#FF6B35] transition-colors"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-6 text-center text-xs font-black text-[#202020] tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() =>
                        updateQuantity(item.dish.id, item.quantity + 1)
                      }
                      className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-500 hover:bg-orange-50 hover:text-[#FF6B35] transition-colors"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Remove button */}
                  <button
                    onClick={() => removeItem(item.dish.id)}
                    className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                    aria-label="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              {/* Clear cart action */}
              <div className="text-right pt-1">
                <button
                  onClick={clearCart}
                  className="text-xs text-gray-400 hover:text-red-500 font-semibold transition-colors"
                >
                  Clear all items
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Bill & Checkout */}
        {items.length > 0 && (
          <div className="p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] border-t border-gray-100 bg-[#FFF9F3] space-y-4">
            {/* Promo hint */}
            <div className="flex items-center gap-2 p-2.5 bg-white border border-orange-200 rounded-xl text-xs text-[#202020] shadow-sm">
              <Sparkles className="w-4 h-4 text-[#FF6B35] flex-shrink-0" />
              <span>
                Use coupon <strong>CRAVE40</strong> for up to 40% discount!
              </span>
            </div>

            {/* Bill breakdown */}
            <div className="bg-white p-3.5 rounded-2xl border border-gray-100 space-y-2 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Item Subtotal</span>
                <span className="font-semibold text-[#202020]">
                  ₹{totalPrice}
                </span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery Fee</span>
                {deliveryFee === 0 ? (
                  <span className="font-bold text-green-600">FREE</span>
                ) : (
                  <span className="font-semibold text-[#202020]">₹{deliveryFee}</span>
                )}
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Taxes &amp; Restaurant Charges (5%)</span>
                <span className="font-semibold text-[#202020]">₹{taxes}</span>
              </div>
              <div className="h-px bg-gray-100 my-1" />
              <div className="flex justify-between text-sm font-black text-[#202020]">
                <span>To Pay</span>
                <span className="text-[#FF6B35]">₹{grandTotal}</span>
              </div>
            </div>

            {/* Checkout CTA */}
            <button
              onClick={handleCheckoutClick}
              className="w-full py-4 btn-primary text-white font-black text-sm rounded-2xl flex items-center justify-between px-6 shadow-xl shadow-orange-500/25 active:scale-[0.99] transition-all"
            >
              <span>Total: ₹{grandTotal}</span>
              <span className="flex items-center gap-1.5">
                Proceed to Checkout
                <ArrowRight className="w-4 h-4" />
              </span>
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
