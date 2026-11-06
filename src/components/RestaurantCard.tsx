"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Star, Heart } from "lucide-react";
import type { Restaurant } from "@/lib/data";

interface RestaurantCardProps {
  restaurant: Restaurant;
  index: number;
  visible?: boolean;
}

export default function RestaurantCard({
  restaurant,
  index,
  visible = true,
}: RestaurantCardProps) {
  const {
    id,
    name,
    cuisine,
    rating,
    deliveryTime,
    imageUrl,
    offer,
  } = restaurant;

  const [isFavorite, setIsFavorite] = useState(false);

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsFavorite(!isFavorite);
  };

  return (
    <Link
      href={`/restaurants/${id}`}
      className={`group block bg-white rounded-2xl overflow-hidden border border-[#F0E4D8] shadow-xs hover:shadow-md hover:-translate-y-1 transition-all duration-300 ${
        visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
      }`}
      style={{ transitionDelay: `${index * 40}ms` }}
    >
      {/* Cover Image Frame */}
      <div className="relative aspect-[16/10] overflow-hidden bg-gray-100">
        <img
          src={imageUrl}
          alt={name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />

        {/* Favorite Heart Button */}
        <button
          type="button"
          onClick={handleFavoriteClick}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-sm border border-black/5 flex items-center justify-center text-gray-700 hover:text-rose-500 hover:scale-110 transition-all z-10 shadow-xs"
          aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              isFavorite ? "fill-rose-500 text-rose-500" : "text-gray-700"
            }`}
          />
        </button>

        {/* Offer Tag if present */}
        {offer && (
          <div className="absolute bottom-2.5 left-2.5 bg-[#FF6B35] text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-xs uppercase tracking-wide">
            {offer}
          </div>
        )}
      </div>

      {/* Card Content Details */}
      <div className="p-3.5 sm:p-4 space-y-1">
        <h3 className="text-base font-bold text-[#202020] truncate group-hover:text-[#FF6B35] transition-colors font-display">
          {name}
        </h3>

        <p className="text-xs text-[#6B7280] truncate font-medium">
          {cuisine} • {deliveryTime}
        </p>

        <div className="flex items-center gap-1 pt-0.5">
          <Star className="w-3.5 h-3.5 fill-[#FF6B35] text-[#FF6B35]" />
          <span className="text-xs font-bold text-[#202020]">{rating}</span>
        </div>
      </div>
    </Link>
  );
}
