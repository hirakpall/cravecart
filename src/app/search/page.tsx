"use client";

import React, { useState, useEffect, Suspense, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Search,
  Star,
  Clock,
  ArrowRight,
  Plus,
  Minus,
  Check,
  ShoppingBag,
  Store,
  X,
  Loader2,
  ChevronRight,
  Filter,
  SlidersHorizontal,
  ChevronDown,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RestaurantCard from "@/components/RestaurantCard";
import DishCard from "@/components/DishCard";
import { searchCraveCart, type SearchDishItem } from "@/lib/search";
import { supabase } from "@/lib/supabase";
import {
  restaurants as fallbackRestaurants,
  popularDishes as fallbackDishes,
  type Restaurant,
} from "@/lib/data";
import { useCart } from "@/context/CartContext";

const CUISINES = [
  "Italian",
  "Indian",
  "Chinese",
  "Fast Food",
  "Japanese",
  "Healthy",
  "Dessert",
  "Biryani",
];

const POPULAR_SEARCH_CHIPS = [
  "Pizza",
  "Burger",
  "Biryani",
  "Pasta",
  "Rolls",
  "Sushi",
  "Dessert",
  "Healthy",
];

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawQ = searchParams.get("q") || "";

  const [inputVal, setInputVal] = useState(rawQ);
  const [activeQuery, setActiveQuery] = useState(rawQ);
  const [loading, setLoading] = useState(true);

  // All datasets
  const [allRestaurants, setAllRestaurants] = useState<Restaurant[]>(fallbackRestaurants);
  const [allDishes, setAllDishes] = useState<SearchDishItem[]>(
    fallbackDishes.map((d) => ({
      ...d,
      restaurantId: d.restaurantId || "r1",
    }))
  );

  // Filter States
  const [selectedCuisines, setSelectedCuisines] = useState<string[]>([]);
  const [minRating, setMinRating] = useState<number | null>(null);
  const [deliveryTimeFilter, setDeliveryTimeFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"popularity" | "rating" | "delivery_time" | "price">("popularity");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "restaurants" | "dishes">("all");

  // Sync state if URL query changes
  useEffect(() => {
    setInputVal(rawQ);
    setActiveQuery(rawQ);
  }, [rawQ]);

  // Initial Fetch or Search Execution
  useEffect(() => {
    let isCancelled = false;

    async function loadData() {
      setLoading(true);
      try {
        if (activeQuery.trim()) {
          const res = await searchCraveCart(activeQuery.trim());
          if (!isCancelled) {
            setAllRestaurants(res.restaurants.length > 0 ? res.restaurants : fallbackRestaurants);
            setAllDishes(res.dishes);
          }
        } else {
          // Fetch all active restaurants from Supabase
          const { data: restData, error: restErr } = await supabase
            .from("restaurants")
            .select("*")
            .eq("is_active", true)
            .order("rating", { ascending: false });

          if (!restErr && restData && restData.length > 0) {
            const mapped: Restaurant[] = restData.map((r: any) => ({
              id: r.id,
              name: r.name,
              cuisine: r.cuisine,
              rating: Number(r.rating) || 4.5,
              reviewCount: Number(r.review_count) || 120,
              deliveryTime: r.delivery_time_display || "25-30 min",
              deliveryFee: Number(r.delivery_fee) || 0,
              priceIndicator: r.price_indicator || "₹₹",
              imageUrl: r.image_url || "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800",
              tags: Array.isArray(r.tags) ? r.tags : [],
              offer: r.offer || undefined,
              isNew: Boolean(r.is_new),
              isTrending: Boolean(r.is_trending),
              category: r.primary_category_id || undefined,
            }));
            if (!isCancelled) setAllRestaurants(mapped);
          } else {
            if (!isCancelled) setAllRestaurants(fallbackRestaurants);
          }
        }
      } catch (err) {
        console.error("Failed to load discovery data:", err);
      } finally {
        if (!isCancelled) setLoading(false);
      }
    }

    loadData();
    return () => {
      isCancelled = true;
    };
  }, [activeQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputVal.trim();
    setActiveQuery(trimmed);
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  };

  const handleChipClick = (term: string) => {
    setInputVal(term);
    setActiveQuery(term);
    router.push(`/search?q=${encodeURIComponent(term)}`);
  };

  const toggleCuisine = (cuisine: string) => {
    if (selectedCuisines.includes(cuisine)) {
      setSelectedCuisines(selectedCuisines.filter((c) => c !== cuisine));
    } else {
      setSelectedCuisines([...selectedCuisines, cuisine]);
    }
  };

  const handleClearFilters = () => {
    setSelectedCuisines([]);
    setMinRating(null);
    setDeliveryTimeFilter(null);
    setSortBy("popularity");
  };

  const hasActiveFilters =
    selectedCuisines.length > 0 || minRating !== null || deliveryTimeFilter !== null;

  // Filtered & Sorted Restaurants
  const filteredRestaurants = useMemo(() => {
    let list = [...allRestaurants];

    // Cuisine Filter
    if (selectedCuisines.length > 0) {
      list = list.filter((r) =>
        selectedCuisines.some(
          (c) =>
            r.cuisine.toLowerCase().includes(c.toLowerCase()) ||
            r.tags.some((t) => t.toLowerCase().includes(c.toLowerCase()))
        )
      );
    }

    // Min Rating Filter
    if (minRating !== null) {
      list = list.filter((r) => r.rating >= minRating);
    }

    // Delivery Time Filter
    if (deliveryTimeFilter === "under_30") {
      list = list.filter((r) => {
        const match = r.deliveryTime.match(/(\d+)/);
        const minVal = match ? parseInt(match[0], 10) : 30;
        return minVal <= 30;
      });
    } else if (deliveryTimeFilter === "30_45") {
      list = list.filter((r) => {
        const match = r.deliveryTime.match(/(\d+)/);
        const minVal = match ? parseInt(match[0], 10) : 35;
        return minVal >= 30 && minVal <= 45;
      });
    } else if (deliveryTimeFilter === "over_45") {
      list = list.filter((r) => {
        const match = r.deliveryTime.match(/(\d+)/);
        const minVal = match ? parseInt(match[0], 10) : 40;
        return minVal > 45;
      });
    }

    // Sort By
    if (sortBy === "rating") {
      list.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === "delivery_time") {
      list.sort((a, b) => {
        const timeA = parseInt(a.deliveryTime.match(/(\d+)/)?.[0] || "30", 10);
        const timeB = parseInt(b.deliveryTime.match(/(\d+)/)?.[0] || "30", 10);
        return timeA - timeB;
      });
    } else if (sortBy === "price") {
      list.sort((a, b) => a.deliveryFee - b.deliveryFee);
    } else {
      // Popularity (review count + rating)
      list.sort((a, b) => b.reviewCount * b.rating - a.reviewCount * a.rating);
    }

    return list;
  }, [allRestaurants, selectedCuisines, minRating, deliveryTimeFilter, sortBy]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FFF9F3]">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 w-full">
        {/* Breadcrumbs */}
        <div className="flex items-center gap-2 text-xs text-[#6B7280] mb-6">
          <Link href="/" className="hover:text-[#FF6B35] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
          <span className="font-semibold text-[#202020]">Restaurants</span>
          {activeQuery && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
              <span className="text-[#FF6B35] font-semibold truncate max-w-[200px]">
                "{activeQuery}"
              </span>
            </>
          )}
        </div>

        {/* Search Input Bar */}
        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-[#F0E4D8] shadow-xs mb-8">
          <form onSubmit={handleSubmit} className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder="Search restaurants, cuisines, or dishes..."
                className="w-full pl-11 pr-10 py-2.5 rounded-full bg-[#FFF9F3] border border-[#F0E4D8] text-sm font-medium text-[#202020] placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-[#FF6B35] focus:ring-2 focus:ring-[#FF6B35]/20 transition-all"
              />
              {inputVal && (
                <button
                  type="button"
                  onClick={() => {
                    setInputVal("");
                    setActiveQuery("");
                    router.push("/search");
                  }}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-[#202020]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 bg-[#FF6B35] hover:bg-[#E85A26] text-white text-xs sm:text-sm font-semibold rounded-full shadow-xs hover:shadow transition-all flex items-center gap-2"
            >
              <span>Search</span>
            </button>
          </form>

          {/* Quick chips */}
          <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-semibold text-gray-400 mr-1">Popular:</span>
            {POPULAR_SEARCH_CHIPS.map((chip) => (
              <button
                key={chip}
                onClick={() => handleChipClick(chip)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
                  activeQuery.toLowerCase() === chip.toLowerCase()
                    ? "bg-[#FF6B35] text-white"
                    : "bg-[#FFF1EA] text-[#FF6B35] hover:bg-[#FFE5D8]"
                }`}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        {/* 2-Column Discovery Grid: Left Filters Sidebar + Right Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* ========================================================= */}
          {/* LEFT: Sidebar Filters (3 cols on desktop)                 */}
          {/* ========================================================= */}
          <aside className="hidden lg:block lg:col-span-3 bg-white rounded-2xl p-5 border border-[#F0E4D8] shadow-xs sticky top-28 space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <h3 className="text-base font-bold text-[#202020] font-display">Filters</h3>
              {hasActiveFilters && (
                <button
                  onClick={handleClearFilters}
                  className="text-xs font-semibold text-[#FF6B35] hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>

            {/* Cuisine Filter */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-[#202020] uppercase tracking-wider">
                Cuisine
              </div>
              <div className="space-y-2">
                {CUISINES.map((cuisine) => {
                  const isChecked = selectedCuisines.includes(cuisine);
                  return (
                    <label
                      key={cuisine}
                      className="flex items-center gap-2.5 text-xs font-medium text-[#4B5563] hover:text-[#202020] cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleCuisine(cuisine)}
                        className="w-4 h-4 rounded text-[#FF6B35] focus:ring-[#FF6B35] border-gray-300 rounded-sm"
                      />
                      <span>{cuisine}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Rating Filter */}
            <div className="space-y-3 pt-3 border-t border-gray-100">
              <div className="text-xs font-bold text-[#202020] uppercase tracking-wider">
                Rating
              </div>
              <div className="space-y-2">
                {[
                  { value: 4.5, label: "4.5 & above" },
                  { value: 4.0, label: "4.0 & above" },
                  { value: 3.5, label: "3.5 & above" },
                ].map((r) => (
                  <label
                    key={r.value}
                    className="flex items-center gap-2.5 text-xs font-medium text-[#4B5563] hover:text-[#202020] cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="rating_filter"
                      checked={minRating === r.value}
                      onChange={() => setMinRating(minRating === r.value ? null : r.value)}
                      className="w-4 h-4 text-[#FF6B35] focus:ring-[#FF6B35]"
                    />
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{r.label}</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            {/* Delivery Time Filter */}
            <div className="space-y-3 pt-3 border-t border-gray-100">
              <div className="text-xs font-bold text-[#202020] uppercase tracking-wider">
                Delivery Time
              </div>
              <div className="space-y-2">
                {[
                  { id: "under_30", label: "Under 30 min" },
                  { id: "30_45", label: "30-45 min" },
                  { id: "over_45", label: "Over 45 min" },
                ].map((dt) => (
                  <label
                    key={dt.id}
                    className="flex items-center gap-2.5 text-xs font-medium text-[#4B5563] hover:text-[#202020] cursor-pointer"
                  >
                    <input
                      type="radio"
                      name="delivery_filter"
                      checked={deliveryTimeFilter === dt.id}
                      onChange={() =>
                        setDeliveryTimeFilter(deliveryTimeFilter === dt.id ? null : dt.id)
                      }
                      className="w-4 h-4 text-[#FF6B35] focus:ring-[#FF6B35]"
                    />
                    <span>{dt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Clear Filters Button */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleClearFilters}
                className="w-full py-2.5 rounded-full border border-[#F0E4D8] hover:border-[#FF6B35] text-xs font-semibold text-[#202020] hover:text-[#FF6B35] hover:bg-[#FFF1EA] transition-all"
              >
                Clear Filters
              </button>
            </div>
          </aside>

          {/* ========================================================= */}
          {/* RIGHT: Top Restaurants Header + Grid (9 cols on desktop)  */}
          {/* ========================================================= */}
          <section className="col-span-1 lg:col-span-9 space-y-6">
            {/* Header: Title + Sort dropdown + Mobile Filter Trigger */}
            <div className="flex items-center justify-between gap-4 flex-wrap pb-2 border-b border-[#F0E4D8]">
              <div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202020] font-display">
                  Top Restaurants{" "}
                  <span className="text-[#6B7280] font-normal text-xl">
                    ({filteredRestaurants.length})
                  </span>
                </h1>
                {activeQuery && (
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    Showing results matching "{activeQuery}"
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3">
                {/* Mobile Filter Button */}
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  className="lg:hidden flex items-center gap-1.5 px-3 py-2 rounded-full bg-white border border-[#F0E4D8] text-xs font-semibold text-[#202020]"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF6B35]" />
                  <span>Filters</span>
                  {hasActiveFilters && (
                    <span className="w-2 h-2 rounded-full bg-[#FF6B35]" />
                  )}
                </button>

                {/* Sort By Dropdown */}
                <div className="flex items-center gap-2">
                  <span className="hidden sm:inline text-xs text-[#6B7280] font-medium">
                    Sort by:
                  </span>
                  <div className="relative">
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="appearance-none bg-white border border-[#F0E4D8] text-xs font-semibold text-[#202020] rounded-full pl-3.5 pr-8 py-2 focus:outline-none focus:border-[#FF6B35] shadow-xs cursor-pointer"
                    >
                      <option value="popularity">Popularity</option>
                      <option value="rating">Rating</option>
                      <option value="delivery_time">Delivery Time</option>
                      <option value="price">Delivery Fee</option>
                    </select>
                    <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>
            </div>

            {/* Results Grid / Skeletons / Empty State */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className="bg-white rounded-2xl overflow-hidden border border-[#F0E4D8] p-3 space-y-3 animate-pulse"
                  >
                    <div className="aspect-[16/10] bg-gray-200 rounded-xl" />
                    <div className="h-4 bg-gray-200 rounded w-2/3" />
                    <div className="h-3 bg-gray-100 rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : filteredRestaurants.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {filteredRestaurants.map((restaurant, idx) => (
                  <RestaurantCard
                    key={restaurant.id}
                    restaurant={restaurant}
                    index={idx}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-[#F0E4D8] p-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#FFF1EA] text-[#FF6B35] flex items-center justify-center mx-auto">
                  <Store className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-[#202020] font-display">
                  No restaurants match your filters
                </h3>
                <p className="text-xs text-[#6B7280] max-w-sm mx-auto">
                  Try clearing some filters or searching for another dish or cuisine.
                </p>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="px-5 py-2.5 rounded-full bg-[#FF6B35] text-white text-xs font-semibold shadow-xs hover:bg-[#E85A26] transition-colors"
                >
                  Reset All Filters
                </button>
              </div>
            )}

            {/* Matching Dishes section if searching */}
            {activeQuery && allDishes.length > 0 && (
              <div className="pt-8 border-t border-[#F0E4D8] space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-bold text-[#202020] font-display">
                    Matching Dishes ({allDishes.length})
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                  {allDishes.slice(0, 6).map((dish, idx) => (
                    <DishCard key={dish.id} dish={dish} index={idx} visible={true} />
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      {/* Mobile Filter Drawer Modal */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileFilterOpen(false)}
          />
          <aside className="relative w-full max-w-xs bg-white h-full p-6 overflow-y-auto space-y-6 shadow-2xl z-10 animate-slide-left">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <h3 className="text-base font-bold text-[#202020] font-display">Filters</h3>
              <button
                onClick={() => setMobileFilterOpen(false)}
                className="p-1 rounded-full hover:bg-gray-100"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Mobile Cuisines */}
            <div className="space-y-3">
              <div className="text-xs font-bold text-[#202020] uppercase tracking-wider">
                Cuisine
              </div>
              <div className="space-y-2">
                {CUISINES.map((cuisine) => (
                  <label
                    key={cuisine}
                    className="flex items-center gap-2.5 text-xs font-medium text-[#4B5563]"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCuisines.includes(cuisine)}
                      onChange={() => toggleCuisine(cuisine)}
                      className="w-4 h-4 rounded text-[#FF6B35] focus:ring-[#FF6B35]"
                    />
                    <span>{cuisine}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Mobile Rating */}
            <div className="space-y-3 pt-3 border-t border-gray-100">
              <div className="text-xs font-bold text-[#202020] uppercase tracking-wider">
                Rating
              </div>
              <div className="space-y-2">
                {[4.5, 4.0, 3.5].map((val) => (
                  <label
                    key={val}
                    className="flex items-center gap-2.5 text-xs font-medium text-[#4B5563]"
                  >
                    <input
                      type="radio"
                      name="m_rating"
                      checked={minRating === val}
                      onChange={() => setMinRating(minRating === val ? null : val)}
                      className="w-4 h-4 text-[#FF6B35] focus:ring-[#FF6B35]"
                    />
                    <span className="flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{val} &amp; above</span>
                    </span>
                  </label>
                ))}
              </div>
            </div>

            <div className="pt-4 space-y-2">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="w-full py-3 rounded-full bg-[#FF6B35] text-white text-xs font-bold shadow-xs"
              >
                Apply Filters
              </button>
              <button
                type="button"
                onClick={handleClearFilters}
                className="w-full py-2.5 rounded-full border border-gray-200 text-xs font-medium text-gray-600"
              >
                Clear All
              </button>
            </div>
          </aside>
        </div>
      )}

      <Footer />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FFF9F3] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-[#FF6B35] animate-spin" />
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
