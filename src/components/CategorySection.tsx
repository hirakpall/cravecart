"use client";

import React, { useRef, useEffect, useState } from "react";
import { categories as fallbackCategories, type Category } from "@/lib/data";
import { Sparkles, X } from "lucide-react";

interface CategorySectionProps {
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
  categories?: Category[];
}

export default function CategorySection({
  selectedCategory,
  onSelectCategory,
  categories: categoriesProp,
}: CategorySectionProps) {
  const categories =
    categoriesProp && categoriesProp.length > 0
      ? categoriesProp
      : fallbackCategories;
  const [visible, setVisible] = useState(false);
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

  return (
    <section ref={sectionRef} className="py-16 bg-white" id="categories">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div
          className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 transition-all duration-600 ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-100 text-[#FF6B35] text-xs font-black uppercase tracking-wider mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Inspiration For Your Order</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-black text-[#202020] tracking-tight">
              What are you craving today?
            </h2>
          </div>

          {selectedCategory && (
            <button
              onClick={() => onSelectCategory("")}
              className="self-start sm:self-auto flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-orange-50 text-[#FF6B35] text-xs font-bold hover:bg-orange-100 transition-colors"
            >
              <span>Clear Filter</span>
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Categories Horizontal Carousel / Grid */}
        <div className="flex sm:grid sm:grid-cols-4 md:grid-cols-8 gap-4 overflow-x-auto pb-4 sm:pb-0 scrollbar-none snap-x snap-mandatory">
          {categories.map((cat, idx) => {
            const isSelected = selectedCategory === cat.id;

            return (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(isSelected ? "" : cat.id)}
                className={`group flex flex-col items-center flex-shrink-0 snap-start transition-all duration-200 cursor-pointer p-2.5 rounded-2xl ${
                  isSelected
                    ? "scale-105"
                    : "hover:scale-105 opacity-90 hover:opacity-100"
                }`}
                style={{
                  transitionDelay: `${idx * 40}ms`,
                }}
              >
                {/* Circular Food Avatar Frame */}
                <div className="relative mb-2.5">
                  <div
                    className={`w-18 h-18 sm:w-20 sm:h-20 rounded-full overflow-hidden p-1 transition-all duration-300 ${
                      isSelected
                        ? "bg-orange-gradient ring-4 ring-[#FF6B35]/20 shadow-glow"
                        : "bg-gray-100 group-hover:bg-orange-100 group-hover:shadow-md"
                    }`}
                  >
                    <img
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="w-full h-full object-cover rounded-full group-hover:scale-110 transition-transform duration-300"
                    />
                  </div>

                  {/* Floating Emoji Badge */}
                  <span className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white shadow-md border border-gray-100 flex items-center justify-center text-sm">
                    {cat.emoji}
                  </span>
                </div>

                {/* Category Label */}
                <span
                  className={`text-xs font-extrabold tracking-tight text-center leading-tight transition-colors ${
                    isSelected ? "text-[#FF6B35]" : "text-[#202020] group-hover:text-[#FF6B35]"
                  }`}
                >
                  {cat.name}
                </span>

                {isSelected && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B35] mt-1" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
