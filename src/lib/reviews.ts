import { supabase } from "@/lib/supabase";

export interface RestaurantReviewRow {
  id: string;
  user_id: string;
  restaurant_id: string;
  order_id: string;
  rating: number;
  review_text: string | null;
  customer_name?: string | null;
  customer_avatar_url?: string | null;
  is_hidden: boolean;
  moderation_reason: string | null;
  moderated_by: string | null;
  moderated_at: string | null;
  created_at: string;
  updated_at: string;
  profiles?: {
    full_name: string | null;
    avatar_url: string | null;
    email?: string;
  } | null;
  orders?: {
    order_number?: string;
  } | null;
  restaurants?: {
    name?: string;
    image_url?: string;
  } | null;
}

export interface MenuItemReviewRow {
  id: string;
  user_id: string;
  order_id: string;
  menu_item_id: string;
  rating: number;
  review_text: string | null;
  customer_name?: string | null;
  customer_avatar_url?: string | null;
  is_hidden: boolean;
  moderation_reason: string | null;
  moderated_by: string | null;
  moderated_at: string | null;
  created_at: string;
  updated_at: string;
  profiles?: {
    full_name: string | null;
    avatar_url: string | null;
    email?: string;
  } | null;
  orders?: {
    order_number?: string;
  } | null;
  menu_items?: {
    name?: string;
    image_url?: string;
    restaurant_id?: string;
  } | null;
}

export interface RatingDistribution {
  1: number;
  2: number;
  3: number;
  4: number;
  5: number;
}

export interface RestaurantReviewStats {
  totalCount: number;
  averageRating: number;
  distribution: RatingDistribution;
  distributionPercentages: RatingDistribution;
}

/**
 * Helper to extract descriptive error messages from Supabase/Postgrest errors.
 */
export function parseSupabaseError(err: unknown, defaultMessage: string): string {
  if (!err) return defaultMessage;
  if (typeof err === "string") return err;

  const anyErr = err as any;
  const rawMsg =
    anyErr.message ||
    anyErr.details ||
    anyErr.hint ||
    (err instanceof Error ? err.message : "");
  const code = anyErr.code || "";

  if (
    code === "PGRST202" ||
    code === "PGRST205" ||
    code === "42P01" ||
    code === "42883" ||
    rawMsg.includes("Could not find the function") ||
    rawMsg.includes("Could not find the table") ||
    rawMsg.includes("schema cache") ||
    rawMsg.includes("does not exist")
  ) {
    return "Database setup required: Please run supabase/migrations/20261105040000_reviews_and_ratings.sql in your Supabase SQL Editor to enable reviews.";
  }

  return rawMsg || defaultMessage;
}

/**
 * Fetch visible reviews for a given restaurant along with aggregated rating statistics.
 */
export async function fetchRestaurantReviews(restaurantId: string): Promise<{
  reviews: RestaurantReviewRow[];
  stats: RestaurantReviewStats;
}> {
  try {
    const { data, error } = await (supabase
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
        created_at,
        updated_at
      `)
      .eq("restaurant_id", restaurantId)
      .eq("is_hidden", false)
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("Notice fetching restaurant reviews:", error.message);
      return {
        reviews: [],
        stats: {
          totalCount: 0,
          averageRating: 4.5,
          distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
          distributionPercentages: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        },
      };
    }

    const reviews: RestaurantReviewRow[] = (data || []).map((row: any) => ({
      ...row,
      rating: Number(row.rating) || 5,
      profiles: {
        full_name: row.customer_name || "CraveCart Diner",
        avatar_url: row.customer_avatar_url || null,
      },
    }));

    const totalCount = reviews.length;
    const distribution: RatingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let ratingSum = 0;

    reviews.forEach((r) => {
      const star = Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
      distribution[star] = (distribution[star] || 0) + 1;
      ratingSum += r.rating;
    });

    const averageRating = totalCount > 0 ? Math.round((ratingSum / totalCount) * 10) / 10 : 4.5;

    const distributionPercentages: RatingDistribution = {
      1: totalCount > 0 ? Math.round((distribution[1] / totalCount) * 100) : 0,
      2: totalCount > 0 ? Math.round((distribution[2] / totalCount) * 100) : 0,
      3: totalCount > 0 ? Math.round((distribution[3] / totalCount) * 100) : 0,
      4: totalCount > 0 ? Math.round((distribution[4] / totalCount) * 100) : 0,
      5: totalCount > 0 ? Math.round((distribution[5] / totalCount) * 100) : 0,
    };

    return {
      reviews,
      stats: {
        totalCount,
        averageRating,
        distribution,
        distributionPercentages,
      },
    };
  } catch (err) {
    console.warn("Failed to fetch restaurant reviews:", err);
    return {
      reviews: [],
      stats: {
        totalCount: 0,
        averageRating: 4.5,
        distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        distributionPercentages: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      },
    };
  }
}

/**
 * Fetch visible reviews for a food item.
 */
export async function fetchMenuItemReviews(menuItemId: string): Promise<MenuItemReviewRow[]> {
  try {
    const { data, error } = await (supabase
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
        created_at,
        updated_at
      `)
      .eq("menu_item_id", menuItemId)
      .eq("is_hidden", false)
      .order("created_at", { ascending: false });

    if (error) {
      console.warn("Notice fetching menu item reviews:", error.message);
      return [];
    }

    return (data || []).map((row: any) => ({
      ...row,
      rating: Number(row.rating) || 5,
      profiles: {
        full_name: row.customer_name || "CraveCart Diner",
        avatar_url: row.customer_avatar_url || null,
      },
    }));
  } catch (err) {
    console.warn("Failed to fetch menu item reviews:", err);
    return [];
  }
}

/**
 * Fetch existing reviews for a specific delivered order so the customer can view, edit, or delete them.
 */
export async function fetchOrderReviews(orderId: string): Promise<{
  restaurantReview: RestaurantReviewRow | null;
  itemReviews: Record<string, MenuItemReviewRow>;
}> {
  try {
    const [restRes, itemsRes] = await Promise.all([
      (supabase.from("restaurant_reviews") as any)
        .select("*")
        .eq("order_id", orderId)
        .maybeSingle(),
      (supabase.from("menu_item_reviews") as any)
        .select("*")
        .eq("order_id", orderId),
    ]);

    const restaurantReview: RestaurantReviewRow | null = restRes.data || null;

    const itemReviews: Record<string, MenuItemReviewRow> = {};
    (itemsRes.data || []).forEach((row: any) => {
      if (row.menu_item_id) {
        itemReviews[row.menu_item_id] = row;
      }
      if (row.id) {
        itemReviews[row.id] = row;
      }
    });

    return { restaurantReview, itemReviews };
  } catch (err) {
    console.warn("Failed to fetch order reviews status:", err);
    return { restaurantReview: null, itemReviews: {} };
  }
}

/**
 * Submit or update a restaurant review via hardened PostgreSQL RPC.
 */
export async function submitRestaurantReview(
  orderId: string,
  rating: number,
  reviewText?: string | null
): Promise<{ success: boolean; message: string }> {
  try {
    const cleanText = reviewText?.trim() || null;
    const { data, error } = await (supabase.rpc as any)("submit_restaurant_review", {
      p_order_id: orderId,
      p_rating: rating,
      p_review_text: cleanText,
    });

    if (error) throw error;
    return { success: true, message: data?.message || "Review submitted successfully!" };
  } catch (err: unknown) {
    const msg = parseSupabaseError(err, "Failed to submit review.");
    console.error("Failed to submit restaurant review:", msg, err);
    throw new Error(msg);
  }
}

/**
 * Delete a restaurant review.
 */
export async function deleteRestaurantReview(reviewId: string): Promise<boolean> {
  try {
    const { error } = await (supabase.rpc as any)("delete_restaurant_review", {
      p_review_id: reviewId,
    });

    if (error) throw error;
    return true;
  } catch (err: unknown) {
    const msg = parseSupabaseError(err, "Failed to delete review.");
    console.error("Failed to delete restaurant review:", msg, err);
    throw new Error(msg);
  }
}

/**
 * Submit or update a food item review via hardened PostgreSQL RPC.
 */
export async function submitMenuItemReview(
  orderId: string,
  menuItemId: string,
  rating: number,
  reviewText?: string | null
): Promise<{ success: boolean; message: string }> {
  try {
    const cleanText = reviewText?.trim() || null;
    const { data, error } = await (supabase.rpc as any)("submit_menu_item_review", {
      p_order_id: orderId,
      p_menu_item_id: menuItemId,
      p_rating: rating,
      p_review_text: cleanText,
    });

    if (error) throw error;
    return { success: true, message: data?.message || "Item review submitted successfully!" };
  } catch (err: unknown) {
    const msg = parseSupabaseError(err, "Failed to submit item review.");
    console.error("Failed to submit menu item review:", msg, err);
    throw new Error(msg);
  }
}

/**
 * Delete a food item review.
 */
export async function deleteMenuItemReview(reviewId: string): Promise<boolean> {
  try {
    const { error } = await (supabase.rpc as any)("delete_menu_item_review", {
      p_review_id: reviewId,
    });

    if (error) throw error;
    return true;
  } catch (err: unknown) {
    const msg = parseSupabaseError(err, "Failed to delete item review.");
    console.error("Failed to delete menu item review:", msg, err);
    throw new Error(msg);
  }
}

/**
 * Moderate a review (Admin only).
 */
export async function moderateReview(
  reviewType: "restaurant" | "menu_item",
  reviewId: string,
  isHidden: boolean,
  moderationReason?: string | null
): Promise<{ success: boolean; message: string }> {
  try {
    const { data, error } = await (supabase.rpc as any)("moderate_review", {
      p_review_type: reviewType,
      p_review_id: reviewId,
      p_is_hidden: isHidden,
      p_moderation_reason: moderationReason?.trim() || null,
    });

    if (error) throw error;
    return { success: true, message: data?.message || "Review moderation state updated." };
  } catch (err: unknown) {
    const msg = parseSupabaseError(err, "Failed to moderate review.");
    console.error("Failed to moderate review:", msg, err);
    throw new Error(msg);
  }
}
