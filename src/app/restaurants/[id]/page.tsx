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
  ShoppingBag,
  Store,
  ChevronRight,
  ArrowLeft,
  X,
  Loader2,
  Heart,
  Utensils,
  Pizza,
  CupSoda,
  Cake,
  Cookie,
  Info,
  ShieldCheck,
  Phone,
  Mail,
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
  const [activeTab, setActiveTab] = useState<"menu" | "reviews" | "about">("menu");
  const [isFavorite, setIsFavorite] = useState(false);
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

  const getCategoryIcon = (category: string) => {
    const c = category.toLowerCase();
    if (c.includes("pizza")) return Pizza;
    if (c.includes("pasta") || c.includes("noodle") || c.includes("main")) return Utensils;
    if (c.includes("drink") || c.includes("beverage")) return CupSoda;
    if (c.includes("dessert") || c.includes("sweet")) return Cake;
    return Cookie;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF9F3] flex flex-col justify-between">
        <Navbar />
        <div className="flex-1 max-w-7xl mx-auto px-4 pt-32 pb-20 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-10 h-10 animate-spin text-[#FF6B35]" />
          <p className="text-sm font-semibold text-[#202020]">Loading restaurant menu...</p>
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
          <div className="w-16 h-16 rounded-full bg-[#FFF1EA] text-[#FF6B35] flex items-center justify-center mb-4">
            <Store className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-[#202020] mb-2 font-display">Restaurant Not Found</h1>
          <p className="text-sm text-gray-500 mb-6">
            We couldn't find the requested dining partner.
          </p>
          <Link href="/" className="px-6 py-2.5 bg-[#FF6B35] text-white font-semibold rounded-full text-xs">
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

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-24">
        {/* Breadcrumb */}
        <div className="mb-4 flex items-center gap-2 text-xs text-[#6B7280]">
          <Link href="/" className="hover:text-[#FF6B35] transition-colors">
            Home
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
          <Link href="/search" className="hover:text-[#FF6B35] transition-colors">
            Restaurants
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-gray-300" />
          <span className="font-semibold text-[#202020] truncate">{restaurant.name}</span>
        </div>

        {/* ============================================================== */}
        {/* COVER BANNER & RESTAURANT HERO (REFERENCE STYLE)               */}
        {/* ============================================================== */}
        <div className="bg-white rounded-3xl overflow-hidden border border-[#F0E4D8] shadow-xs mb-8">
          {/* Cover image banner */}
          <div className="relative h-60 sm:h-72 lg:h-80 w-full overflow-hidden bg-gray-900">
            <img
              src={restaurant.imageUrl}
              alt={restaurant.name}
              className="w-full h-full object-cover opacity-90"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />

            {/* Back Button */}
            <button
              type="button"
              onClick={() => router.back()}
              className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md text-white text-xs font-semibold shadow-xs transition-all z-10"
              aria-label="Back"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>

            {/* Favorite Heart Button */}
            <button
              type="button"
              onClick={() => setIsFavorite(!isFavorite)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md text-white flex items-center justify-center transition-all z-10 shadow-xs"
              aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
            >
              <Heart
                className={`w-4 h-4 transition-colors ${
                  isFavorite ? "fill-rose-500 text-rose-500" : "text-white"
                }`}
              />
            </button>

            {/* Header Content at Bottom of Banner */}
            <div className="absolute bottom-5 left-5 right-5 sm:bottom-6 sm:left-6 sm:right-6 text-white flex items-end gap-4 sm:gap-5">
              {/* Floating circular restaurant logo badge */}
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#202020] border-2 border-white/80 text-white flex flex-col items-center justify-center text-center p-2 shadow-lg flex-shrink-0">
                <span className="text-[10px] sm:text-xs font-bold leading-tight uppercase tracking-wider font-display line-clamp-2">
                  {restaurant.name}
                </span>
              </div>

              {/* Title & Info */}
              <div className="flex-1 min-w-0">
                <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white font-display">
                  {restaurant.name}
                </h1>
                <div className="flex items-center gap-2 mt-1 text-xs sm:text-sm text-gray-200 font-medium flex-wrap">
                  <span className="flex items-center gap-1 text-amber-300 font-bold">
                    <Star className="w-4 h-4 fill-amber-300 text-amber-300" />
                    <span>{restaurant.rating}</span>
                  </span>
                  <span>({restaurant.reviewCount > 999 ? `${(restaurant.reviewCount / 1000).toFixed(1)}k` : restaurant.reviewCount} reviews)</span>
                  <span>•</span>
                  <span>{restaurant.deliveryTime}</span>
                </div>
                <div className="text-xs text-gray-300 mt-0.5 truncate">
                  {restaurant.cuisine}
                </div>
              </div>
            </div>
          </div>

          {/* Description line & offer */}
          <div className="p-4 sm:px-6 sm:py-3.5 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#6B7280]">
            <p className="font-medium max-w-xl">
              Authentic {restaurant.cuisine} delicacies crafted with fresh, premium ingredients.
            </p>
            {restaurant.offer && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF1EA] text-[#FF6B35] font-bold text-xs uppercase tracking-wide self-start sm:self-auto">
                <span>{restaurant.offer}</span>
              </span>
            )}
          </div>
        </div>

        {/* ============================================================== */}
        {/* TABS: Menu | Reviews | About                                   */}
        {/* ============================================================== */}
        <div className="flex items-center gap-6 border-b border-[#F0E4D8] mb-8">
          <button
            type="button"
            onClick={() => setActiveTab("menu")}
            className={`pb-3 text-sm font-semibold transition-colors relative ${
              activeTab === "menu"
                ? "text-[#FF6B35] font-bold"
                : "text-[#6B7280] hover:text-[#202020]"
            }`}
          >
            <span>Menu</span>
            {activeTab === "menu" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF6B35] rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("reviews")}
            className={`pb-3 text-sm font-semibold transition-colors relative ${
              activeTab === "reviews"
                ? "text-[#FF6B35] font-bold"
                : "text-[#6B7280] hover:text-[#202020]"
            }`}
          >
            <span>Reviews</span>
            {activeTab === "reviews" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF6B35] rounded-full" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("about")}
            className={`pb-3 text-sm font-semibold transition-colors relative ${
              activeTab === "about"
                ? "text-[#FF6B35] font-bold"
                : "text-[#6B7280] hover:text-[#202020]"
            }`}
          >
            <span>About</span>
            {activeTab === "about" && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#FF6B35] rounded-full" />
            )}
          </button>
        </div>

        {/* ============================================================== */}
        {/* TAB CONTENT: MENU                                              */}
        {/* ============================================================== */}
        {activeTab === "menu" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT: Category Vertical Sidebar (Reference Style) */}
            <aside className="lg:col-span-3 bg-white rounded-2xl p-4 border border-[#F0E4D8] shadow-xs space-y-1.5 sticky top-28">
              <div className="text-xs font-bold text-[#202020] uppercase tracking-wider px-3 py-2 text-gray-400">
                Categories
              </div>

              <button
                type="button"
                onClick={() => setActiveCategory("all")}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors text-left ${
                  activeCategory === "all"
                    ? "bg-[#FFF1EA] text-[#FF6B35] font-bold"
                    : "text-[#202020] hover:bg-gray-50"
                }`}
              >
                <Utensils className="w-4 h-4 text-[#FF6B35]" />
                <span>All Dishes ({menuItems.length})</span>
              </button>

              {categoriesList.map((cat) => {
                const IconComponent = getCategoryIcon(cat);
                const isSelected = activeCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors text-left capitalize ${
                      isSelected
                        ? "bg-[#FFF1EA] text-[#FF6B35] font-bold"
                        : "text-[#202020] hover:bg-gray-50"
                    }`}
                  >
                    <IconComponent
                      className={`w-4 h-4 ${
                        isSelected ? "text-[#FF6B35]" : "text-gray-400"
                      }`}
                    />
                    <span>{cat}</span>
                  </button>
                );
              })}

              {/* Veg Only Toggle in Sidebar */}
              <div className="pt-3 border-t border-gray-100 mt-2">
                <button
                  type="button"
                  onClick={() => setVegOnly(!vegOnly)}
                  className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                    vegOnly
                      ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                      : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    <span>Veg Only</span>
                  </span>
                  <span className="text-[10px] uppercase font-bold">{vegOnly ? "ON" : "OFF"}</span>
                </button>
              </div>
            </aside>

            {/* RIGHT: Menu Items List */}
            <section className="lg:col-span-9 space-y-4">
              {/* Search Inside Menu */}
              <div className="relative mb-2">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInMenu}
                  onChange={(e) => setSearchInMenu(e.target.value)}
                  placeholder="Search inside this menu..."
                  className="w-full pl-10 pr-9 py-2 rounded-full bg-white border border-[#F0E4D8] text-xs font-medium text-[#202020] placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B35] focus:ring-2 focus:ring-[#FF6B35]/20 shadow-xs"
                />
                {searchInMenu && (
                  <button
                    onClick={() => setSearchInMenu("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {filteredMenu.length > 0 ? (
                <div className="space-y-3">
                  {filteredMenu.map((dish) => {
                    const inCartItem = cartItems.find((ci) => ci.dish.id === dish.id);
                    const inCart = inCartItem !== undefined;
                    const quantity = inCartItem?.quantity || 0;
                    const justAdded = addedMap[dish.id];

                    return (
                      <div
                        key={dish.id}
                        className="bg-white rounded-2xl p-4 border border-[#F0E4D8] shadow-xs hover:shadow-sm transition-all flex items-center justify-between gap-4 group"
                      >
                        {/* Food Thumbnail on left */}
                        <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                          <img
                            src={dish.imageUrl}
                            alt={dish.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          {dish.isVeg ? (
                            <span className="absolute top-1.5 left-1.5 w-3 h-3 rounded-xs border border-emerald-600 bg-white flex items-center justify-center">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                            </span>
                          ) : (
                            <span className="absolute top-1.5 left-1.5 w-3 h-3 rounded-xs border border-rose-600 bg-white flex items-center justify-center">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-600" />
                            </span>
                          )}
                        </div>

                        {/* Title & Description in Middle */}
                        <div className="flex-1 min-w-0 pr-2">
                          <h4 className="text-sm sm:text-base font-bold text-[#202020] group-hover:text-[#FF6B35] transition-colors truncate font-display">
                            {dish.name}
                          </h4>
                          <p className="text-xs text-[#6B7280] line-clamp-2 mt-0.5 leading-relaxed">
                            {dish.description || "Freshly cooked to order with authentic seasonings."}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs font-extrabold text-[#202020]">
                              ₹{dish.price}
                            </span>
                            {dish.isBestseller && (
                              <span className="text-[10px] font-bold text-[#FF6B35] bg-[#FFF1EA] px-2 py-0.5 rounded-md">
                                Bestseller
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Price & Coral Add Button on Right */}
                        <div className="flex items-center gap-3 flex-shrink-0">
                          <span className="hidden sm:inline-block text-base font-black text-[#202020]">
                            ₹{dish.price}
                          </span>

                          {inCart ? (
                            <div className="flex items-center gap-1.5 bg-[#FFF1EA] border border-[#FF6B35]/30 rounded-full p-0.5">
                              <button
                                type="button"
                                onClick={() => updateQuantity(dish.id, quantity - 1)}
                                className="w-7 h-7 rounded-full bg-white text-[#FF6B35] flex items-center justify-center hover:bg-orange-100 transition-colors shadow-2xs font-bold"
                                aria-label="Decrease quantity"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="w-5 text-center text-xs font-bold text-[#FF6B35] tabular-nums">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateQuantity(dish.id, quantity + 1)}
                                className="w-7 h-7 rounded-full bg-[#FF6B35] text-white flex items-center justify-center hover:bg-[#E85A26] transition-colors shadow-2xs font-bold"
                                aria-label="Increase quantity"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleAddToCart(dish)}
                              className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all shadow-xs ${
                                justAdded
                                  ? "bg-emerald-500 text-white"
                                  : "bg-[#FF6B35] hover:bg-[#E85A26] text-white hover:scale-105"
                              }`}
                              aria-label={`Add ${dish.name} to cart`}
                            >
                              {justAdded ? (
                                <Check className="w-4 h-4" />
                              ) : (
                                <Plus className="w-5 h-5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white rounded-2xl p-8 border border-[#F0E4D8] text-center space-y-3">
                  <div className="w-12 h-12 rounded-full bg-[#FFF1EA] text-[#FF6B35] flex items-center justify-center mx-auto">
                    <Search className="w-6 h-6" />
                  </div>
                  <h4 className="text-base font-bold text-[#202020] font-display">
                    No items found
                  </h4>
                  <p className="text-xs text-[#6B7280]">
                    Try searching for another dish or clear the current filters.
                  </p>
                  <button
                    onClick={() => {
                      setSearchInMenu("");
                      setVegOnly(false);
                      setActiveCategory("all");
                    }}
                    className="px-4 py-2 rounded-full bg-[#FF6B35] text-white text-xs font-semibold"
                  >
                    Reset Filters
                  </button>
                </div>
              )}
            </section>
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB CONTENT: REVIEWS                                           */}
        {/* ============================================================== */}
        {activeTab === "reviews" && (
          <div className="space-y-6">
            <RestaurantReviewsSection
              restaurantId={restaurant.id}
              restaurantName={restaurant.name}
            />
          </div>
        )}

        {/* ============================================================== */}
        {/* TAB CONTENT: ABOUT                                             */}
        {/* ============================================================== */}
        {activeTab === "about" && (
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#F0E4D8] shadow-xs space-y-6 max-w-3xl">
            <div>
              <h3 className="text-xl font-bold text-[#202020] font-display">
                About {restaurant.name}
              </h3>
              <p className="text-sm text-[#6B7280] mt-2 leading-relaxed">
                Welcome to {restaurant.name}, offering delicious {restaurant.cuisine} specialties made to order.
                We adhere to strict hygiene and quality benchmarks to deliver warm, flavour-packed culinary experiences to your doorstep.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-gray-100">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FFF1EA] text-[#FF6B35] flex items-center justify-center flex-shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#202020]">Delivery Time</div>
                  <div className="text-xs text-[#6B7280]">{restaurant.deliveryTime} (Average)</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FFF1EA] text-[#FF6B35] flex items-center justify-center flex-shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#202020]">Quality Assurance</div>
                  <div className="text-xs text-[#6B7280]">100% Verified Kitchen &amp; Hygiene Inspected</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FFF1EA] text-[#FF6B35] flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#202020]">Coverage Area</div>
                  <div className="text-xs text-[#6B7280]">Within 8 km radius</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#FFF1EA] text-[#FF6B35] flex items-center justify-center flex-shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#202020]">CraveCart Support</div>
                  <div className="text-xs text-[#6B7280]">Live chat available on every order</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Floating Cart Pill at Bottom */}
        {totalCount > 0 && (
          <div className="fixed bottom-6 left-4 right-4 max-w-md mx-auto z-40 animate-fade-in-up">
            <div className="p-3 bg-[#202020] text-white rounded-full shadow-2xl border border-white/10 flex items-center justify-between gap-3 pl-4">
              <div className="flex items-center gap-2 text-xs">
                <span className="w-6 h-6 rounded-full bg-[#FF6B35] text-white flex items-center justify-center font-bold text-[11px]">
                  {totalCount}
                </span>
                <span className="font-semibold text-white">
                  ₹{totalPrice}
                </span>
              </div>

              <button
                type="button"
                onClick={openCart}
                className="px-5 py-2 bg-[#FF6B35] hover:bg-[#E85A26] text-white rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <span>View Cart</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
