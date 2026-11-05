import { supabase } from "@/lib/supabase";
import {
  restaurants as fallbackRestaurants,
  popularDishes as fallbackDishes,
  categories as fallbackCategories,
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
 * Normalizes strings for robust case-insensitive substring searching
 */
function clean(str: string | null | undefined): string {
  return (str || "").toLowerCase().trim();
}

/**
 * Searches across Supabase restaurants, menu_items, and categories tables.
 * If Supabase is unavailable or queries fail, gracefully falls back to local data.
 */
export async function searchCraveCart(rawQuery: string): Promise<SearchResults> {
  const query = rawQuery.trim();
  const qLower = clean(query);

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

  try {
    // Parallel Supabase queries for restaurants, menu_items, and categories
    const [restaurantsRes, dishesRes, categoriesRes] = await Promise.all([
      supabase
        .from("restaurants")
        .select("*")
        .eq("is_active", true)
        .or(`name.ilike.%${query}%,cuisine.ilike.%${query}%`)
        .limit(10),

      supabase
        .from("menu_items")
        .select("*, restaurants(id, name, delivery_time_display, delivery_fee)")
        .eq("is_available", true)
        .or(`name.ilike.%${query}%,description.ilike.%${query}%`)
        .limit(20),

      supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .ilike("name", `%${query}%`)
        .limit(6),
    ]);

    const hasData =
      (!restaurantsRes.error && (restaurantsRes.data?.length || 0) > 0) ||
      (!dishesRes.error && (dishesRes.data?.length || 0) > 0) ||
      (!categoriesRes.error && (categoriesRes.data?.length || 0) > 0);

    if (hasData) {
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
        emoji: row.emoji || "🍽️",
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
    }
  } catch (err) {
    console.warn("Supabase live search encountered error, falling back to local dataset:", err);
  }

  // Graceful Fallback searching local datasets
  const matchedRestaurants = fallbackRestaurants.filter(
    (r) =>
      clean(r.name).includes(qLower) ||
      clean(r.cuisine).includes(qLower) ||
      r.tags.some((t) => clean(t).includes(qLower)) ||
      clean(r.category).includes(qLower)
  );

  const matchedDishes: SearchDishItem[] = fallbackDishes
    .filter(
      (d) =>
        clean(d.name).includes(qLower) ||
        clean(d.description).includes(qLower) ||
        clean(d.restaurantName).includes(qLower) ||
        clean(d.category).includes(qLower)
    )
    .map((d) => ({
      ...d,
      restaurantId: d.restaurantName === "Spice Symphony" ? "r1" : "r2",
    }));

  const matchedCategories = fallbackCategories.filter((c) =>
    clean(c.name).includes(qLower)
  );

  return {
    query,
    restaurants: matchedRestaurants,
    dishes: matchedDishes,
    categories: matchedCategories,
    totalMatches:
      matchedRestaurants.length + matchedDishes.length + matchedCategories.length,
    isFallback: true,
  };
}
