"use client";

import React, { useEffect, useState, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import {
  UtensilsCrossed,
  Plus,
  Search,
  RefreshCw,
  Edit2,
  Trash2,
  Check,
  X,
  Flame,
  ChevronDown,
  Loader2,
  AlertCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import ImageUploader from "@/components/admin/ImageUploader";

interface CategoryOption {
  id: string;
  name: string;
  emoji: string;
}

interface RestaurantOption {
  id: string;
  name: string;
}

interface MenuItemRow {
  id: string;
  restaurant_id: string;
  category_id: string;
  name: string;
  description: string;
  price: number;
  rating: number;
  review_count: number;
  image_url: string;
  is_veg: boolean;
  is_bestseller: boolean;
  is_spicy: boolean;
  is_available: boolean;
  created_at?: string;
  restaurant?: {
    id: string;
    name: string;
  };
  category?: {
    id: string;
    name: string;
    emoji: string;
  };
}

const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&h=350&fit=crop&auto=format";

function MenuContent() {
  const searchParams = useSearchParams();
  const initialRestaurantId = searchParams.get("restaurantId") || "all";

  const [items, setItems] = useState<MenuItemRow[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [restaurants, setRestaurants] = useState<RestaurantOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [restaurantFilter, setRestaurantFilter] = useState(initialRestaurantId);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [availabilityFilter, setAvailabilityFilter] = useState("all");
  const [dietFilter, setDietFilter] = useState("all");

  // Modal State for Add / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItemRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Form Fields
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    restaurant_id: "",
    category_id: "",
    image_url: "",
    is_veg: true,
    is_bestseller: false,
    is_spicy: false,
    is_available: true,
  });

  // Safe Delete Modal State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<MenuItemRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Fetch all menu items, categories, and restaurants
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
        .select("id, name")
        .order("name", { ascending: true })) as { data: any[] | null; error: any };
      if (restErr) throw restErr;
      setRestaurants(restData || []);

      // 3. Fetch menu items with joined restaurant and category
      const { data: itemData, error: itemErr } = (await (supabase.from("menu_items") as any)
        .select(`
          id,
          restaurant_id,
          category_id,
          name,
          description,
          price,
          rating,
          review_count,
          image_url,
          is_veg,
          is_bestseller,
          is_spicy,
          is_available,
          created_at,
          restaurants (
            id,
            name
          ),
          categories (
            id,
            name,
            emoji
          )
        `)
        .order("name", { ascending: true })) as { data: any[] | null; error: any };

      if (itemErr) throw itemErr;

      const formatted: MenuItemRow[] = (itemData || []).map((m: any) => ({
        id: m.id,
        restaurant_id: m.restaurant_id,
        category_id: m.category_id,
        name: m.name,
        description: m.description,
        price: Number(m.price) || 0,
        rating: Number(m.rating) || 4.5,
        review_count: Number(m.review_count) || 0,
        image_url: m.image_url || DEFAULT_IMAGE,
        is_veg: Boolean(m.is_veg),
        is_bestseller: Boolean(m.is_bestseller),
        is_spicy: Boolean(m.is_spicy),
        is_available: Boolean(m.is_available),
        created_at: m.created_at,
        restaurant: m.restaurants,
        category: m.categories,
      }));

      setItems(formatted);
    } catch (err: unknown) {
      console.error("Error loading menu data:", err);
      setError(
        err instanceof Error ? err.message : "Failed to load menu items from database."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    if (initialRestaurantId) {
      setRestaurantFilter(initialRestaurantId);
    }
  }, [initialRestaurantId]);

  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingItem(null);
    setFormError(null);
    setFormData({
      name: "",
      description: "",
      price: "",
      restaurant_id: restaurants[0]?.id || "",
      category_id: categories[0]?.id || "",
      image_url: DEFAULT_IMAGE,
      is_veg: true,
      is_bestseller: false,
      is_spicy: false,
      is_available: true,
    });
    setModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (item: MenuItemRow) => {
    setEditingItem(item);
    setFormError(null);
    setFormData({
      name: item.name,
      description: item.description,
      price: item.price.toString(),
      restaurant_id: item.restaurant_id,
      category_id: item.category_id,
      image_url: item.image_url,
      is_veg: item.is_veg,
      is_bestseller: item.is_bestseller,
      is_spicy: item.is_spicy,
      is_available: item.is_available,
    });
    setModalOpen(true);
  };

  // Save Item (Create or Update)
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const priceNum = parseFloat(formData.price);
    if (!formData.name.trim()) {
      setFormError("Item name is required.");
      return;
    }
    if (isNaN(priceNum) || priceNum <= 0) {
      setFormError("Please enter a valid positive price.");
      return;
    }
    if (!formData.restaurant_id) {
      setFormError("Please select a restaurant.");
      return;
    }
    if (!formData.category_id) {
      setFormError("Please select a category.");
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        // Update existing item
        const { error: updErr } = await (supabase.from("menu_items") as any)
          .update({
            name: formData.name.trim(),
            description: formData.description.trim(),
            price: priceNum,
            restaurant_id: formData.restaurant_id,
            category_id: formData.category_id,
            image_url: formData.image_url.trim() || DEFAULT_IMAGE,
            is_veg: formData.is_veg,
            is_bestseller: formData.is_bestseller,
            is_spicy: formData.is_spicy,
            is_available: formData.is_available,
          })
          .eq("id", editingItem.id);

        if (updErr) throw updErr;
      } else {
        // Create new item
        const newId = `m_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const { error: insErr } = await (supabase.from("menu_items") as any).insert({
          id: newId,
          name: formData.name.trim(),
          description: formData.description.trim(),
          price: priceNum,
          restaurant_id: formData.restaurant_id,
          category_id: formData.category_id,
          image_url: formData.image_url.trim() || DEFAULT_IMAGE,
          is_veg: formData.is_veg,
          is_bestseller: formData.is_bestseller,
          is_spicy: formData.is_spicy,
          is_available: formData.is_available,
          rating: 4.5,
          review_count: 0,
        });

        if (insErr) throw insErr;
      }

      setModalOpen(false);
      await fetchData();
    } catch (err: unknown) {
      console.error("Save menu item error:", err);
      setFormError(
        err instanceof Error ? err.message : "Failed to save menu item in Supabase."
      );
    } finally {
      setSaving(false);
    }
  };

  // Toggle Availability Directly
  const handleToggleAvailability = async (item: MenuItemRow) => {
    const nextVal = !item.is_available;
    // Optimistic UI update
    setItems((prev) =>
      prev.map((m) => (m.id === item.id ? { ...m, is_available: nextVal } : m))
    );

    try {
      const { error: updErr } = await (supabase.from("menu_items") as any)
        .update({ is_available: nextVal })
        .eq("id", item.id);

      if (updErr) {
        throw updErr;
      }
    } catch (err) {
      console.error("Failed to toggle availability:", err);
      // Revert on error
      setItems((prev) =>
        prev.map((m) => (m.id === item.id ? { ...m, is_available: item.is_available } : m))
      );
      alert("Failed to update availability. Please check permissions.");
    }
  };

  // Confirm Safe Delete
  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    setDeleting(true);

    try {
      const { error: delErr } = await (supabase.from("menu_items") as any)
        .delete()
        .eq("id", itemToDelete.id);

      if (delErr) throw delErr;

      setDeleteModalOpen(false);
      setItemToDelete(null);
      await fetchData();
    } catch (err: unknown) {
      console.error("Delete menu item error:", err);
      alert(
        err instanceof Error
          ? err.message
          : "Failed to delete menu item from database."
      );
    } finally {
      setDeleting(false);
    }
  };

  // Close modals on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (modalOpen && !saving) setModalOpen(false);
        if (deleteModalOpen && !deleting) setDeleteModalOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalOpen, deleteModalOpen, saving, deleting]);

  // Filtered Items
  const filteredItems = items.filter((item) => {
    // Search
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = item.name.toLowerCase().includes(q);
      const matchDesc = item.description?.toLowerCase().includes(q);
      if (!matchName && !matchDesc) return false;
    }

    // Restaurant Filter
    if (restaurantFilter !== "all" && item.restaurant_id !== restaurantFilter) {
      return false;
    }

    // Category Filter
    if (categoryFilter !== "all" && item.category_id !== categoryFilter) {
      return false;
    }

    // Availability Filter
    if (availabilityFilter === "available" && !item.is_available) return false;
    if (availabilityFilter === "unavailable" && item.is_available) return false;

    // Diet Filter
    if (dietFilter === "veg" && !item.is_veg) return false;
    if (dietFilter === "nonveg" && item.is_veg) return false;

    return true;
  });

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-[#202020] tracking-tight">
            Menu Item Management
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">
            Create, update prices, toggle availability, and curate restaurant dishes.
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
            <span>Add Menu Item</span>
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
            placeholder="Search food by name, ingredient, or description..."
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

        {/* Filter Dropdowns Grid */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Restaurant Filter */}
          <div className="relative">
            <select
              value={restaurantFilter}
              onChange={(e) => setRestaurantFilter(e.target.value)}
              className="appearance-none bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-700 py-2.5 pl-3 pr-8 rounded-xl focus:bg-white focus:outline-none focus:border-[#FF6B35] transition-all cursor-pointer"
            >
              <option value="all">All Restaurants</option>
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Category Filter */}
          <div className="relative">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="appearance-none bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-700 py-2.5 pl-3 pr-8 rounded-xl focus:bg-white focus:outline-none focus:border-[#FF6B35] transition-all cursor-pointer"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.emoji} {c.name}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Availability Filter */}
          <div className="relative">
            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              className="appearance-none bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-700 py-2.5 pl-3 pr-8 rounded-xl focus:bg-white focus:outline-none focus:border-[#FF6B35] transition-all cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="available">Available Only</option>
              <option value="unavailable">Unavailable Only</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Diet Filter */}
          <div className="relative">
            <select
              value={dietFilter}
              onChange={(e) => setDietFilter(e.target.value)}
              className="appearance-none bg-gray-50 border border-gray-200 text-xs font-semibold text-gray-700 py-2.5 pl-3 pr-8 rounded-xl focus:bg-white focus:outline-none focus:border-[#FF6B35] transition-all cursor-pointer"
            >
              <option value="all">All Diets</option>
              <option value="veg">Vegetarian</option>
              <option value="nonveg">Non-Veg</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Meta Bar */}
      <div className="flex items-center justify-between text-xs text-gray-500 px-1">
        <div>
          Showing <span className="font-bold text-[#202020]">{filteredItems.length}</span> of{" "}
          <span className="font-bold text-[#202020]">{items.length}</span> menu items
        </div>

        {(searchQuery ||
          restaurantFilter !== "all" ||
          categoryFilter !== "all" ||
          availabilityFilter !== "all" ||
          dietFilter !== "all") && (
          <button
            onClick={() => {
              setSearchQuery("");
              setRestaurantFilter("all");
              setCategoryFilter("all");
              setAvailabilityFilter("all");
              setDietFilter("all");
            }}
            className="text-[#FF6B35] font-bold hover:underline"
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Items Table */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.03)] overflow-hidden">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="p-16 text-center text-gray-400 text-sm flex flex-col items-center justify-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin text-[#FF6B35]" />
              <span>Loading menu items catalog...</span>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="p-16 text-center text-gray-400 text-sm">
              <UtensilsCrossed className="w-10 h-10 mx-auto text-gray-300 mb-2" />
              <div className="font-bold text-gray-600">No food items found</div>
              <p className="text-xs text-gray-400 mt-1">
                Try modifying your search or click &quot;Add Menu Item&quot; to create one.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FFF9F3]/60 text-gray-400 uppercase tracking-wider font-bold border-b border-gray-100">
                <tr>
                  <th className="py-4 px-6">Dish</th>
                  <th className="py-4 px-6">Restaurant</th>
                  <th className="py-4 px-6">Category</th>
                  <th className="py-4 px-6">Price</th>
                  <th className="py-4 px-6">Badges</th>
                  <th className="py-4 px-6">Availability</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredItems.map((item) => {
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-orange-50/40 transition-colors font-medium text-gray-700"
                    >
                      {/* Dish Thumbnail & Name */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0 border border-gray-200">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.image_url || DEFAULT_IMAGE}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div>
                            <div className="flex items-center gap-2 font-bold text-sm text-[#202020]">
                              <span>{item.name}</span>
                              <span
                                className={`w-3 h-3 rounded flex items-center justify-center border ${
                                  item.is_veg
                                    ? "border-emerald-600 text-emerald-600"
                                    : "border-rose-600 text-rose-600"
                                }`}
                                title={item.is_veg ? "Vegetarian" : "Non-Vegetarian"}
                              >
                                <span
                                  className={`w-1 h-1 rounded-full ${
                                    item.is_veg ? "bg-emerald-600" : "bg-rose-600"
                                  }`}
                                />
                              </span>
                            </div>
                            <div className="text-[11px] text-gray-400 line-clamp-1 max-w-[220px]">
                              {item.description || "No description provided."}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Restaurant */}
                      <td className="py-4 px-6 font-semibold text-[#202020]">
                        {item.restaurant?.name || "Unknown Restaurant"}
                      </td>

                      {/* Category */}
                      <td className="py-4 px-6">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 font-semibold text-[11px]">
                          <span>{item.category?.emoji}</span>
                          <span>{item.category?.name || "Category"}</span>
                        </span>
                      </td>

                      {/* Price */}
                      <td className="py-4 px-6 font-black text-sm text-[#202020]">
                        ₹{item.price.toFixed(2)}
                      </td>

                      {/* Badges (Veg, Spicy, Bestseller) */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-1 flex-wrap max-w-[140px]">
                          {item.is_bestseller && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                              ★ Bestseller
                            </span>
                          )}
                          {item.is_spicy && (
                            <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold flex items-center gap-0.5">
                              <Flame className="w-2.5 h-2.5" /> Spicy
                            </span>
                          )}
                          {!item.is_bestseller && !item.is_spicy && (
                            <span className="text-gray-300 text-[10px]">Standard</span>
                          )}
                        </div>
                      </td>

                      {/* Availability Switch (Inline Toggle) */}
                      <td className="py-4 px-6">
                        <button
                          onClick={() => handleToggleAvailability(item)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold transition-all ${
                            item.is_available
                              ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                              : "bg-gray-100 text-gray-500 hover:bg-gray-200 border border-gray-200"
                          }`}
                        >
                          <span
                            className={`w-2 h-2 rounded-full ${
                              item.is_available ? "bg-emerald-500 animate-pulse" : "bg-gray-400"
                            }`}
                          />
                          <span>{item.is_available ? "Available" : "Disabled"}</span>
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleOpenEdit(item)}
                            className="p-2 rounded-xl text-gray-600 hover:bg-orange-50 hover:text-[#FF6B35] transition-colors"
                            title="Edit Item Details"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => {
                              setItemToDelete(item);
                              setDeleteModalOpen(true);
                            }}
                            className="p-2 rounded-xl text-gray-400 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                            title="Safely Delete Item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* ADD / EDIT ITEM MODAL */}
      {modalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setModalOpen(false);
          }}
          className="fixed inset-0 z-50 overflow-y-auto bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-3xl max-w-xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-gray-100 animate-scale-in overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-100 flex items-center justify-between bg-orange-50/30 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#FF6B35] text-white flex items-center justify-center font-bold">
                  <UtensilsCrossed className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-[#202020]">
                    {editingItem ? "Edit Menu Item" : "Add New Menu Item"}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {editingItem
                      ? "Update item pricing, details, or dietary preferences"
                      : "Create a new dish for any active restaurant partner"}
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

            {/* Modal Form */}
            <form onSubmit={handleSaveItem} className="flex flex-col flex-1 min-h-0 overflow-hidden">
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {formError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-semibold rounded-xl flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

              {/* Dish Name */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Dish Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Butter Chicken Delight"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#202020] focus:outline-none focus:border-[#FF6B35]"
                />
              </div>

              {/* Restaurant & Category 2-Column */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Restaurant *
                  </label>
                  <select
                    required
                    value={formData.restaurant_id}
                    onChange={(e) =>
                      setFormData({ ...formData, restaurant_id: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#202020] focus:outline-none focus:border-[#FF6B35]"
                  >
                    <option value="">Select Restaurant</option>
                    {restaurants.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Category *
                  </label>
                  <select
                    required
                    value={formData.category_id}
                    onChange={(e) =>
                      setFormData({ ...formData, category_id: e.target.value })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#202020] focus:outline-none focus:border-[#FF6B35]"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.emoji} {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Price */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Price in ₹ (INR) *
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="1"
                  required
                  placeholder="e.g. 299"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#202020] focus:outline-none focus:border-[#FF6B35]"
                />
              </div>

              {/* Supabase Storage Image Uploader */}
              <ImageUploader
                bucket="food-images"
                currentImageUrl={formData.image_url}
                identifier={formData.name || "dish"}
                label="Dish / Food Item Photo"
                aspectRatio="dish"
                hint="Upload dish photo to Supabase Storage (food-images) up to 5 MB"
                onImageUploaded={(url) =>
                  setFormData((prev) => ({ ...prev, image_url: url }))
                }
                onImageRemoved={() =>
                  setFormData((prev) => ({ ...prev, image_url: "" }))
                }
              />

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Rich flavors, marinated cottage cheese, slow cooked in creamy spiced gravy..."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="w-full p-3 rounded-xl border border-gray-200 text-xs text-[#202020] focus:outline-none focus:border-[#FF6B35] resize-none"
                />
              </div>

              {/* Toggles Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
                {/* Is Veg */}
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_veg}
                    onChange={(e) =>
                      setFormData({ ...formData, is_veg: e.target.checked })
                    }
                    className="rounded text-[#FF6B35] focus:ring-[#FF6B35]"
                  />
                  <span className="text-xs font-semibold text-gray-700">Veg Dish</span>
                </label>

                {/* Is Bestseller */}
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_bestseller}
                    onChange={(e) =>
                      setFormData({ ...formData, is_bestseller: e.target.checked })
                    }
                    className="rounded text-[#FF6B35] focus:ring-[#FF6B35]"
                  />
                  <span className="text-xs font-semibold text-gray-700">Bestseller</span>
                </label>

                {/* Is Spicy */}
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_spicy}
                    onChange={(e) =>
                      setFormData({ ...formData, is_spicy: e.target.checked })
                    }
                    className="rounded text-[#FF6B35] focus:ring-[#FF6B35]"
                  />
                  <span className="text-xs font-semibold text-gray-700">Spicy</span>
                </label>

                {/* Is Available */}
                <label className="flex items-center gap-2 p-2.5 rounded-xl border border-gray-200 hover:bg-gray-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_available}
                    onChange={(e) =>
                      setFormData({ ...formData, is_available: e.target.checked })
                    }
                    className="rounded text-[#FF6B35] focus:ring-[#FF6B35]"
                  />
                  <span className="text-xs font-semibold text-gray-700">Available</span>
                </label>
                </div>
              </div>

              {/* Modal Actions (Sticky Footer) */}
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
                  <span>{editingItem ? "Update Item" : "Create Dish"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SAFE DELETE CONFIRMATION MODAL */}
      {deleteModalOpen && itemToDelete && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-rose-100 animate-scale-in">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center">
              <h3 className="text-lg font-black text-[#202020]">
                Delete &quot;{itemToDelete.name}&quot;?
              </h3>
              <p className="text-xs text-gray-500 mt-2 leading-relaxed">
                This item will be permanently removed from restaurant menus and future orders.
              </p>
              <div className="mt-3 p-3 bg-amber-50 border border-amber-200/60 rounded-xl text-left text-[11px] text-amber-900 leading-normal">
                <span className="font-bold">Historical Safety Guarantee: </span>
                Because order items store a permanent historical snapshot of past orders,
                deleting this item will <strong>not break or alter past customer receipts</strong>.
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                onClick={() => setDeleteModalOpen(false)}
                disabled={deleting}
                className="py-2.5 rounded-xl text-xs font-bold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                Keep Item
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-md shadow-rose-600/20 transition-all flex items-center justify-center gap-1.5"
              >
                {deleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Confirm Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminMenuPage() {
  return (
    <Suspense
      fallback={
        <div className="p-16 text-center text-gray-400 text-sm flex flex-col items-center justify-center gap-2">
          <Loader2 className="w-6 h-6 animate-spin text-[#FF6B35]" />
          <span>Loading menu management...</span>
        </div>
      }
    >
      <MenuContent />
    </Suspense>
  );
}
