"use client";

import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import CategorySection from "@/components/CategorySection";
import RestaurantSection from "@/components/RestaurantSection";
import PopularDishesSection from "@/components/PopularDishesSection";
import PromoSection from "@/components/PromoSection";
import WhySection from "@/components/WhySection";
import Footer from "@/components/Footer";
import type { Category, Restaurant, Dish } from "@/lib/data";

interface HomeClientProps {
  initialCategories: Category[];
  initialRestaurants: Restaurant[];
  initialDishes: Dish[];
}

export default function HomeClient({
  initialCategories,
  initialRestaurants,
  initialDishes,
}: HomeClientProps) {
  const [selectedCategory, setSelectedCategory] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  const handleSelectCategory = (catId: string) => {
    setSelectedCategory(catId);
    if (catId) {
      // Scroll to restaurants section smoothly
      const section = document.getElementById("restaurants");
      if (section) {
        section.scrollIntoView({ behavior: "smooth" });
      }
    }
  };

  return (
    <main className="flex flex-col min-h-screen">
      <Navbar />

      <HeroSection />

      <CategorySection
        categories={initialCategories}
        selectedCategory={selectedCategory}
        onSelectCategory={handleSelectCategory}
      />

      <RestaurantSection
        restaurants={initialRestaurants}
        selectedCategory={selectedCategory}
        searchQuery={searchQuery}
      />

      <PopularDishesSection
        dishes={initialDishes}
        selectedCategory={selectedCategory}
        searchQuery={searchQuery}
      />

      <PromoSection />

      <WhySection />

      <Footer />
    </main>
  );
}
