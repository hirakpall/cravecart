"use client";

import React from "react";
import { AlertTriangle, Trash2, ArrowRight, X } from "lucide-react";

interface RestaurantConflictModalProps {
  isOpen: boolean;
  currentRestaurantName: string;
  newRestaurantName: string;
  onConfirmReplace: () => void;
  onCancel: () => void;
}

export default function RestaurantConflictModal({
  isOpen,
  currentRestaurantName,
  newRestaurantName,
  onConfirmReplace,
  onCancel,
}: RestaurantConflictModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-200"
        onClick={onCancel}
      />

      {/* Modal Dialog */}
      <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-100 max-w-md w-full p-6 sm:p-8 z-10 animate-scale-in text-center">
        {/* Close Button */}
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Warning Icon */}
        <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-amber-500">
          <AlertTriangle className="w-8 h-8" />
        </div>

        {/* Text */}
        <h3 className="text-xl font-black text-[#202020] mb-2">
          Replace items in cart?
        </h3>
        <p className="text-sm text-gray-600 leading-relaxed mb-6">
          Your cart currently has dishes from{" "}
          <strong className="text-[#202020] font-bold">
            {currentRestaurantName}
          </strong>
          . CraveCart delivers from one restaurant per order to guarantee prompt
          delivery.
          <br className="mb-2" />
          Do you want to discard your current cart and start an order from{" "}
          <strong className="text-[#FF6B35] font-bold">
            {newRestaurantName}
          </strong>
          ?
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col gap-3">
          <button
            onClick={onConfirmReplace}
            className="w-full py-3.5 px-4 bg-[#FF6B35] hover:bg-[#e85a27] text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20 transition-all duration-150"
          >
            <Trash2 className="w-4 h-4" />
            Yes, Clear Cart &amp; Add Dish
          </button>
          <button
            onClick={onCancel}
            className="w-full py-3 px-4 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            Keep Existing Cart
          </button>
        </div>
      </div>
    </div>
  );
}
