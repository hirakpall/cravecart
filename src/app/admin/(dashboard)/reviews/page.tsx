"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Star,
  Search,
  RefreshCw,
  Eye,
  EyeOff,
  AlertTriangle,
  CheckCircle2,
  Filter,
  Store,
  UtensilsCrossed,
  MessageSquare,
  ShieldAlert,
  Loader2,
  X,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import {
  moderateReview,
  parseSupabaseError,
  type RestaurantReviewRow,
  type MenuItemReviewRow,
} from "@/lib/reviews";

interface RestaurantOption {
  id: string;
  name: string;
}

export default function AdminReviewsPage() {
  const [activeTab, setActiveTab] = useState<"restaurant" | "menu_item">("restaurant");
  const [restaurantReviews, setRestaurantReviews] = useState<RestaurantReviewRow[]>([]);
  const [menuItemReviews, setMenuItemReviews] = useState<MenuItemReviewRow[]>([]);
  const [restaurantsList, setRestaurantsList] = useState<RestaurantOption[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [restaurantFilter, setRestaurantFilter] = useState<string>("all");
  const [starFilter, setStarFilter] = useState<number | "all">("all");
  const [visibilityFilter, setVisibilityFilter] = useState<"all" | "visible" | "hidden">("all");

  // Moderation Modal state
  const [modifyingReview, setModifyingReview] = useState<{
    id: string;
    type: "restaurant" | "menu_item";
    action: "hide" | "restore";
    currentReason?: string | null;
  } | null>(null);
  const [moderationReason, setModerationReason] = useState<string>("Inappropriate content or language");
  const [submittingMod, setSubmittingMod] = useState<boolean>(false);

  const MODERATION_PRESETS = [
    "Inappropriate content or language",
    "Spam / Promotional advertisement",
    "Off-topic / Unrelated to food or delivery",
    "Contains personal phone or email details",
    "Disputed or fraudulent feedback",
  ];

  const fetchAllReviews = useCallback(async () => {
    try {
      setErrorMsg(null);

      // 1. Fetch Restaurants List for dropdown
      const { data: restList } = await supabase
        .from("restaurants")
        .select("id, name")
        .order("name", { ascending: true });
      if (restList) {
        setRestaurantsList(restList as RestaurantOption[]);
      }

      // 2. Fetch all Restaurant Reviews (clean query without ambiguous joins)
      const { data: restData, error: restErr } = await (supabase
        .from("restaurant_reviews") as any)
        .select(`
          id,
          user_id,
          restaurant_id,
          order_id,
          rating,
          review_text,
          customer_name,
          customer_avatar_url,
          is_hidden,
          moderation_reason,
          moderated_at,
          created_at,
          updated_at,
          restaurants (
            name,
            image_url
          )
        `)
        .order("created_at", { ascending: false });

      if (restErr) {
        const msg = parseSupabaseError(restErr, "Failed to load restaurant reviews");
        console.error("Error fetching restaurant reviews:", msg, restErr);
        throw new Error(msg);
      }

      // 3. Fetch all Menu Item Reviews (clean query without ambiguous joins)
      const { data: itemData, error: itemErr } = await (supabase
        .from("menu_item_reviews") as any)
        .select(`
          id,
          user_id,
          order_id,
          menu_item_id,
          rating,
          review_text,
          customer_name,
          customer_avatar_url,
          is_hidden,
          moderation_reason,
          moderated_at,
          created_at,
          updated_at,
          menu_items (
            name,
            image_url,
            restaurant_id
          )
        `)
        .order("created_at", { ascending: false });

      if (itemErr) {
        const msg = parseSupabaseError(itemErr, "Failed to load food item reviews");
        console.error("Error fetching menu item reviews:", msg, itemErr);
        throw new Error(msg);
      }

      const rawRestList = (restData || []) as any[];
      const rawItemList = (itemData || []) as any[];

      // 4. Gracefully fetch order numbers and reviewer emails for admin inspection
      const allOrderIds = Array.from(
        new Set([...rawRestList.map((r) => r.order_id), ...rawItemList.map((r) => r.order_id)].filter(Boolean))
      );
      const allUserIds = Array.from(
        new Set([...rawRestList.map((r) => r.user_id), ...rawItemList.map((r) => r.user_id)].filter(Boolean))
      );

      const [ordersRes, profilesRes] = await Promise.all([
        allOrderIds.length > 0
          ? (supabase.from("orders") as any).select("id, order_number").in("id", allOrderIds)
          : Promise.resolve({ data: [] }),
        allUserIds.length > 0
          ? (supabase.from("profiles") as any).select("id, email, full_name, avatar_url").in("id", allUserIds)
          : Promise.resolve({ data: [] }),
      ]);

      const ordersMap = new Map<string, string>((ordersRes.data || []).map((o: any) => [o.id, o.order_number]));
      const profilesMap = new Map<string, any>((profilesRes.data || []).map((p: any) => [p.id, p]));

      setRestaurantReviews(
        rawRestList.map((row: any) => {
          const profile = profilesMap.get(row.user_id);
          const orderNum = ordersMap.get(row.order_id) || row.order_id?.slice(0, 8).toUpperCase() || "ORDER";
          return {
            ...row,
            profiles: {
              full_name: profile?.full_name || row.customer_name || "Customer",
              email: profile?.email || "",
              avatar_url: profile?.avatar_url || row.customer_avatar_url || null,
            },
            orders: {
              order_number: orderNum,
            },
          };
        })
      );

      setMenuItemReviews(
        rawItemList.map((row: any) => {
          const profile = profilesMap.get(row.user_id);
          const orderNum = ordersMap.get(row.order_id) || row.order_id?.slice(0, 8).toUpperCase() || "ORDER";
          return {
            ...row,
            profiles: {
              full_name: profile?.full_name || row.customer_name || "Customer",
              email: profile?.email || "",
              avatar_url: profile?.avatar_url || row.customer_avatar_url || null,
            },
            orders: {
              order_number: orderNum,
            },
          };
        })
      );
    } catch (err: unknown) {
      console.error("Failed to load admin reviews:", err);
      setErrorMsg(parseSupabaseError(err, "Failed to load reviews"));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAllReviews();
  }, [fetchAllReviews]);

  const handleManualRefresh = () => {
    setRefreshing(true);
    fetchAllReviews();
  };

  // Execute Moderation (Hide or Restore)
  const handleExecuteModeration = async () => {
    if (!modifyingReview) return;

    try {
      setSubmittingMod(true);
      setErrorMsg(null);
      setActionSuccessMsg(null);

      const isHidden = modifyingReview.action === "hide";
      const reason = isHidden ? moderationReason.trim() : null;

      await moderateReview(
        modifyingReview.type,
        modifyingReview.id,
        isHidden,
        reason
      );

      setActionSuccessMsg(
        isHidden
          ? "Review hidden from customer views. Ratings recalculation triggered."
          : "Review restored to customer views. Ratings recalculation triggered."
      );
      setModifyingReview(null);
      await fetchAllReviews();
      setTimeout(() => setActionSuccessMsg(null), 3500);
    } catch (err: unknown) {
      const msg = parseSupabaseError(err, "Failed to moderate review.");
      setErrorMsg(msg);
    } finally {
      setSubmittingMod(false);
    }
  };

  // Filter Active Tab Reviews
  const filteredReviews = useMemo(() => {
    const list = activeTab === "restaurant" ? restaurantReviews : menuItemReviews;

    return list.filter((r) => {
      // Visibility Filter
      if (visibilityFilter === "visible" && r.is_hidden) return false;
      if (visibilityFilter === "hidden" && !r.is_hidden) return false;

      // Star Filter
      if (starFilter !== "all" && Math.round(r.rating) !== starFilter) {
        return false;
      }

      // Restaurant Filter
      if (restaurantFilter !== "all") {
        if (activeTab === "restaurant") {
          const rr = r as RestaurantReviewRow;
          if (rr.restaurant_id !== restaurantFilter) return false;
        } else {
          const mr = r as MenuItemReviewRow;
          if (mr.menu_items?.restaurant_id !== restaurantFilter) return false;
        }
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const customerName = r.profiles?.full_name?.toLowerCase() || "";
        const customerEmail = r.profiles?.email?.toLowerCase() || "";
        const orderNumber = r.orders?.order_number?.toLowerCase() || "";
        const text = r.review_text?.toLowerCase() || "";

        return (
          customerName.includes(q) ||
          customerEmail.includes(q) ||
          orderNumber.includes(q) ||
          text.includes(q)
        );
      }

      return true;
    });
  }, [
    activeTab,
    restaurantReviews,
    menuItemReviews,
    visibilityFilter,
    starFilter,
    restaurantFilter,
    searchQuery,
  ]);

  // Overall Metrics
  const totalRestaurantReviews = restaurantReviews.length;
  const totalMenuItemReviews = menuItemReviews.length;
  const hiddenCount =
    restaurantReviews.filter((r) => r.is_hidden).length +
    menuItemReviews.filter((r) => r.is_hidden).length;

  const allRatings = [...restaurantReviews, ...menuItemReviews].filter((r) => !r.is_hidden);
  const avgOverall =
    allRatings.length > 0
      ? (allRatings.reduce((sum, r) => sum + r.rating, 0) / allRatings.length).toFixed(1)
      : "4.5";

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header & Quick Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-[#FF6B35] text-xs font-black uppercase tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            Reviews &amp; Ratings Moderation
          </div>
          <h1 className="text-2xl font-black text-[#202020] tracking-tight">
            Customer Feedback Management
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Monitor diner reviews, audit authentic scores, and hide inappropriate content.
          </p>
        </div>

        <button
          onClick={handleManualRefresh}
          disabled={refreshing || loading}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-700 hover:border-orange-200 hover:text-[#FF6B35] shadow-xs transition-all disabled:opacity-50 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-[#FF6B35]" : ""}`}
          />
          <span>{refreshing ? "Updating..." : "Refresh Live Reviews"}</span>
        </button>
      </div>

      {actionSuccessMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2.5 text-emerald-800 text-xs sm:text-sm font-bold animate-scale-in">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-2.5 text-red-700 text-xs sm:text-sm font-bold">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-premium">
          <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">
            Restaurant Reviews
          </span>
          <span className="text-2xl font-black text-[#202020] mt-1 block">
            {totalRestaurantReviews}
          </span>
          <span className="text-[11px] text-gray-400 font-medium">Verified diner ratings</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-premium">
          <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">
            Food Item Reviews
          </span>
          <span className="text-2xl font-black text-[#202020] mt-1 block">
            {totalMenuItemReviews}
          </span>
          <span className="text-[11px] text-gray-400 font-medium">Individual dish ratings</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-premium">
          <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">
            Platform Average
          </span>
          <span className="text-2xl font-black text-[#FF6B35] mt-1 flex items-center gap-1">
            <Star className="w-5 h-5 fill-[#FF6B35]" />
            {avgOverall}
          </span>
          <span className="text-[11px] text-gray-400 font-medium">From visible reviews</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-premium">
          <span className="text-[10px] uppercase font-bold text-gray-400 block tracking-wider">
            Hidden Reviews
          </span>
          <span className="text-2xl font-black text-rose-600 mt-1 block">
            {hiddenCount}
          </span>
          <span className="text-[11px] text-gray-400 font-medium">Excluded from rating math</span>
        </div>
      </div>

      {/* Tab Switcher & Filters */}
      <div className="bg-white rounded-3xl p-5 border border-gray-100 shadow-premium space-y-4">
        {/* Tab Switcher */}
        <div className="flex items-center gap-2 border-b border-gray-100 pb-4">
          <button
            type="button"
            onClick={() => setActiveTab("restaurant")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === "restaurant"
                ? "bg-[#FF6B35] text-white shadow-xs"
                : "bg-gray-50 text-gray-600 hover:bg-gray-100"
            }`}
          >
            <Store className="w-4 h-4" />
            <span>Restaurant Reviews ({restaurantReviews.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("menu_item")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              activeTab === "menu_item"
                ? "bg-[#FF6B35] text-white shadow-xs"
                : "bg-gray-50 text-gray-600 hover:bg-gray-100"
            }`}
          >
            <UtensilsCrossed className="w-4 h-4" />
            <span>Food Item Reviews ({menuItemReviews.length})</span>
          </button>
        </div>

        {/* Filter Toolbar */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search by customer, order number, or review comment..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-xs text-[#202020] placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-[#FF6B35] transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Restaurant Filter */}
          <div className="relative">
            <select
              value={restaurantFilter}
              onChange={(e) => setRestaurantFilter(e.target.value)}
              className="appearance-none bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-700 py-2.5 pl-3 pr-8 rounded-xl focus:bg-white focus:outline-none focus:border-[#FF6B35] transition-all cursor-pointer"
            >
              <option value="all">All Restaurants</option>
              {restaurantsList.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Star Filter */}
          <div className="relative">
            <select
              value={starFilter}
              onChange={(e) =>
                setStarFilter(e.target.value === "all" ? "all" : Number(e.target.value))
              }
              className="appearance-none bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-700 py-2.5 pl-3 pr-8 rounded-xl focus:bg-white focus:outline-none focus:border-[#FF6B35] transition-all cursor-pointer"
            >
              <option value="all">All Star Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Visibility Filter */}
          <div className="relative">
            <select
              value={visibilityFilter}
              onChange={(e) =>
                setVisibilityFilter(e.target.value as "all" | "visible" | "hidden")
              }
              className="appearance-none bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-700 py-2.5 pl-3 pr-8 rounded-xl focus:bg-white focus:outline-none focus:border-[#FF6B35] transition-all cursor-pointer"
            >
              <option value="all">All Visibility</option>
              <option value="visible">Visible Only</option>
              <option value="hidden">Hidden Only</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Results count & reset */}
        <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
          <span>
            Showing <strong className="text-[#202020]">{filteredReviews.length}</strong> reviews
          </span>
          {(searchQuery ||
            restaurantFilter !== "all" ||
            starFilter !== "all" ||
            visibilityFilter !== "all") && (
            <button
              onClick={() => {
                setSearchQuery("");
                setRestaurantFilter("all");
                setStarFilter("all");
                setVisibilityFilter("all");
              }}
              className="text-[#FF6B35] font-bold hover:underline cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Reviews Table / Cards */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-premium overflow-hidden">
        {loading ? (
          <div className="p-16 text-center text-gray-400 text-xs font-bold flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-[#FF6B35]" />
            <span>Loading reviews from database...</span>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="p-16 text-center text-gray-400 space-y-2">
            <MessageSquare className="w-10 h-10 mx-auto text-gray-300" />
            <p className="font-bold text-sm text-gray-600">No reviews found matching criteria</p>
            <p className="text-xs text-gray-400">Try adjusting your search query or filters.</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100 overflow-x-auto">
            {filteredReviews.map((rev) => {
              const isRestaurantRev = activeTab === "restaurant";
              const r = rev as RestaurantReviewRow;
              const m = rev as MenuItemReviewRow;
              const targetTitle = isRestaurantRev
                ? r.restaurants?.name || "Restaurant"
                : m.menu_items?.name || "Food Item";
              const customerName = rev.profiles?.full_name || "Customer";
              const customerEmail = rev.profiles?.email || "";
              const orderNum = rev.orders?.order_number || "Delivered Order";

              return (
                <div
                  key={rev.id}
                  className={`p-5 sm:p-6 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                    rev.is_hidden ? "bg-rose-50/20" : "hover:bg-gray-50/50"
                  }`}
                >
                  {/* Left Column: Customer & Target */}
                  <div className="flex items-start gap-4 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#FF6B35] to-amber-500 text-white font-black text-sm flex items-center justify-center shadow-xs flex-shrink-0">
                      {customerName.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-black text-[#202020] truncate">
                          {customerName}
                        </span>
                        <span className="text-xs text-gray-400 font-mono">
                          ({customerEmail})
                        </span>
                        <span className="text-gray-300">•</span>
                        <span className="text-xs text-gray-500 font-mono font-bold bg-gray-50 px-2 py-0.5 rounded-md border border-gray-200">
                          #{orderNum}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs font-bold text-[#FF6B35] flex items-center gap-1">
                          {isRestaurantRev ? (
                            <Store className="w-3.5 h-3.5" />
                          ) : (
                            <UtensilsCrossed className="w-3.5 h-3.5" />
                          )}
                          {targetTitle}
                        </span>
                        <span className="text-gray-300">•</span>
                        <span className="text-[11px] text-gray-400">
                          {new Date(rev.created_at).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>

                      {/* Review Comment */}
                      {rev.review_text ? (
                        <p className="text-xs text-gray-700 mt-2 leading-relaxed italic bg-gray-50/80 p-2.5 rounded-xl border border-gray-100 max-w-2xl">
                          "{rev.review_text}"
                        </p>
                      ) : (
                        <p className="text-xs text-gray-400 mt-1 italic">
                          (No written comment supplied by diner)
                        </p>
                      )}

                      {/* Moderation Details if Hidden */}
                      {rev.is_hidden && (
                        <div className="mt-2 p-2 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 text-xs font-semibold flex items-center gap-1.5">
                          <EyeOff className="w-3.5 h-3.5 flex-shrink-0" />
                          <span>
                            Hidden by Admin: <em>"{rev.moderation_reason || "Flagged content"}"</em>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right Column: Rating Pill & Moderation Controls */}
                  <div className="flex items-center lg:flex-col lg:items-end justify-between gap-3 flex-shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1 px-3 py-1 bg-orange-50 border border-orange-200 text-[#FF6B35] rounded-xl text-xs font-black">
                        <Star className="w-3.5 h-3.5 fill-[#FF6B35]" />
                        <span>{rev.rating} / 5</span>
                      </div>

                      {rev.is_hidden ? (
                        <span className="px-2.5 py-1 bg-rose-100 text-rose-800 text-[10px] font-black rounded-full uppercase">
                          Hidden
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 bg-emerald-100 text-emerald-800 text-[10px] font-black rounded-full uppercase">
                          Published
                        </span>
                      )}
                    </div>

                    {/* Moderation Action Button */}
                    <div className="flex items-center gap-2">
                      {rev.is_hidden ? (
                        <button
                          type="button"
                          onClick={() =>
                            setModifyingReview({
                              id: rev.id,
                              type: activeTab,
                              action: "restore",
                              currentReason: rev.moderation_reason,
                            })
                          }
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Restore Review</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setModifyingReview({
                              id: rev.id,
                              type: activeTab,
                              action: "hide",
                              currentReason: rev.moderation_reason,
                            })
                          }
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100/80 border border-rose-200 transition-colors cursor-pointer"
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>Hide Review</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Safety Notice */}
      <div className="p-4 bg-orange-50/60 rounded-2xl border border-orange-100 text-xs text-gray-600 flex items-center gap-2.5">
        <ShieldAlert className="w-5 h-5 text-[#FF6B35] flex-shrink-0" />
        <span>
          <strong>Integrity Safeguard:</strong> Administrators cannot modify the customer's original star score or comment text. Hiding a review immediately removes it from public storefront display and automatically recalculates the aggregate restaurant/dish rating.
        </span>
      </div>

      {/* =============================================================== */}
      {/* MODERATION ACTION CONFIRMATION MODAL                            */}
      {/* =============================================================== */}
      {modifyingReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-gray-100 animate-scale-in text-left space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-orange-50 text-[#FF6B35] flex items-center justify-center font-black">
                  {modifyingReview.action === "hide" ? (
                    <EyeOff className="w-4 h-4 text-rose-600" />
                  ) : (
                    <Eye className="w-4 h-4 text-emerald-600" />
                  )}
                </div>
                <h3 className="text-base font-black text-[#202020]">
                  {modifyingReview.action === "hide"
                    ? "Hide Customer Review"
                    : "Restore Customer Review"}
                </h3>
              </div>
              <button
                onClick={() => setModifyingReview(null)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modifyingReview.action === "hide" ? (
              <div className="space-y-3.5">
                <p className="text-xs text-gray-500 leading-relaxed">
                  Hiding this review will remove it from public restaurant &amp; menu views and automatically recalculate aggregate star ratings.
                </p>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    Select Moderation Reason:
                  </label>
                  <div className="space-y-1.5">
                    {MODERATION_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setModerationReason(preset)}
                        className={`w-full text-left p-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                          moderationReason === preset
                            ? "bg-rose-50 border-rose-300 text-rose-800 font-bold"
                            : "bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100"
                        }`}
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Custom Note:
                  </label>
                  <input
                    type="text"
                    value={moderationReason}
                    onChange={(e) => setModerationReason(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#202020] outline-none focus:border-[#FF6B35]"
                    placeholder="Enter custom moderation note..."
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs text-gray-600 leading-relaxed">
                Restoring this review will make it visible to all customers again and include its score in aggregate restaurant and dish ratings.
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setModifyingReview(null)}
                disabled={submittingMod}
                className="px-4 py-2 text-xs font-bold text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleExecuteModeration}
                disabled={submittingMod}
                className={`px-5 py-2 rounded-xl text-xs font-black text-white shadow-xs transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5 ${
                  modifyingReview.action === "hide"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                {submittingMod ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : modifyingReview.action === "hide" ? (
                  "Confirm Hide"
                ) : (
                  "Confirm Restore"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
