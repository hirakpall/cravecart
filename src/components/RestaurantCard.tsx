"use client";

import React from "react";
import Link from "next/link";
import { Star, Clock, Zap, TrendingUp, Sparkles, ArrowRight, Tag } from "lucide-react";
import type { Restaurant } from "@/lib/data";

interface RestaurantCardProps {
  restaurant: Restaurant;
  index: number;
  visible: boolean;
}

export default function RestaurantCard({
  restaurant,
  index,
  visible,
}: RestaurantCardProps) {
  const {
    id,
    name,
    cuisine,
    rating,
    reviewCount,
    deliveryTime,
    deliveryFee,
    priceIndicator,
    imageUrl,
    offer,
    isNew,
    isTrending,
  } = restaurant;

  return (
    <Link
      href={`/restaurants/${id}`}
      className={`group block bg-white rounded-[26px] overflow-hidden border border-[#F0E4D8]/90 shadow-premium shadow-premium-hover cursor-pointer transition-all duration-300 ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
      }`}
      style={{ transitionDelay: `${index * 60}ms` }}
    >
      {/* Cover Image Frame */}
      <div className="relative h-48 sm:h-52 overflow-hidden bg-gray-100">
        <img
          src={imageUrl}
          alt={name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 z-10">
          {isNew && (
            <span className="inline-flex items-center gap-1 bg-emerald-500 text-white text-[11px] font-black px-2.5 py-1 rounded-full shadow-md">
              <Zap className="w-3 h-3" /> New
            </span>
          )}
          {isTrending && (
            <span className="inline-flex items-center gap-1 bg-[#FF6B35] text-white text-[11px] font-black px-2.5 py-1 rounded-full shadow-md">
              <TrendingUp className="w-3 h-3" /> Trending
            </span>
          )}
        </div>

        {/* Floating Rating Pill */}
        <div className="absolute top-3 right-3 flex items-center gap-1 glass-pill rounded-full px-2.5 py-1 shadow-md z-10">
          <Star className="w-3.5 h-3.5 fill-[#FF6B35] text-[#FF6B35]" />
          <span className="text-xs font-black text-[#202020]">{rating}</span>
          <span className="text-[10px] text-gray-500 font-semibold">
            ({reviewCount > 999 ? `${(reviewCount / 1000).toFixed(1)}k` : reviewCount})
          </span>
        </div>

        {/* Offer Banner Strip */}
        {offer && (
          <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-r from-[#FF6B35]/95 to-[#FF8C42]/95 backdrop-blur-sm px-3.5 py-1.5 flex items-center justify-between text-white text-xs font-black tracking-wide">
            <span className="flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-white flex-shrink-0" />
              <span className="uppercase">{offer}</span>
            </span>
            <span className="text-[10px] opacity-80 uppercase tracking-widest">
              Limited
            </span>
          </div>
        )}
      </div>

      {/* Card Content Details */}
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <h3 className="text-base font-black text-[#202020] line-clamp-1 group-hover:text-[#FF6B35] transition-colors">
            {name}
          </h3>
          <span className="text-xs font-bold text-gray-400 flex-shrink-0">
            {priceIndicator}
          </span>
        </div>

        <p className="text-xs text-gray-500 line-clamp-1 font-medium mb-3.5">
          {cuisine}
        </p>

        {/* Meta Bar: Time, Delivery Fee, Explore Link */}
        <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
          <div className="flex items-center gap-1.5 font-bold">
            <Clock className="w-3.5 h-3.5 text-[#FF6B35]" />
            <span>{deliveryTime}</span>
          </div>

          <div className="flex items-center gap-1 font-extrabold">
            {deliveryFee === 0 ? (
              <span className="text-emerald-600 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Free Delivery
              </span>
            ) : (
              <span>₹{deliveryFee} delivery</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  );
}
