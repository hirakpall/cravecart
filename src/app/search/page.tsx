"use client";

import React, { useState, useEffect, Suspense, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  Star,
  Clock,
  ArrowRight,
  Plus,
  Minus,
  Check,
  Leaf,
  Flame,
  ShoppingBag,
  Store,
  Sparkles,
  X,
  Loader2,
  ChevronRight,
  TrendingUp,
  Tag,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { searchCraveCart, type SearchDishItem } from "@/lib/search";
import type { Restaurant } from "@/lib/data";
import { useCart } from "@/context/CartContext";

const POPULAR_SEARCH_CHIPS = [
  "Biryani",
  "Pizza",
  "Burgers",
  "Rolls",
  "Dessert",
  "North Indian",
  "Chinese",
  "Healthy",
];

function SearchContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawQ = searchParams.get("q") || "";

  const [inputVal, setInputVal] = useState(rawQ);
  const [activeQuery, setActiveQuery] = useState(rawQ);
  const [loading, setLoading] = useState(false);

  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [dishes, setDishes] = useState<SearchDishItem[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string; emoji: string }[]>([]);

  // Filters & Tabs
  const [activeTab, setActiveTab] = useState<"all" | "dishes" | "restaurants">("all");
  const [vegOnly, setVegOnly] = useState(false);
  const [ratingFilter, setRatingFilter] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<"relevance" | "rating" | "price_asc" | "price_desc">("relevance");

  const { addItem, updateQuantity, items: cartItems } = useCart();
  const [addedItemMap, setAddedItemMap] = useState<Record<string, boolean>>({});

  // Sync state if URL query changes
  useEffect(() => {
    setInputVal(rawQ);
    setActiveQuery(rawQ);
  }, [rawQ]);

  // Execute search whenever activeQuery updates
  useEffect(() => {
    let isCancelled = false;

    async function execute() {
      if (!activeQuery.trim()) {
        setRestaurants([]);
        setDishes([]);
        setCategories([]);
        setLoading(false);
        return;
      }

      setLoading(true);
      try {
        const res = await searchCraveCart(activeQuery);
        if (!isCancelled) {
          setRestaurants(res.restaurants);
          setDishes(res.dishes);
          setCategories(res.categories);
        }
      } catch (err) {
        console.error("Search execution failed:", err);
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    }

    execute();
    return () => {
      isCancelled = true;
    };
  }, [activeQuery]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputVal.trim();
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
      setActiveQuery(trimmed);
    }
  };

  const handleChipClick = (term: string) => {
    setInputVal(term);
    setActiveQuery(term);
    router.push(`/search?q=${encodeURIComponent(term)}`);
  };

  const handleAddToCart = async (dish: SearchDishItem) => {
    const success = await addItem(dish);
    if (success) {
      setAddedItemMap((prev) => ({ ...prev, [dish.id]: true }));
      setTimeout(() => {
        setAddedItemMap((prev) => ({ ...prev, [dish.id]: false }));
      }, 1500);
    }
  };

  // Filtered & Sorted Dishes
  const filteredDishes = useMemo(() => {
    let list = [...dishes];

    if (vegOnly) {
      list = list.filter((d) => d.isVeg);
    }
    if (ratingFilter) {
      list = list.filter((d) => d.rating >= ratingFilter);
    }

    if (sortBy === "rating") {
      list.sort((a, b) => b.rating - a.rating);
    } else if (sortBy === "price_asc") {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price_desc") {
      list.sort((a, b) => b.price - a.price);
    }

    return list;
  }, [dishes, vegOnly, ratingFilter, sortBy]);

  // Filtered & Sorted Restaurants
  const filteredRestaurants = useMemo(() => {
    let list = [...restaurants];

    if (ratingFilter) {
      list = list.filter((r) => r.rating >= ratingFilter);
    }

    if (sortBy === "rating") {
      list.sort((a, b) => b.rating - a.rating);
    }

    return list;
  }, [restaurants, ratingFilter, sortBy]);

  const totalResultsCount = filteredRestaurants.length + filteredDishes.length;

  return (
    <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-16">
        {/* Navigation Breadcrumb */}
        <div className="mb-4 flex items-center gap-2 text-xs text-gray-500">
          <Link href="/" className="hover:text-[#FF6B35] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
          <span className="font-bold text-[#202020]">Search</span>
          {activeQuery && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
              <span className="text-gray-500 truncate max-w-[200px]">"{activeQuery}"</span>
            </>
          )}
        </div>

        {/* Search Header Bar */}
        <div className="bg-white rounded-3xl p-4 sm:p-6 border border-gray-100 shadow-sm mb-8">
          <form onSubmit={handleSubmit} className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder="Search for restaurants, dishes, biryani, burgers..."
                className="w-full pl-12 pr-10 py-3.5 rounded-2xl bg-gray-50 border border-gray-200 text-sm font-semibold text-[#202020] placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-[#FF6B35] focus:ring-2 focus:ring-[#FF6B35]/15 transition-all"
                autoFocus
              />
              {inputVal && (
                <button
                  type="button"
                  onClick={() => {
                    setInputVal("");
                    setActiveQuery("");
                    router.push("/search");
                  }}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100"
                  aria-label="Clear search input"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <button
              type="submit"
              className="px-6 py-3.5 btn-primary text-white text-sm font-bold rounded-2xl flex items-center gap-2 shadow-md shadow-orange-500/20 active:scale-[0.98] transition-all flex-shrink-0"
            >
              {loading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Search className="w-4 h-4" />
              )}
              <span className="hidden sm:inline">Search</span>
            </button>
          </form>

          {/* Popular Search Suggestions */}
          <div className="mt-4 flex items-center gap-2 flex-wrap">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#FF6B35]" />
              Popular:
            </span>
            {POPULAR_SEARCH_CHIPS.map((chip) => (
              <button
                key={chip}
                onClick={() => handleChipClick(chip)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                  activeQuery.toLowerCase() === chip.toLowerCase()
                    ? "bg-[#FF6B35] text-white shadow-sm"
                    : "bg-gray-100/80 text-gray-700 hover:bg-orange-50 hover:text-[#FF6B35]"
                }`}
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        {/* Results Controls: Tabs, Filters, Sort */}
        {activeQuery && (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6 pb-4 border-b border-gray-200/60">
            {/* View Tabs */}
            <div className="flex items-center gap-1 bg-white p-1 rounded-2xl border border-gray-200/80 shadow-2xs self-start">
              <button
                onClick={() => setActiveTab("all")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeTab === "all"
                    ? "bg-[#FF6B35] text-white shadow-xs"
                    : "text-gray-600 hover:text-[#202020]"
                }`}
              >
                All Results ({totalResultsCount})
              </button>
              <button
                onClick={() => setActiveTab("dishes")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeTab === "dishes"
                    ? "bg-[#FF6B35] text-white shadow-xs"
                    : "text-gray-600 hover:text-[#202020]"
                }`}
              >
                Dishes ({filteredDishes.length})
              </button>
              <button
                onClick={() => setActiveTab("restaurants")}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                  activeTab === "restaurants"
                    ? "bg-[#FF6B35] text-white shadow-xs"
                    : "text-gray-600 hover:text-[#202020]"
                }`}
              >
                Restaurants ({filteredRestaurants.length})
              </button>
            </div>

            {/* Filter and Sort Pills */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Veg Toggle */}
              <button
                onClick={() => setVegOnly(!vegOnly)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  vegOnly
                    ? "bg-green-50 border-green-300 text-green-700"
                    : "bg-white border-gray-200 text-gray-700 hover:border-gray-300"
                }`}
              >
                <span className="w-3 h-3 rounded-xs border border-green-600 flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-green-600" />
                </span>
                <span>Veg Only</span>
              </button>

              {/* Rating 4.0+ */}
              <button
                onClick={() => setRatingFilter(ratingFilter === 4.0 ? null : 4.0)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  ratingFilter === 4.0
                    ? "bg-orange-50 border-orange-300 text-[#FF6B35]"
                    : "bg-white border-gray-200 text-gray-700 hover:border-gray-300"
                }`}
              >
                <Star className="w-3.5 h-3.5 fill-[#FF6B35] text-[#FF6B35]" />
                <span>4.0+ Rating</span>
              </button>

              {/* Sort Dropdown */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-bold text-gray-700 focus:outline-none focus:border-[#FF6B35]"
              >
                <option value="relevance">Sort: Relevance</option>
                <option value="rating">Sort: Highest Rated</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
              </select>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <Loader2 className="w-10 h-10 animate-spin text-[#FF6B35]" />
            <p className="text-sm font-bold text-gray-600">
              Searching menus and top restaurants for "{activeQuery}"...
            </p>
          </div>
        )}

        {/* Results Area */}
        {!loading && activeQuery && (
          <div className="space-y-12">
            {/* If no matches found */}
            {totalResultsCount === 0 && (
              <div className="bg-white rounded-3xl p-12 border border-gray-100 text-center max-w-lg mx-auto shadow-sm">
                <div className="w-20 h-20 rounded-full bg-orange-50 text-[#FF6B35] flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-black text-[#202020] mb-2">
                  No matching results for "{activeQuery}"
                </h2>
                <p className="text-xs sm:text-sm text-gray-500 mb-6 leading-relaxed">
                  We couldn't find any dishes or restaurants matching your query.
                  Check your spelling or try exploring these popular favorites:
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {POPULAR_SEARCH_CHIPS.slice(0, 5).map((chip) => (
                    <button
                      key={chip}
                      onClick={() => handleChipClick(chip)}
                      className="px-4 py-2 rounded-xl bg-orange-50 text-[#FF6B35] text-xs font-bold hover:bg-[#FF6B35] hover:text-white transition-all shadow-2xs"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* 1. RESTAURANTS SECTION */}
            {(activeTab === "all" || activeTab === "restaurants") &&
              filteredRestaurants.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-black text-[#202020] flex items-center gap-2">
                      <Store className="w-5 h-5 text-[#FF6B35]" />
                      <span>Restaurants ({filteredRestaurants.length})</span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredRestaurants.map((rest) => (
                      <Link
                        key={rest.id}
                        href={`/restaurants/${rest.id}`}
                        className="bg-white rounded-[26px] overflow-hidden border border-[#F0E4D8] shadow-premium shadow-premium-hover card-hover group block"
                      >
                        <div className="relative h-48 overflow-hidden bg-gray-100">
                          <img
                            src={rest.imageUrl}
                            alt={rest.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
                          <div className="absolute top-3 right-3 glass-pill rounded-full px-2.5 py-1 flex items-center gap-1 shadow-sm">
                            <Star className="w-3.5 h-3.5 fill-[#FF6B35] text-[#FF6B35]" />
                            <span className="text-xs font-black text-[#202020]">{rest.rating}</span>
                          </div>
                          {rest.offer && (
                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-r from-[#FF6B35] to-[#FF8C42] px-3.5 py-1 text-white text-xs font-black flex items-center gap-1.5">
                              <Tag className="w-3 h-3 text-white" />
                              <span>{rest.offer}</span>
                            </div>
                          )}
                        </div>

                        <div className="p-4 sm:p-5">
                          <h4 className="font-black text-[#202020] text-base group-hover:text-[#FF6B35] transition-colors">
                            {rest.name}
                          </h4>
                          <p className="text-xs text-gray-500 mt-1 line-clamp-1">{rest.cuisine}</p>

                          <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-600">
                            <div className="flex items-center gap-1 font-bold">
                              <Clock className="w-3.5 h-3.5 text-[#FF6B35]" />
                              <span>{rest.deliveryTime}</span>
                            </div>
                            <span className="font-black text-gray-700">
                              {rest.deliveryFee === 0 ? (
                                <span className="text-emerald-600 font-bold">Free delivery</span>
                              ) : (
                                `₹${rest.deliveryFee} delivery`
                              )}
                            </span>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}

            {/* 2. DISHES SECTION */}
            {(activeTab === "all" || activeTab === "dishes") &&
              filteredDishes.length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-black text-[#202020] flex items-center gap-2">
                      <ShoppingBag className="w-5 h-5 text-[#FF6B35]" />
                      <span>Dishes &amp; Delicacies ({filteredDishes.length})</span>
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {filteredDishes.map((dish) => {
                      const isAdded = addedItemMap[dish.id];
                      const cartItem = cartItems.find((ci) => ci.dish.id === dish.id);
                      const inCart = cartItem !== undefined;
                      const quantity = cartItem?.quantity || 0;

                      return (
                        <article
                          key={dish.id}
                          className="bg-white rounded-[26px] overflow-hidden border border-[#F0E4D8] shadow-premium shadow-premium-hover flex flex-col justify-between group transition-all duration-300"
                        >
                          {/* Image & Badges */}
                          <Link
                            href={dish.restaurantId ? `/restaurants/${dish.restaurantId}` : "#"}
                            className="relative h-44 overflow-hidden flex-shrink-0 bg-gray-100 block group/img"
                          >
                            <img
                              src={dish.imageUrl}
                              alt={dish.name}
                              className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-500"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

                            <div className="absolute top-3 left-3 flex items-center gap-1.5 z-10">
                              {dish.isVeg ? (
                                <span className="p-1 rounded-md bg-white/95 backdrop-blur-sm shadow-sm flex items-center gap-1.5">
                                  <span className="veg-indicator">
                                    <span className="veg-indicator-dot" />
                                  </span>
                                  <span className="text-[10px] font-black text-green-700 uppercase">
                                    Veg
                                  </span>
                                </span>
                              ) : (
                                <span className="p-1 rounded-md bg-white/95 backdrop-blur-sm shadow-sm flex items-center gap-1.5">
                                  <span className="nonveg-indicator">
                                    <span className="nonveg-indicator-triangle" />
                                  </span>
                                  <span className="text-[10px] font-black text-rose-700 uppercase">
                                    Non-Veg
                                  </span>
                                </span>
                              )}

                              {dish.isSpicy && (
                                <span className="p-1 px-1.5 rounded-md bg-orange-500 text-white shadow-sm flex items-center gap-0.5 text-[10px] font-black">
                                  <Flame className="w-2.5 h-2.5" />
                                </span>
                              )}
                            </div>

                            {dish.isBestseller && (
                              <div className="absolute top-3 right-3 bg-[#FF6B35] text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-md z-10 flex items-center gap-1">
                                <Star className="w-2.5 h-2.5 fill-white text-white" />
                                <span>Bestseller</span>
                              </div>
                            )}

                            <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-md rounded-xl px-2.5 py-1 text-xs font-black text-[#202020] shadow-sm">
                              ₹{dish.price}
                            </div>
                          </Link>

                          {/* Content */}
                          <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                            <div>
                              <Link
                                href={dish.restaurantId ? `/restaurants/${dish.restaurantId}` : "#"}
                                className="block group/link"
                              >
                                <h4 className="font-black text-[#202020] text-sm group-hover/link:text-[#FF6B35] transition-colors line-clamp-1">
                                  {dish.name}
                                </h4>
                                <p className="text-[11px] text-gray-400 font-bold mt-0.5 line-clamp-1 hover:text-[#FF6B35] transition-colors">
                                  {dish.restaurantName}
                                </p>
                              </Link>
                              {dish.description && (
                                <p className="text-xs text-gray-500 line-clamp-2 mt-1.5 font-medium leading-relaxed">
                                  {dish.description}
                                </p>
                              )}
                            </div>

                            <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                              <div className="flex items-center gap-1 text-xs font-black text-gray-700">
                                <Star className="w-3.5 h-3.5 fill-[#FF6B35] text-[#FF6B35]" />
                                <span>{dish.rating}</span>
                              </div>

                              {inCart ? (
                                <div className="flex items-center gap-1.5 bg-orange-50 border border-orange-200 rounded-xl p-0.5 shadow-2xs">
                                  <button
                                    onClick={() => updateQuantity(dish.id, quantity - 1)}
                                    className="w-7 h-7 rounded-lg bg-white text-[#FF6B35] flex items-center justify-center font-black hover:bg-orange-100 transition-colors shadow-2xs"
                                    aria-label="Decrease quantity"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="w-6 text-center text-xs font-black text-[#FF6B35] tabular-nums">
                                    {quantity}
                                  </span>
                                  <button
                                    onClick={() => updateQuantity(dish.id, quantity + 1)}
                                    className="w-7 h-7 rounded-lg bg-[#FF6B35] text-white flex items-center justify-center font-black hover:bg-[#e85a26] transition-colors shadow-2xs"
                                    aria-label="Increase quantity"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => handleAddToCart(dish)}
                                  className={`px-4 py-1.5 rounded-xl text-xs font-black flex items-center gap-1 transition-all ${
                                    isAdded
                                      ? "bg-emerald-500 text-white"
                                      : "btn-primary text-white shadow-xs"
                                  }`}
                                >
                                  {isAdded ? (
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
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              )}
          </div>
        )}

        {/* Default / Initial Search Page State (when no query entered) */}
        {!activeQuery && (
          <div className="text-center py-12">
            <div className="w-20 h-20 rounded-3xl bg-orange-100/70 text-[#FF6B35] flex items-center justify-center mx-auto mb-4">
              <Search className="w-10 h-10" />
            </div>
            <h2 className="text-2xl font-black text-[#202020] mb-2">
              Find Food You Love
            </h2>
            <p className="text-sm text-gray-500 max-w-md mx-auto mb-8">
              Search by dish, restaurant name, or cuisine, and discover the best
              flavors ready to be delivered to your doorstep.
            </p>

            <div className="max-w-xl mx-auto bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">
                Popular Categories &amp; Cuisines
              </h3>
              <div className="flex flex-wrap justify-center gap-2.5">
                {POPULAR_SEARCH_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    onClick={() => handleChipClick(chip)}
                    className="px-4 py-2 rounded-xl bg-orange-50/70 hover:bg-[#FF6B35] text-gray-800 hover:text-white font-bold text-xs transition-all shadow-2xs"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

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
