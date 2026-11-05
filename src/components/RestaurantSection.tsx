"use client";

import React, { useRef, useEffect, useState } from "react";
import { Search, Store, Sparkles, Filter } from "lucide-react";
import { restaurants as fallbackRestaurants, type Restaurant } from "@/lib/data";
import RestaurantCard from "./RestaurantCard";

interface RestaurantSectionProps {
  selectedCategory: string;
  searchQuery: string;
  restaurants?: Restaurant[];
}

export default function RestaurantSection({
  selectedCategory,
  searchQuery,
  restaurants: restaurantsProp,
}: RestaurantSectionProps) {
  const restaurants =
    restaurantsProp && restaurantsProp.length > 0
      ? restaurantsProp
      : fallbackRestaurants;
  const [visible, setVisible] = useState(false);
  const [filterType, setFilterType] = useState<
    "All" | "Top Rated" | "Free Delivery"
  >("All");
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setVisible(true);
      },
      { threshold: 0.1 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  const filtered = restaurants.filter((r) => {
    const matchesCategory =
      !selectedCategory ||
      r.category === selectedCategory ||
      r.tags.some((t) => t.toLowerCase() === selectedCategory);
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      r.name.toLowerCase().includes(q) ||
      r.cuisine.toLowerCase().includes(q) ||
      r.tags.some((t) => t.toLowerCase().includes(q));
    const matchesFilter =
      filterType === "All" ||
      (filterType === "Top Rated" && r.rating >= 4.5) ||
      (filterType === "Free Delivery" && r.deliveryFee === 0);

    return matchesCategory && matchesSearch && matchesFilter;
  });

  return (
    <section ref={sectionRef} id="restaurants" className="py-20 bg-[#FFF9F3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div
          className={`flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 transition-all duration-600 ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-100/80 border border-orange-200/60 text-[#FF6B35] text-xs font-black uppercase tracking-wider mb-2.5">
              <Store className="w-3.5 h-3.5" />
              <span>
                {selectedCategory
                  ? `Category: ${selectedCategory}`
                  : "Handpicked Kitchens"}
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black text-[#202020] tracking-tight">
              Featured Restaurants
            </h2>
            <p className="text-sm text-gray-500 font-medium mt-1.5">
              Showing {filtered.length} verified dining partner
              {filtered.length !== 1 ? "s" : ""} delivering to your doorstep
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            {(["All", "Top Rated", "Free Delivery"] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setFilterType(filter)}
                className={`px-4 py-2 rounded-full text-xs font-black transition-all duration-150 shadow-2xs ${
                  filterType === filter
                    ? "btn-primary text-white shadow-glow"
                    : "bg-white border border-[#F0E4D8] text-gray-700 hover:border-[#FF6B35] hover:text-[#FF6B35]"
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {filtered.map((restaurant, idx) => (
              <RestaurantCard
                key={restaurant.id}
                restaurant={restaurant}
                index={idx}
                visible={visible}
              />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-12 border border-gray-100 text-center max-w-md mx-auto shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-orange-50 text-[#FF6B35] flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-[#202020] mb-1">
              No restaurants match your filters
            </h3>
            <p className="text-xs text-gray-500 mb-5 leading-relaxed">
              Try switching your filter to "All" or exploring our popular dish
              categories below.
            </p>
            <button
              onClick={() => setFilterType("All")}
              className="px-5 py-2.5 btn-primary text-white rounded-2xl text-xs font-bold"
            >
              Reset Filters
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
