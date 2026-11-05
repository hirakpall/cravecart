import { supabase } from "@/lib/supabase";
import {
  type Restaurant,
  type Dish,
  type Category,
} from "@/lib/data";

export interface SearchDishItem extends Dish {
  restaurantId?: string;
  categoryName?: string;
}

export interface SearchResults {
  query: string;
  restaurants: Restaurant[];
  dishes: SearchDishItem[];
  categories: Category[];
  totalMatches: number;
  isFallback: boolean;
}

/**
 * Searches across Supabase restaurants, menu_items, and categories tables.
 * Returns only real database matches. Does not inject fake or mock results.
 */
export async function searchCraveCart(rawQuery: string): Promise<SearchResults> {
  const query = (rawQuery || "").trim();

  if (!query) {
    return {
      query: "",
      restaurants: [],
      dishes: [],
      categories: [],
      totalMatches: 0,
      isFallback: false,
    };
  }

  // Sanitize the query to prevent PostgREST syntax errors in .or() filters
  const sanitized = query
    .replace(/[%(),"\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!sanitized) {
    return {
      query,
      restaurants: [],
      dishes: [],
      categories: [],
      totalMatches: 0,
      isFallback: false,
    };
  }

  try {
    // Parallel Supabase queries for restaurants, menu_items, and categories
    const [restaurantsRes, dishesRes, categoriesRes] = await Promise.all([
      supabase
        .from("restaurants")
        .select("*")
        .eq("is_active", true)
        .or(`name.ilike.%${sanitized}%,cuisine.ilike.%${sanitized}%`)
        .limit(12),

      supabase
        .from("menu_items")
        .select("*, restaurants(id, name, delivery_time_display, delivery_fee)")
        .eq("is_available", true)
        .or(`name.ilike.%${sanitized}%,description.ilike.%${sanitized}%`)
        .limit(24),

      supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .ilike("name", `%${sanitized}%`)
        .limit(6),
    ]);

    if (restaurantsRes.error) {
      console.error("Supabase search restaurants error:", restaurantsRes.error);
    }
    if (dishesRes.error) {
      console.error("Supabase search dishes error:", dishesRes.error);
    }
    if (categoriesRes.error) {
      console.error("Supabase search categories error:", categoriesRes.error);
    }

    const restaurants: Restaurant[] = (restaurantsRes.data || []).map((row: any) => ({
      id: row.id,
      name: row.name,
      cuisine: row.cuisine,
      rating: Number(row.rating) || 4.5,
      reviewCount: Number(row.review_count) || 100,
      deliveryTime: row.delivery_time_display || "25-30 min",
      deliveryFee: Number(row.delivery_fee) || 0,
      priceIndicator: row.price_indicator || "₹₹",
      imageUrl: row.image_url || "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=500",
      tags: Array.isArray(row.tags) ? row.tags : [],
      offer: row.offer || undefined,
      isNew: Boolean(row.is_new),
      isTrending: Boolean(row.is_trending),
      category: row.primary_category_id || undefined,
    }));

    const dishes: SearchDishItem[] = (dishesRes.data || []).map((row: any) => ({
      id: row.id,
      restaurantId: row.restaurant_id,
      name: row.name,
      description: row.description || "",
      price: Number(row.price) || 0,
      rating: Number(row.rating) || 4.5,
      reviewCount: Number(row.review_count) || 50,
      imageUrl: row.image_url || "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500",
      category: row.category_id || "",
      restaurantName: row.restaurants?.name || "Partner Restaurant",
      isVeg: Boolean(row.is_veg),
      isBestseller: Boolean(row.is_bestseller),
      isSpicy: Boolean(row.is_spicy),
    }));

    const categories: Category[] = (categoriesRes.data || []).map((row: any) => ({
      id: row.id,
      name: row.name,
      emoji: row.emoji || "",
      imageUrl: row.image_url || "",
      color: row.color || "#FF6B35",
    }));

    return {
      query,
      restaurants,
      dishes,
      categories,
      totalMatches: restaurants.length + dishes.length + categories.length,
      isFallback: false,
    };
  } catch (err) {
    console.error("Live search encountered error querying Supabase:", err);
    return {
      query,
      restaurants: [],
      dishes: [],
      categories: [],
      totalMatches: 0,
      isFallback: false,
    };
  }
}
