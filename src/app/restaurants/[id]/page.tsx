"use client";

import React, { useState, useEffect, useMemo, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Star,
  Clock,
  MapPin,
  Search,
  Plus,
  Minus,
  Check,
  Flame,
  ShoppingBag,
  Store,
  ChevronRight,
  ArrowLeft,
  X,
  Loader2,
  Sparkles,
  Zap,
  Tag,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import RestaurantReviewsSection from "@/components/reviews/RestaurantReviewsSection";
import { supabase } from "@/lib/supabase";
import { useCart } from "@/context/CartContext";
import {
  restaurants as fallbackRestaurants,
  popularDishes as fallbackDishes,
  type Restaurant,
  type Dish,
} from "@/lib/data";

interface RestaurantDetailPageProps {
  params: Promise<{ id: string }>;
}

export default function RestaurantDetailPage({ params }: RestaurantDetailPageProps) {
  const router = useRouter();
  const resolvedParams = use(params);
  const restaurantId = resolvedParams.id;

  const { items: cartItems, addItem, updateQuantity, totalPrice, totalCount, openCart } = useCart();

  const [loading, setLoading] = useState(true);
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [menuItems, setMenuItems] = useState<Dish[]>([]);
  const [searchInMenu, setSearchInMenu] = useState("");
  const [vegOnly, setVegOnly] = useState(false);
  const [activeCategory, setActiveCategory] = useState("all");
  const [addedMap, setAddedMap] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let isMounted = true;

    async function fetchRestaurantData() {
      try {
        setLoading(true);

        // 1. Fetch restaurant row
        const { data: restData, error: restErr } = await supabase
          .from("restaurants")
          .select("*")
          .eq("id", restaurantId)
          .single();

        let currentRest: Restaurant | null = null;
        if (!restErr && restData) {
          const r: any = restData;
          currentRest = {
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
          };
        } else {
          // Fallback matching
          const fb = fallbackRestaurants.find((r) => r.id === restaurantId) || fallbackRestaurants[0];
          currentRest = fb;
        }

        // 2. Fetch menu items for this restaurant
        const { data: itemsData, error: itemsErr } = await supabase
          .from("menu_items")
          .select("*")
          .eq("restaurant_id", restaurantId)
          .eq("is_available", true)
          .order("rating", { ascending: false });

        let currentDishes: Dish[] = [];
        if (!itemsErr && itemsData && itemsData.length > 0) {
          currentDishes = itemsData.map((row: any) => ({
            id: row.id,
            restaurantId: row.restaurant_id,
            name: row.name,
            description: row.description || "",
            price: Number(row.price) || 0,
            rating: Number(row.rating) || 4.5,
            reviewCount: Number(row.review_count) || 50,
            imageUrl: row.image_url || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500",
            category: row.category_id || "mains",
            restaurantName: currentRest?.name || "Restaurant",
            isVeg: Boolean(row.is_veg),
            isBestseller: Boolean(row.is_bestseller),
            isSpicy: Boolean(row.is_spicy),
          }));
        } else {
          // Use fallback dishes associated with this restaurant or popular dishes
          currentDishes = fallbackDishes.map((d) => ({
            ...d,
            restaurantId: currentRest?.id || "r1",
            restaurantName: currentRest?.name || d.restaurantName,
          }));
        }

        if (isMounted) {
          setRestaurant(currentRest);
          setMenuItems(currentDishes);
        }
      } catch (err) {
        console.error("Error fetching restaurant details:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchRestaurantData();
    return () => {
      isMounted = false;
    };
  }, [restaurantId]);

  const categoriesList = useMemo(() => {
    const cats = new Set<string>();
    menuItems.forEach((item) => {
      if (item.category) cats.add(item.category);
    });
    return Array.from(cats);
  }, [menuItems]);

  const filteredMenu = useMemo(() => {
    return menuItems.filter((dish) => {
      if (vegOnly && !dish.isVeg) return false;
      if (activeCategory !== "all" && dish.category !== activeCategory) return false;
      if (searchInMenu.trim()) {
        const q = searchInMenu.toLowerCase();
        const matchName = dish.name.toLowerCase().includes(q);
        const matchDesc = dish.description.toLowerCase().includes(q);
        if (!matchName && !matchDesc) return false;
      }
      return true;
    });
  }, [menuItems, vegOnly, activeCategory, searchInMenu]);

  const handleAddToCart = async (dish: Dish) => {
    const success = await addItem(dish);
    if (success) {
      setAddedMap((prev) => ({ ...prev, [dish.id]: true }));
      setTimeout(() => {
        setAddedMap((prev) => ({ ...prev, [dish.id]: false }));
      }, 1200);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
        <Navbar />
        <div className="flex-1 max-w-7xl mx-auto px-4 pt-32 pb-20 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-[#FF6B35]" />
          <p className="text-sm font-bold text-[#202020]">Loading restaurant menu...</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
        <Navbar />
        <div className="flex-1 max-w-md mx-auto px-4 pt-32 pb-20 flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-3xl bg-orange-100 text-[#FF6B35] flex items-center justify-center mb-4">
            <Store className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-[#202020] mb-2">Restaurant Not Found</h1>
          <p className="text-sm text-gray-500 mb-6">
            We couldn't find the requested dining partner. It may have moved or been updated.
          </p>
          <Link href="/" className="btn-primary text-white font-bold px-6 py-3 rounded-2xl text-xs">
            Return to Homepage
          </Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
      <Navbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-20">
        {/* Navigation Breadcrumb */}
        <div className="mb-4 flex items-center gap-2 text-xs text-gray-500">
          <Link href="/" className="hover:text-[#FF6B35] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
          <Link href="/#restaurants" className="hover:text-[#FF6B35] transition-colors">
            Restaurants
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
          <span className="font-bold text-[#202020] truncate">{restaurant.name}</span>
        </div>

        {/* ============================================================== */}
        {/* RESTAURANT HERO BANNER                                         */}
        {/* ============================================================== */}
        <div className="bg-white rounded-3xl sm:rounded-[32px] overflow-hidden border border-[#F0E4D8] shadow-premium mb-8">
          <div className="relative h-56 sm:h-72 overflow-hidden bg-gray-900">
            <img
              src={restaurant.imageUrl}
              alt={restaurant.name}
              className="w-full h-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />

            {/* Back Button Overlay */}
            <Link
              href="/"
              className="absolute top-4 left-4 p-2.5 rounded-full bg-white/90 backdrop-blur-md text-[#202020] hover:text-[#FF6B35] shadow-md transition-all z-10"
              aria-label="Back to home"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>

            {/* Floating Top Badges */}
            <div className="absolute top-4 right-4 flex items-center gap-2 z-10">
              {restaurant.isTrending && (
                <span className="px-3 py-1 rounded-full bg-[#FF6B35] text-white text-xs font-black shadow-md flex items-center gap-1">
                  <Flame className="w-3.5 h-3.5" /> Trending Spot
                </span>
              )}
              {restaurant.isNew && (
                <span className="px-3 py-1 rounded-full bg-emerald-500 text-white text-xs font-black shadow-md flex items-center gap-1">
                  <Zap className="w-3.5 h-3.5" /> New Arrival
                </span>
              )}
            </div>

            {/* Bottom Header Details */}
            <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 text-white flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-4xl font-black tracking-tight drop-shadow-md">
                  {restaurant.name}
                </h1>
                <p className="text-xs sm:text-sm text-gray-200 font-semibold mt-1 drop-shadow-xs">
                  {restaurant.cuisine} • {restaurant.priceIndicator}
                </p>
              </div>

              {/* Rating & Delivery Info Pills */}
              <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-[#202020] text-xs font-black shadow-md">
                  <Star className="w-4 h-4 fill-[#FF6B35] text-[#FF6B35]" />
                  <span>{restaurant.rating}</span>
                  <span className="text-gray-400 font-normal">
                    ({restaurant.reviewCount} reviews)
                  </span>
                </div>

                <div className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-[#202020] text-xs font-black shadow-md">
                  <Clock className="w-4 h-4 text-[#FF6B35]" />
                  <span>{restaurant.deliveryTime}</span>
                </div>

                <div className="px-3.5 py-1.5 rounded-full bg-emerald-500 text-white text-xs font-black shadow-md">
                  {restaurant.deliveryFee === 0 ? "Free Delivery" : `₹${restaurant.deliveryFee} delivery`}
                </div>
              </div>
            </div>
          </div>

          {/* Offer Bar */}
          {restaurant.offer && (
            <div className="px-6 py-3 bg-gradient-to-r from-orange-50 via-white to-orange-50 border-t border-orange-100 flex items-center justify-between text-xs font-black text-[#FF6B35]">
              <div className="flex items-center gap-2">
                <Tag className="w-3.5 h-3.5 text-[#FF6B35] flex-shrink-0" />
                <span className="uppercase tracking-wider">{restaurant.offer}</span>
              </div>
              <span className="text-[11px] text-gray-500 font-semibold">
                Use code <strong>CRAVE40</strong> at checkout
              </span>
            </div>
          )}
        </div>

        {/* ============================================================== */}
        {/* STICKY MENU CONTROLS & CATEGORY TABS                           */}
        {/* ============================================================== */}
        <div className="bg-white rounded-2xl p-4 border border-[#F0E4D8] shadow-2xs mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Search inside menu */}
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInMenu}
              onChange={(e) => setSearchInMenu(e.target.value)}
              placeholder="Search in this menu..."
              className="w-full pl-10 pr-8 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs font-bold text-[#202020] focus:outline-none focus:border-[#FF6B35]"
            />
            {searchInMenu && (
              <button
                onClick={() => setSearchInMenu("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Category Tabs & Veg Filter */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Veg Toggle */}
            <button
              onClick={() => setVegOnly(!vegOnly)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                vegOnly
                  ? "bg-green-50 border-green-300 text-green-700 shadow-xs"
                  : "bg-white border-gray-200 text-gray-700 hover:border-gray-300"
              }`}
            >
              <span className="veg-indicator">
                <span className="veg-indicator-dot" />
              </span>
              <span>Veg Only</span>
            </button>

            {/* Category Pills */}
            <button
              onClick={() => setActiveCategory("all")}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all ${
                activeCategory === "all"
                  ? "bg-[#FF6B35] text-white shadow-xs"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
              }`}
            >
              All Items ({menuItems.length})
            </button>

            {categoriesList.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3 py-1.5 rounded-full text-xs font-bold capitalize transition-all ${
                  activeCategory === cat
                    ? "bg-[#FF6B35] text-white shadow-xs"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* ============================================================== */}
        {/* DISHES LIST GRID                                               */}
        {/* ============================================================== */}
        {filteredMenu.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredMenu.map((dish, idx) => {
              const inCartItem = cartItems.find((ci) => ci.dish.id === dish.id);
              const inCart = inCartItem !== undefined;
              const quantity = inCartItem?.quantity || 0;
              const justAdded = addedMap[dish.id];

              return (
                <article
                  key={dish.id}
                  className="bg-white rounded-[26px] overflow-hidden border border-[#F0E4D8]/90 shadow-premium shadow-premium-hover flex flex-col justify-between transition-all duration-300 group"
                >
                  <div>
                    {/* Cover Photo */}
                    <div className="relative h-44 overflow-hidden bg-gray-100">
                      <img
                        src={dish.imageUrl}
                        alt={dish.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

                      {/* Dietary Badges */}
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
                        <div className="absolute top-3 right-3 bg-[#FF6B35] text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-md z-10 flex items-center gap-1">
                          <Star className="w-2.5 h-2.5 fill-white text-white flex-shrink-0" />
                          <span>Bestseller</span>
                        </div>
                      )}

                      <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur-md rounded-xl px-2.5 py-1 shadow-sm">
                        <span className="text-sm font-black text-[#202020]">
                          ₹{dish.price}
                        </span>
                      </div>
                    </div>

                    {/* Details */}
                    <div className="p-4 sm:p-5">
                      <h3 className="text-sm sm:text-base font-black text-[#202020] line-clamp-1 group-hover:text-[#FF6B35] transition-colors">
                        {dish.name}
                      </h3>
                      {dish.description && (
                        <p className="text-xs text-gray-500 line-clamp-2 leading-relaxed mt-1 font-medium">
                          {dish.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Rating + Stepper / Add */}
                  <div className="p-4 sm:p-5 pt-0 flex items-center justify-between border-t border-gray-50 mt-1">
                    <div className="flex items-center gap-1 text-xs font-black text-[#202020]">
                      <Star className="w-3.5 h-3.5 fill-[#FF6B35] text-[#FF6B35]" />
                      <span>{dish.rating}</span>
                      <span className="text-[10px] text-gray-400 font-semibold">
                        ({dish.reviewCount})
                      </span>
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
            })}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-12 border border-[#F0E4D8] text-center max-w-md mx-auto shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-orange-50 text-[#FF6B35] flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-[#202020] mb-1">
              No matching items in this menu
            </h3>
            <p className="text-xs text-gray-500 mb-5 leading-relaxed">
              Try adjusting your search terms or clearing the Veg Only filter.
            </p>
            <button
              onClick={() => {
                setSearchInMenu("");
                setVegOnly(false);
                setActiveCategory("all");
              }}
              className="px-5 py-2.5 btn-primary text-white rounded-2xl text-xs font-bold"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* ============================================================== */}
        {/* RESTAURANT CUSTOMER REVIEWS & RATINGS SECTION                  */}
        {/* ============================================================== */}
        <RestaurantReviewsSection
          restaurantId={restaurant.id}
          restaurantName={restaurant.name}
        />

        {/* ============================================================== */}
        {/* FLOATING CART BAR (WHEN ITEMS ARE IN CART)                     */}
        {/* ============================================================== */}
        {totalCount > 0 && (
          <div className="fixed bottom-6 left-4 right-4 max-w-lg mx-auto z-40 animate-fade-in-up">
            <div className="p-3.5 bg-[#202020] text-white rounded-2xl shadow-2xl border border-white/10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-gradient text-white flex items-center justify-center font-black text-sm shadow-glow flex-shrink-0">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-xs font-black">
                    {totalCount} {totalCount === 1 ? "item" : "items"} added
                  </div>
                  <div className="text-sm font-black text-[#FF6B35]">
                    ₹{totalPrice} <span className="text-[11px] text-gray-400 font-normal">+ taxes</span>
                  </div>
                </div>
              </div>

              <button
                onClick={openCart}
                className="px-5 py-2.5 btn-primary text-white rounded-xl text-xs font-black flex items-center gap-1.5 shadow-glow"
              >
                <span>View Cart</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
