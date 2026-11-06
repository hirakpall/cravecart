"use client";

import React, { useState } from "react";
import { Star, Plus, Minus, Check, Flame, Store } from "lucide-react";
import type { Dish } from "@/lib/data";
import { useCart } from "@/context/CartContext";

interface DishCardProps {
  dish: Dish;
  index: number;
  visible: boolean;
}

export default function DishCard({ dish, index, visible }: DishCardProps) {
  const { addItem, updateQuantity, items } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const cartItem = items.find((i) => i.dish.id === dish.id);
  const inCart = cartItem !== undefined;
  const quantity = cartItem?.quantity || 0;

  const handleAdd = async () => {
    const success = await addItem(dish);
    if (success) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1200);
    }
  };

  const handleIncrement = () => {
    updateQuantity(dish.id, quantity + 1);
  };

  const handleDecrement = () => {
    updateQuantity(dish.id, quantity - 1);
  };

  return (
    <article
      className={`group bg-white rounded-2xl overflow-hidden border border-[#F0E4D8] shadow-xs hover:shadow-md hover:-translate-y-1 flex flex-col justify-between transition-all duration-300 ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      }`}
      style={{ transitionDelay: `${index * 40}ms` }}
    >
      <div>
        {/* Cover Image Frame */}
        <div className="relative h-44 sm:h-48 overflow-hidden bg-gray-100">
          <img
            src={dish.imageUrl}
            alt={dish.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

          {/* Dietary & Spicy Badges */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
            {dish.isVeg ? (
              <span className="p-1 rounded-md bg-white/95 backdrop-blur-sm shadow-sm flex items-center gap-1.5">
                <span className="veg-indicator">
                  <span className="veg-indicator-dot" />
                </span>
                <span className="text-[10px] font-black text-green-700 uppercase tracking-wider pr-1">
                  Veg
                </span>
              </span>
            ) : (
              <span className="p-1 rounded-md bg-white/95 backdrop-blur-sm shadow-sm flex items-center gap-1.5">
                <span className="nonveg-indicator">
                  <span className="nonveg-indicator-triangle" />
                </span>
                <span className="text-[10px] font-black text-rose-700 uppercase tracking-wider pr-1">
                  Non-Veg
                </span>
              </span>
            )}

            {dish.isSpicy && (
              <span className="p-1 px-1.5 rounded-md bg-orange-500 text-white shadow-sm flex items-center gap-0.5 text-[10px] font-black">
                <Flame className="w-2.5 h-2.5" />
                <span>Spicy</span>
              </span>
            )}
          </div>

          {/* Bestseller Badge */}
          {dish.isBestseller && (
            <div className="absolute top-3 right-3 bg-[#FF6B35] text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-md z-10 flex items-center gap-1">
              <Star className="w-3 h-3 fill-white text-white flex-shrink-0" />
              <span>Bestseller</span>
            </div>
          )}

          {/* Floating Price Tag */}
          <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-md rounded-xl px-2.5 py-1 shadow-sm">
            <span className="text-sm font-black text-[#202020]">₹{dish.price}</span>
          </div>
        </div>

        {/* Details */}
        <div className="p-4 sm:p-5">
          <div className="mb-1.5">
            <h3 className="text-sm sm:text-base font-black text-[#202020] line-clamp-1 group-hover:text-[#FF6B35] transition-colors">
              {dish.name}
            </h3>
            <p className="text-[11px] text-gray-400 font-bold mt-0.5 flex items-center gap-1 truncate">
              <Store className="w-3 h-3 text-[#FF6B35]" />
              <span>{dish.restaurantName}</span>
            </p>
          </div>

          {dish.description && (
            <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed mt-2 font-medium">
              {dish.description}
            </p>
          )}
        </div>
      </div>

      {/* Card Footer: Rating & Cart Stepper */}
      <div className="p-4 sm:p-5 pt-0 flex items-center justify-between border-t border-gray-50 mt-1">
        <div className="flex items-center gap-1 text-xs font-black text-[#202020]">
          <Star className="w-3.5 h-3.5 fill-[#FF6B35] text-[#FF6B35]" />
          <span>{dish.rating}</span>
          <span className="text-[10px] text-gray-400 font-semibold">
            ({dish.reviewCount > 999 ? `${(dish.reviewCount / 1000).toFixed(1)}k` : dish.reviewCount})
          </span>
        </div>

        {/* Stepper Control or Add Button */}
        {inCart ? (
          <div className="flex items-center gap-1.5 bg-orange-50 border border-orange-200 rounded-xl p-0.5 shadow-2xs">
            <button
              onClick={handleDecrement}
              className="w-7 h-7 rounded-lg bg-white text-[#FF6B35] flex items-center justify-center font-black hover:bg-orange-100 transition-colors shadow-2xs"
              aria-label="Decrease quantity"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-6 text-center text-xs font-black text-[#FF6B35] tabular-nums">
              {quantity}
            </span>
            <button
              onClick={handleIncrement}
              className="w-7 h-7 rounded-lg bg-[#FF6B35] text-white flex items-center justify-center font-black hover:bg-[#e85a26] transition-colors shadow-2xs"
              aria-label="Increase quantity"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={handleAdd}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black transition-all ${
              justAdded
                ? "bg-emerald-500 text-white"
                : "btn-primary text-white shadow-xs"
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Added</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </>
            )}
          </button>
        )}
      </div>
    </article>
  );
}
