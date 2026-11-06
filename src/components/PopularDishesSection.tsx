"use client";

import React, { useRef, useEffect, useState } from "react";
import { Search, Flame, Sparkles, Star } from "lucide-react";
import { popularDishes as fallbackDishes, type Dish } from "@/lib/data";
import DishCard from "./DishCard";

interface PopularDishesSectionProps {
  selectedCategory: string;
  searchQuery: string;
  dishes?: Dish[];
}

export default function PopularDishesSection({
  selectedCategory,
  searchQuery,
  dishes: dishesProp,
}: PopularDishesSectionProps) {
  const popularDishes =
    dishesProp && dishesProp.length > 0 ? dishesProp : fallbackDishes;
  const [visible, setVisible] = useState(false);
  const [dietFilter, setDietFilter] = useState<
    "All" | "Veg" | "Non-Veg" | "Bestseller"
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

  const filtered = popularDishes.filter((dish) => {
    const matchesCategory =
      !selectedCategory || dish.category === selectedCategory;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      dish.name.toLowerCase().includes(q) ||
      dish.description.toLowerCase().includes(q) ||
      dish.restaurantName.toLowerCase().includes(q) ||
      dish.category.toLowerCase().includes(q);

    const matchesDiet =
      dietFilter === "All" ||
      (dietFilter === "Veg" && dish.isVeg) ||
      (dietFilter === "Non-Veg" && !dish.isVeg) ||
      (dietFilter === "Bestseller" && dish.isBestseller);

    return matchesCategory && matchesSearch && matchesDiet;
  });

  return (
    <section ref={sectionRef} className="py-20 bg-white" id="popular-dishes">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div
          className={`flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10 transition-all duration-600 ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFF1EA] border border-[#FF6B35]/20 text-[#FF6B35] text-xs font-bold uppercase tracking-wider mb-2.5">
              <Flame className="w-3.5 h-3.5" />
              <span>Most Loved by Customers</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#202020] tracking-tight font-display">
              Popular Dishes
            </h2>
            <p className="text-sm text-[#6B7280] font-medium mt-1.5">
              Showing {filtered.length} trending dish
              {filtered.length !== 1 ? "es" : ""} ready for immediate preparation
            </p>
          </div>

          {/* Filter tabs */}
          <div className="flex items-center gap-2 flex-wrap">
            {(["All", "Veg", "Non-Veg", "Bestseller"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setDietFilter(f)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-all duration-150 ${
                  dietFilter === f
                    ? "bg-[#FF6B35] text-white shadow-xs"
                    : "bg-white border border-[#F0E4D8] text-[#202020] hover:border-[#FF6B35] hover:text-[#FF6B35]"
                }`}
              >
                {f === "Veg" ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="veg-indicator flex-shrink-0">
                      <span className="veg-indicator-dot" />
                    </span>
                    <span>Veg Only</span>
                  </span>
                ) : f === "Non-Veg" ? (
                  <span className="inline-flex items-center gap-1.5">
                    <span className="nonveg-indicator flex-shrink-0">
                      <span className="nonveg-indicator-triangle" />
                    </span>
                    <span>Non-Veg</span>
                  </span>
                ) : f === "Bestseller" ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 fill-current flex-shrink-0" />
                    <span>Bestseller</span>
                  </span>
                ) : (
                  <span>All Dishes</span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Dishes Grid */}
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filtered.map((dish, idx) => (
              <DishCard
                key={dish.id}
                dish={dish}
                index={idx}
                visible={visible}
              />
            ))}
          </div>
        ) : (
          <div className="bg-[#FFF9F3] rounded-3xl p-12 border border-[#F0E4D8] text-center max-w-md mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-orange-50 text-[#FF6B35] flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-[#202020] mb-1">
              No dishes found
            </h3>
            <p className="text-xs text-gray-500 mb-5 leading-relaxed">
              We couldn't find any dishes matching your filters. Try selecting
              "All Dishes".
            </p>
            <button
              onClick={() => setDietFilter("All")}
              className="px-5 py-2.5 btn-primary text-white rounded-2xl text-xs font-bold"
            >
              Reset Filter
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
