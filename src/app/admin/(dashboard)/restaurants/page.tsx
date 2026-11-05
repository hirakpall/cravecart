"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Store,
  Plus,
  Search,
  RefreshCw,
  Edit2,
  Check,
  X,
  Star,
  UtensilsCrossed,
  Loader2,
  AlertCircle,
  Tag,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import ImageUploader from "@/components/admin/ImageUploader";

interface CategoryOption {
  id: string;
  name: string;
  emoji: string;
}

interface RestaurantRow {
  id: string;
  name: string;
  slug: string;
  cuisine: string;
  rating: number;
  review_count: number;
  delivery_time_display: string;
  delivery_fee: number;
  price_indicator: string;
  image_url: string;
  tags: string[];
  offer: string | null;
  is_new: boolean;
  is_trending: boolean;
  is_active: boolean;
  primary_category_id: string | null;
  menuItemCount?: number;
}

const DEFAULT_RESTAURANT_IMAGE =
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&h=400&fit=crop&auto=format";

export default function AdminRestaurantsPage() {
  const [restaurants, setRestaurants] = useState<RestaurantRow[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRestaurant, setEditingRestaurant] = useState<RestaurantRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    cuisine: "",
    delivery_time_display: "25-35 min",
    delivery_fee: "29",
    price_indicator: "₹₹",
    image_url: DEFAULT_RESTAURANT_IMAGE,
    tags: "North Indian, Fast Food",
    offer: "",
    primary_category_id: "",
    is_active: true,
    is_trending: false,
    is_new: false,
  });

  const fetchData = useCallback(async () => {
    try {
      setError(null);

      // 1. Fetch categories
      const { data: catData, error: catErr } = (await (supabase.from("categories") as any)
        .select("id, name, emoji")
        .order("display_order", { ascending: true })) as { data: any[] | null; error: any };
      if (catErr) throw catErr;
      setCategories(catData || []);

      // 2. Fetch restaurants
      const { data: restData, error: restErr } = (await (supabase.from("restaurants") as any)
        .select("*")
        .order("name", { ascending: true })) as { data: any[] | null; error: any };
      if (restErr) throw restErr;

      // 3. Fetch count of menu items for each restaurant
      const { data: menuData, error: menuErr } = (await (supabase.from("menu_items") as any)
        .select("restaurant_id")) as { data: any[] | null; error: any };

      if (menuErr) throw menuErr;

      const countMap: Record<string, number> = {};
      (menuData || []).forEach((m: any) => {
        countMap[m.restaurant_id] = (countMap[m.restaurant_id] || 0) + 1;
      });

      const formatted: RestaurantRow[] = (restData || []).map((r: any) => ({
        id: r.id,
        name: r.name,
        slug: r.slug,
        cuisine: r.cuisine,
        rating: Number(r.rating) || 4.5,
        review_count: Number(r.review_count) || 0,
        delivery_time_display: r.delivery_time_display || "25-35 min",
        delivery_fee: Number(r.delivery_fee) || 0,
        price_indicator: r.price_indicator || "₹₹",
        image_url: r.image_url || DEFAULT_RESTAURANT_IMAGE,
        tags: Array.isArray(r.tags) ? r.tags : [],
        offer: r.offer,
        is_new: Boolean(r.is_new),
        is_trending: Boolean(r.is_trending),
        is_active: Boolean(r.is_active),
        primary_category_id: r.primary_category_id,
        menuItemCount: countMap[r.id] || 0,
      }));

      setRestaurants(formatted);
    } catch (err: unknown) {
      console.error("Error loading restaurants:", err);
      setError(
        err instanceof Error ? err.message : "Failed to load restaurant data from database."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingRestaurant(null);
    setFormError(null);
    setFormData({
      name: "",
      slug: "",
      cuisine: "",
      delivery_time_display: "25-35 min",
      delivery_fee: "29",
      price_indicator: "₹₹",
      image_url: DEFAULT_RESTAURANT_IMAGE,
      tags: "North Indian, Fast Food",
      offer: "",
      primary_category_id: categories[0]?.id || "",
      is_active: true,
      is_trending: false,
      is_new: true,
    });
    setModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (rest: RestaurantRow) => {
    setEditingRestaurant(rest);
    setFormError(null);
    setFormData({
      name: rest.name,
      slug: rest.slug,
      cuisine: rest.cuisine,
      delivery_time_display: rest.delivery_time_display,
      delivery_fee: rest.delivery_fee.toString(),
      price_indicator: rest.price_indicator,
      image_url: rest.image_url,
      tags: rest.tags.join(", "),
      offer: rest.offer || "",
      primary_category_id: rest.primary_category_id || "",
      is_active: rest.is_active,
      is_trending: rest.is_trending,
      is_new: rest.is_new,
    });
    setModalOpen(true);
  };

  // Helper to auto-generate slug
  const handleNameChange = (val: string) => {
    const slugified = val
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-");

    setFormData((prev) => ({
      ...prev,
      name: val,
      slug: editingRestaurant ? prev.slug : slugified,
    }));
  };

  // Toggle Active Status Directly
  const handleToggleActive = async (rest: RestaurantRow) => {
    const nextVal = !rest.is_active;
    // Optimistic UI update
    setRestaurants((prev) =>
      prev.map((r) => (r.id === rest.id ? { ...r, is_active: nextVal } : r))
    );

    try {
      const { error: updErr } = await (supabase.from("restaurants") as any)
        .update({ is_active: nextVal })
        .eq("id", rest.id);

      if (updErr) throw updErr;
    } catch (err) {
      console.error("Failed to toggle restaurant status:", err);
      // Revert on error
      setRestaurants((prev) =>
        prev.map((r) => (r.id === rest.id ? { ...r, is_active: rest.is_active } : r))
      );
      alert("Failed to update restaurant status. Please check permissions.");
    }
  };

  // Save Restaurant (Create or Update)
  const handleSaveRestaurant = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const feeNum = parseFloat(formData.delivery_fee);
    if (!formData.name.trim()) {
      setFormError("Restaurant name is required.");
      return;
    }
    if (!formData.slug.trim()) {
      setFormError("Slug identifier is required.");
      return;
    }
    if (isNaN(feeNum) || feeNum < 0) {
      setFormError("Delivery fee must be a valid non-negative number.");
      return;
    }

    const tagArray = formData.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      if (editingRestaurant) {
        // Update
        const { error: updErr } = await (supabase.from("restaurants") as any)
          .update({
            name: formData.name.trim(),
            slug: formData.slug.trim(),
            cuisine: formData.cuisine.trim(),
            delivery_time_display: formData.delivery_time_display.trim(),
            delivery_fee: feeNum,
            price_indicator: formData.price_indicator,
            image_url: formData.image_url.trim() || DEFAULT_RESTAURANT_IMAGE,
            tags: tagArray,
            offer: formData.offer.trim() || null,
            primary_category_id: formData.primary_category_id || null,
            is_active: formData.is_active,
            is_trending: formData.is_trending,
            is_new: formData.is_new,
          })
          .eq("id", editingRestaurant.id);

        if (updErr) throw updErr;
      } else {
        // Insert new restaurant
        const newId = `r_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const { error: insErr } = await (supabase.from("restaurants") as any).insert({
          id: newId,
          name: formData.name.trim(),
          slug: formData.slug.trim(),
          cuisine: formData.cuisine.trim(),
          delivery_time_display: formData.delivery_time_display.trim(),
          delivery_fee: feeNum,
          price_indicator: formData.price_indicator,
          image_url: formData.image_url.trim() || DEFAULT_RESTAURANT_IMAGE,
          tags: tagArray,
          offer: formData.offer.trim() || null,
          primary_category_id: formData.primary_category_id || null,
          is_active: formData.is_active,
          is_trending: formData.is_trending,
          is_new: formData.is_new,
          rating: 4.5,
          review_count: 0,
        });

        if (insErr) throw insErr;
      }

      setModalOpen(false);
      await fetchData();
    } catch (err: unknown) {
      console.error("Save restaurant error:", err);
      setFormError(
        err instanceof Error ? err.message : "Failed to save restaurant in Supabase."
      );
    } finally {
      setSaving(false);
    }
  };

  // Filter restaurants
  const filteredRestaurants = restaurants.filter((r) => {
    // Search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = r.name.toLowerCase().includes(q);
      const matchCuisine = r.cuisine?.toLowerCase().includes(q);
      const matchTags = r.tags.some((t) => t.toLowerCase().includes(q));
      if (!matchName && !matchCuisine && !matchTags) return false;
    }

    // Status
    if (statusFilter === "active" && !r.is_active) return false;
    if (statusFilter === "inactive" && r.is_active) return false;

    return true;
  });

  // Close modal on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && modalOpen && !saving) {
        setModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen, saving]);

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#202020] tracking-tight">
            Restaurant Management
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Manage partner storefronts, delivery fees, operational status, and dish menus.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => {
              setRefreshing(true);
              fetchData();
            }}
            disabled={refreshing || loading}
            className="flex items-center gap-2 px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-700 hover:border-orange-200 hover:text-[#FF6B35] shadow-sm transition-all disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${refreshing ? "animate-spin text-[#FF6B35]" : ""}`}
            />
            <span>{refreshing ? "Refreshing..." : "Refresh"}</span>
          </button>

          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#FF6B35] text-white rounded-xl text-xs font-bold shadow-md shadow-orange-500/20 hover:bg-[#e85a26] transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Restaurant</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-3 text-red-700 text-sm">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <div className="flex-1 font-medium">{error}</div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] flex flex-col md:flex-row items-stretch md:items-center gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search restaurants by name, cuisine, or tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-xs text-[#202020] placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-[#FF6B35] transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Status Dropdown */}
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-700 py-2.5 px-3 rounded-xl focus:bg-white focus:outline-none focus:border-[#FF6B35] transition-all cursor-pointer"
          >
            <option value="all">All Operational Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Meta Bar */}
      <div className="flex items-center justify-between text-xs text-gray-500 px-1">
        <div>
          Showing <span className="font-bold text-[#202020]">{filteredRestaurants.length}</span> of{" "}
          <span className="font-bold text-[#202020]">{restaurants.length}</span> restaurant outlets
        </div>

        {(searchQuery || statusFilter !== "all") && (
          <button
            onClick={() => {
              setSearchQuery("");
              setStatusFilter("all");
            }}
            className="text-[#FF6B35] font-bold hover:underline"
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Restaurant Grid Cards */}
      {loading ? (
        <div className="p-16 text-center text-gray-400 text-sm flex flex-col items-center justify-center gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-[#FF6B35]" />
          <span>Loading restaurant partners...</span>
        </div>
      ) : filteredRestaurants.length === 0 ? (
        <div className="p-16 text-center text-gray-400 text-sm bg-white rounded-3xl border border-gray-100">
          <Store className="w-10 h-10 mx-auto text-gray-300 mb-2" />
          <div className="font-bold text-gray-600">No restaurants found</div>
          <p className="text-xs text-gray-400 mt-1">
            Try adjusting your search criteria or create a new restaurant.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRestaurants.map((rest) => {
            return (
              <div
                key={rest.id}
                className="bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* Restaurant Image Header */}
                  <div className="relative h-44 w-full bg-gray-100">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={rest.image_url || DEFAULT_RESTAURANT_IMAGE}
                      alt={rest.name}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

                    {/* Active Status Badge */}
                    <button
                      onClick={() => handleToggleActive(rest)}
                      className={`absolute top-3 right-3 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm transition-transform active:scale-95 flex items-center gap-1.5 ${
                        rest.is_active
                          ? "bg-emerald-500 text-white"
                          : "bg-gray-800/80 text-gray-200 backdrop-blur-sm"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          rest.is_active ? "bg-white animate-pulse" : "bg-gray-400"
                        }`}
                      />
                      <span>{rest.is_active ? "Active" : "Closed"}</span>
                    </button>

                    {/* Tags on Image */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white">
                      <div className="flex items-center gap-1.5">
                        <span className="flex items-center gap-1 bg-white/20 backdrop-blur-md px-2 py-0.5 rounded-lg text-xs font-bold">
                          <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                          <span>{rest.rating.toFixed(1)}</span>
                        </span>
                        <span className="text-[11px] text-white/80">
                          ({rest.review_count})
                        </span>
                      </div>

                      <span className="text-xs font-bold bg-[#FF6B35] px-2 py-0.5 rounded-lg">
                        {rest.delivery_time_display}
                      </span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-black text-base text-[#202020] leading-tight">
                          {rest.name}
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {rest.cuisine}
                        </p>
                      </div>

                      <span className="text-xs font-bold text-gray-400">
                        {rest.price_indicator}
                      </span>
                    </div>

                    {/* Offer pill */}
                    {rest.offer && (
                      <div className="inline-flex items-center gap-1 text-[11px] font-bold text-[#FF6B35] bg-orange-50 px-2.5 py-1 rounded-lg">
                        <Tag className="w-3 h-3" />
                        <span>{rest.offer}</span>
                      </div>
                    )}

                    {/* Delivery & Dish Count stats */}
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100 text-xs">
                      <div>
                        <span className="text-gray-400 text-[10px] uppercase font-bold block">
                          Delivery Fee
                        </span>
                        <span className="font-bold text-[#202020]">
                          {rest.delivery_fee === 0 ? "Free Delivery" : `₹${rest.delivery_fee.toFixed(2)}`}
                        </span>
                      </div>

                      <div>
                        <span className="text-gray-400 text-[10px] uppercase font-bold block">
                          Menu Catalog
                        </span>
                        <span className="font-bold text-[#202020]">
                          {rest.menuItemCount} dishes
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card Footer Actions */}
                <div className="p-4 bg-gray-50/70 border-t border-gray-100 flex items-center justify-between gap-2">
                  <Link
                    href={`/admin/menu?restaurantId=${rest.id}`}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-orange-50 hover:bg-orange-100 text-[#FF6B35] font-bold text-xs transition-colors"
                  >
                    <UtensilsCrossed className="w-3.5 h-3.5" />
                    <span>Manage Menu ({rest.menuItemCount})</span>
                  </Link>

                  <button
                    onClick={() => handleOpenEdit(rest)}
                    className="p-2 rounded-xl bg-white border border-gray-200 hover:border-orange-300 text-gray-600 hover:text-[#FF6B35] transition-colors"
                    title="Edit Restaurant Info"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ADD / EDIT RESTAURANT MODAL */}
      {modalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setModalOpen(false);
          }}
          className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-gray-100 animate-scale-in overflow-hidden">
            {/* Header */}
            <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-orange-50/30 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FF6B35] text-white flex items-center justify-center font-bold">
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-[#202020]">
                    {editingRestaurant ? "Edit Restaurant Partner" : "Add New Restaurant"}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Configure operational info, delivery settings, and partner branding
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveRestaurant} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {formError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

              {/* Name & Slug */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Restaurant Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Royal Punjab Dhaba"
                    value={formData.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#202020] focus:outline-none focus:border-[#FF6B35]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Slug Identifier *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="royal-punjab-dhaba"
                    value={formData.slug}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#202020] focus:outline-none focus:border-[#FF6B35]"
                  />
                </div>
              </div>

              {/* Cuisine & Primary Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Cuisine Types *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. North Indian, Biryani, Mughlai"
                    value={formData.cuisine}
                    onChange={(e) =>
                      setFormData({ ...formData, cuisine: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#202020] focus:outline-none focus:border-[#FF6B35]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Primary Category
                  </label>
                  <select
                    value={formData.primary_category_id}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        primary_category_id: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#202020] focus:outline-none focus:border-[#FF6B35]"
                  >
                    <option value="">None / General</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.emoji} {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Delivery Time, Delivery Fee, Price Indicator */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Delivery Time
                  </label>
                  <input
                    type="text"
                    placeholder="25-35 min"
                    value={formData.delivery_time_display}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        delivery_time_display: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#202020] focus:outline-none focus:border-[#FF6B35]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Delivery Fee (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="29"
                    value={formData.delivery_fee}
                    onChange={(e) =>
                      setFormData({ ...formData, delivery_fee: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#202020] focus:outline-none focus:border-[#FF6B35]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Price Indicator
                  </label>
                  <select
                    value={formData.price_indicator}
                    onChange={(e) =>
                      setFormData({ ...formData, price_indicator: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#202020] focus:outline-none focus:border-[#FF6B35]"
                  >
                    <option value="₹">₹ (Budget Friendly)</option>
                    <option value="₹₹">₹₹ (Moderate)</option>
                    <option value="₹₹₹">₹₹₹ (Premium / Fine Dine)</option>
                  </select>
                </div>
              </div>

              {/* Supabase Storage Image Uploader */}
              <ImageUploader
                bucket="restaurant-images"
                currentImageUrl={formData.image_url}
                identifier={formData.slug || formData.name || "restaurant"}
                label="Restaurant Banner / Cover Photo"
                aspectRatio="banner"
                hint="Upload banner to Supabase Storage (restaurant-images) up to 5 MB"
                onImageUploaded={(url) =>
                  setFormData((prev) => ({ ...prev, image_url: url }))
                }
                onImageRemoved={() =>
                  setFormData((prev) => ({ ...prev, image_url: "" }))
                }
              />

              {/* Tags & Offer */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Tags (Comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="Indian, Biryani, Mughlai"
                    value={formData.tags}
                    onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#202020] focus:outline-none focus:border-[#FF6B35]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Promotional Offer (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 50% off up to ₹100"
                    value={formData.offer}
                    onChange={(e) => setFormData({ ...formData, offer: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#202020] focus:outline-none focus:border-[#FF6B35]"
                  />
                </div>
              </div>

              {/* Toggles */}
              <div className="grid grid-cols-3 gap-2 pt-2">
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_active}
                    onChange={(e) =>
                      setFormData({ ...formData, is_active: e.target.checked })
                    }
                    className="rounded text-[#FF6B35] focus:ring-[#FF6B35]"
                  />
                  <span className="text-xs font-semibold text-gray-700">Active</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_trending}
                    onChange={(e) =>
                      setFormData({ ...formData, is_trending: e.target.checked })
                    }
                    className="rounded text-[#FF6B35] focus:ring-[#FF6B35]"
                  />
                  <span className="text-xs font-semibold text-gray-700">Trending</span>
                </label>

                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_new}
                    onChange={(e) =>
                      setFormData({ ...formData, is_new: e.target.checked })
                    }
                    className="rounded text-[#FF6B35] focus:ring-[#FF6B35]"
                  />
                  <span className="text-xs font-semibold text-gray-700">New Spot</span>
                </label>
                </div>
              </div>

              {/* Actions (Sticky Footer) */}
              <div className="p-4 bg-gray-50/90 border-t border-gray-100 flex items-center justify-end gap-2.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-[#FF6B35] hover:bg-[#e85a26] shadow-md shadow-orange-500/20 transition-all flex items-center gap-1.5"
                >
                  {saving ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>{editingRestaurant ? "Update Partner" : "Create Restaurant"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
