"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  X,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  Store,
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
    router.push("/search");
  };

  if (!isOpen) return null;

  const deliveryFee = totalPrice >= 299 || totalPrice === 0 ? 0 : 40;
  const taxes = Math.round(totalPrice * 0.05);
  const grandTotal = totalPrice + deliveryFee + taxes;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity duration-300"
        onClick={closeCart}
        aria-hidden="true"
      />

      {/* Slide-over panel (Reference Style) */}
      <aside className="relative w-full max-w-md bg-white h-[100dvh] max-h-[100dvh] shadow-2xl flex flex-col z-10 animate-slide-left overflow-hidden">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[#F0E4D8] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-[#202020] font-display">
              Your Cart ({totalCount})
            </h2>
          </div>

          <div className="flex items-center gap-3">
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-semibold text-[#FF6B35] hover:underline"
              >
                Clear Cart
              </button>
            )}
            <button
              onClick={closeCart}
              className="p-1.5 text-gray-400 hover:text-[#202020] rounded-full hover:bg-gray-100 transition-colors"
              aria-label="Close cart"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Restaurant banner if cart has items */}
        {items.length > 0 && restaurantName && (
          <div className="px-5 py-2.5 bg-[#FFF9F3] border-b border-[#F0E4D8] flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-[#202020] font-medium truncate">
              <Store className="w-3.5 h-3.5 text-[#FF6B35] flex-shrink-0" />
              <span className="truncate">From {restaurantName}</span>
            </div>
            <span className="text-[11px] text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              Active Order
            </span>
          </div>
        )}

        {/* Body content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-16 px-4">
              <div className="w-16 h-16 bg-[#FFF1EA] rounded-full flex items-center justify-center mb-4 text-[#FF6B35]">
                <ShoppingBag className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-bold text-[#202020] mb-1 font-display">
                Your cart is empty
              </h3>
              <p className="text-xs text-[#6B7280] max-w-xs mb-6">
                Explore mouth-watering meals from top restaurants in your area.
              </p>
              <button
                onClick={handleBrowseDishes}
                className="px-6 py-2.5 bg-[#FF6B35] hover:bg-[#E85A26] text-white text-xs font-semibold rounded-full shadow-xs flex items-center gap-2 transition-all"
              >
                <span>Browse Restaurants</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.dish.id}
                  className="flex items-center gap-3 p-3 bg-white border border-[#F0E4D8] rounded-2xl shadow-2xs hover:shadow-xs transition-all"
                >
                  {/* Dish Thumbnail */}
                  <img
                    src={item.dish.imageUrl}
                    alt={item.dish.name}
                    className="w-14 h-14 rounded-xl object-cover flex-shrink-0 bg-gray-100"
                  />

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-[#202020] truncate font-display">
                      {item.dish.name}
                    </h4>
                    <div className="text-xs font-bold text-[#FF6B35] mt-0.5">
                      ₹{item.dish.price}
                    </div>
                  </div>

                  {/* Stepper Controls (Reference Style) */}
                  <div className="flex items-center gap-2 border border-gray-200 rounded-lg px-2 py-1 bg-white shadow-2xs">
                    <button
                      onClick={() =>
                        updateQuantity(item.dish.id, item.quantity - 1)
                      }
                      className="text-gray-500 hover:text-[#FF6B35] transition-colors"
                      aria-label="Decrease quantity"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-xs font-bold text-[#202020] min-w-[14px] text-center">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() =>
                        updateQuantity(item.dish.id, item.quantity + 1)
                      }
                      className="text-gray-500 hover:text-[#FF6B35] transition-colors"
                      aria-label="Increase quantity"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Remove Button */}
                  <button
                    onClick={() => removeItem(item.dish.id)}
                    className="p-1.5 text-gray-400 hover:text-rose-500 transition-colors"
                    aria-label="Remove item"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Bill & Checkout Button */}
        {items.length > 0 && (
          <div className="p-4 sm:p-5 border-t border-[#F0E4D8] bg-[#FFF9F3] space-y-4">
            {/* Bill Breakdown */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between text-[#6B7280]">
                <span>Subtotal</span>
                <span className="font-semibold text-[#202020]">₹{totalPrice}</span>
              </div>
              <div className="flex justify-between text-[#6B7280]">
                <span>Delivery Fee</span>
                {deliveryFee === 0 ? (
                  <span className="font-bold text-emerald-600">FREE</span>
                ) : (
                  <span className="font-semibold text-[#202020]">₹{deliveryFee}</span>
                )}
              </div>
              <div className="flex justify-between text-[#6B7280]">
                <span>Taxes &amp; Packaging</span>
                <span className="font-semibold text-[#202020]">₹{taxes}</span>
              </div>
              <div className="h-px bg-[#F0E4D8] my-1" />
              <div className="flex justify-between text-sm font-bold text-[#202020] font-display">
                <span>Total</span>
                <span className="text-[#FF6B35] text-base">₹{grandTotal}</span>
              </div>
            </div>

            {/* Proceed to Checkout Button */}
            <button
              onClick={handleCheckoutClick}
              className="w-full py-3.5 bg-[#FF6B35] hover:bg-[#E85A26] text-white font-bold text-sm rounded-full shadow-md hover:shadow-lg active:scale-[0.99] transition-all flex items-center justify-center gap-2"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
