import { createClient } from "@/lib/supabase-server";
import type { Database } from "@/types/database.types";
import {
  categories as fallbackCategories,
  restaurants as fallbackRestaurants,
  popularDishes as fallbackDishes,
  type Category,
  type Restaurant,
  type Dish,
} from "@/lib/data";

type CategoryRow = Database["public"]["Tables"]["categories"]["Row"];
type RestaurantRow = Database["public"]["Tables"]["restaurants"]["Row"];
type MenuItemWithRestaurantRow = Database["public"]["Tables"]["menu_items"]["Row"] & {
  restaurants?: { name?: string | null } | null;
};

export interface HomepageData {
  categories: Category[];
  restaurants: Restaurant[];
  dishes: (Dish & { restaurantId?: string })[];
  isFallback: boolean;
  dataSource: {
    categories: "supabase" | "fallback";
    restaurants: "supabase" | "fallback";
    dishes: "supabase" | "fallback";
  };
}

/**
 * Fetches active categories, active restaurants, and available menu items
 * from Supabase using the server-side client. If any query fails or returns
 * empty results, it gracefully falls back to mock data from @/lib/data.
 */
export async function getHomepageData(): Promise<HomepageData> {
  const result: HomepageData = {
    categories: fallbackCategories,
    restaurants: fallbackRestaurants,
    dishes: fallbackDishes,
    isFallback: false,
    dataSource: {
      categories: "fallback",
      restaurants: "fallback",
      dishes: "fallback",
    },
  };

  try {
    const supabase = await createClient();

    // Fetch active categories, active restaurants, and available menu items in parallel
    const [catResponse, restResponse, itemResponse] = await Promise.all([
      supabase
        .from("categories")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true }) as unknown as Promise<{
        data: CategoryRow[] | null;
        error: { message: string } | null;
      }>,

      supabase
        .from("restaurants")
        .select("*")
        .eq("is_active", true)
        .order("rating", { ascending: false }) as unknown as Promise<{
        data: RestaurantRow[] | null;
        error: { message: string } | null;
      }>,

      supabase
        .from("menu_items")
        .select("*, restaurants(name)")
        .eq("is_available", true)
        .order("rating", { ascending: false }) as unknown as Promise<{
        data: MenuItemWithRestaurantRow[] | null;
        error: { message: string } | null;
      }>,
    ]);

    // 1. Process Categories
    if (!catResponse.error && catResponse.data && catResponse.data.length > 0) {
      result.categories = catResponse.data.map((row) => ({
        id: row.id,
        name: row.name,
        emoji: row.emoji,
        imageUrl: row.image_url,
        color: row.color,
      }));
      result.dataSource.categories = "supabase";
    } else {
      if (catResponse.error) {
        console.warn(
          "CraveCart: Supabase categories query returned error, using fallback:",
          catResponse.error.message
        );
      }
      result.isFallback = true;
    }

    // 2. Process Restaurants
    if (!restResponse.error && restResponse.data && restResponse.data.length > 0) {
      result.restaurants = restResponse.data.map((row) => ({
        id: row.id,
        name: row.name,
        cuisine: row.cuisine,
        rating: Number(row.rating) || 4.5,
        reviewCount: row.review_count || 0,
        deliveryTime: row.delivery_time_display || "25-35 mins",
        deliveryFee: Number(row.delivery_fee) || 0,
        priceIndicator: row.price_indicator || "₹₹",
        imageUrl: row.image_url,
        tags: Array.isArray(row.tags) ? row.tags : [],
        offer: row.offer ?? undefined,
        isNew: Boolean(row.is_new),
        isTrending: Boolean(row.is_trending),
        category: row.primary_category_id || "",
      }));
      result.dataSource.restaurants = "supabase";
    } else {
      if (restResponse.error) {
        console.warn(
          "CraveCart: Supabase restaurants query returned error, using fallback:",
          restResponse.error.message
        );
      }
      result.isFallback = true;
    }

    // 3. Process Menu Items (Dishes)
    if (!itemResponse.error && itemResponse.data && itemResponse.data.length > 0) {
      result.dishes = itemResponse.data.map((row) => {
        // Resolve joined restaurant name safely
        const restaurantName =
          row.restaurants && typeof row.restaurants === "object" && row.restaurants.name
            ? String(row.restaurants.name)
            : "CraveCart Kitchen";

        return {
          id: row.id,
          name: row.name,
          description: row.description,
          price: Number(row.price) || 0,
          rating: Number(row.rating) || 4.5,
          reviewCount: row.review_count || 0,
          imageUrl: row.image_url,
          category: row.category_id,
          restaurantName,
          restaurantId: row.restaurant_id,
          isVeg: Boolean(row.is_veg),
          isBestseller: Boolean(row.is_bestseller),
          isSpicy: Boolean(row.is_spicy),
        };
      });
      result.dataSource.dishes = "supabase";
    } else {
      if (itemResponse.error) {
        console.warn(
          "CraveCart: Supabase menu_items query returned error, using fallback:",
          itemResponse.error.message
        );
      }
      result.isFallback = true;
    }
  } catch (err: unknown) {
    console.error(
      "CraveCart: Failed to initialize Supabase server client or fetch homepage data, using full mock fallback:",
      err
    );
    result.isFallback = true;
  }

  return result;
}
