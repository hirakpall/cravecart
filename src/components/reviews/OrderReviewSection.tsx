"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Star,
  CheckCircle2,
  Trash2,
  Edit2,
  Loader2,
  AlertCircle,
  Sparkles,
  UtensilsCrossed,
  Store,
  MessageSquare,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import StarRatingInput from "./StarRatingInput";
import {
  fetchOrderReviews,
  submitRestaurantReview,
  deleteRestaurantReview,
  submitMenuItemReview,
  deleteMenuItemReview,
  parseSupabaseError,
  type RestaurantReviewRow,
  type MenuItemReviewRow,
} from "@/lib/reviews";

interface OrderReviewSectionProps {
  orderId: string;
  restaurantId: string;
  restaurantName: string;
  orderStatus: string;
  orderItems: Array<{
    id: string;
    name: string;
    price: number;
    quantity: number;
    is_veg: boolean;
    menu_item_id?: string | null;
  }>;
}

export default function OrderReviewSection({
  orderId,
  restaurantId,
  restaurantName,
  orderStatus,
  orderItems,
}: OrderReviewSectionProps) {
  // Only delivered orders are eligible for reviews
  if (orderStatus !== "delivered") {
    return null;
  }

  const [loading, setLoading] = useState(true);
  const [existingRestReview, setExistingRestReview] = useState<RestaurantReviewRow | null>(null);
  const [existingItemReviews, setExistingItemReviews] = useState<Record<string, MenuItemReviewRow>>({});

  // Restaurant review form state
  const [restRating, setRestRating] = useState<number>(5);
  const [restReviewText, setRestReviewText] = useState<string>("");
  const [isEditingRest, setIsEditingRest] = useState<boolean>(false);
  const [submittingRest, setSubmittingRest] = useState<boolean>(false);
  const [deletingRest, setDeletingRest] = useState<boolean>(false);
  const [restSuccessMsg, setRestSuccessMsg] = useState<string | null>(null);
  const [restErrorMsg, setRestErrorMsg] = useState<string | null>(null);

  // Item reviews state (keyed by item identifier / menu_item_id)
  const [itemRatings, setItemRatings] = useState<Record<string, number>>({});
  const [itemTexts, setItemTexts] = useState<Record<string, string>>({});
  const [submittingItems, setSubmittingItems] = useState<Record<string, boolean>>({});
  const [deletingItems, setDeletingItems] = useState<Record<string, boolean>>({});
  const [itemSuccessMsgs, setItemSuccessMsgs] = useState<Record<string, string>>({});
  const [itemErrorMsgs, setItemErrorMsgs] = useState<Record<string, string>>({});
  const [editingItemIds, setEditingItemIds] = useState<Record<string, boolean>>({});

  const loadExistingReviews = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchOrderReviews(orderId);
      setExistingRestReview(res.restaurantReview);
      setExistingItemReviews(res.itemReviews);

      if (res.restaurantReview) {
        setRestRating(res.restaurantReview.rating);
        setRestReviewText(res.restaurantReview.review_text || "");
        setIsEditingRest(false);
      } else {
        setIsEditingRest(true);
      }

      // Initialize item reviews
      const initialRatings: Record<string, number> = {};
      const initialTexts: Record<string, string> = {};
      const initialEditing: Record<string, boolean> = {};

      orderItems.forEach((item) => {
        const key = item.menu_item_id || item.id;
        const rev =
          (item.menu_item_id ? res.itemReviews[item.menu_item_id] : null) ||
          res.itemReviews[item.id];
        if (rev) {
          initialRatings[key] = rev.rating;
          initialTexts[key] = rev.review_text || "";
          initialEditing[key] = false;
        } else {
          initialRatings[key] = 5;
          initialTexts[key] = "";
          initialEditing[key] = true;
        }
      });

      setItemRatings(initialRatings);
      setItemTexts(initialTexts);
      setEditingItemIds(initialEditing);
    } catch (err) {
      console.warn("Failed to load order reviews:", err);
    } finally {
      setLoading(false);
    }
  }, [orderId, orderItems]);

  useEffect(() => {
    loadExistingReviews();
  }, [loadExistingReviews]);

  // Handle Restaurant Review Submit
  const handleRestaurantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSubmittingRest(true);
      setRestErrorMsg(null);
      setRestSuccessMsg(null);

      await submitRestaurantReview(orderId, restRating, restReviewText);
      setRestSuccessMsg("Thank you! Your restaurant review has been submitted.");
      await loadExistingReviews();
      setTimeout(() => setRestSuccessMsg(null), 3500);
    } catch (err: unknown) {
      const msg = parseSupabaseError(err, "Failed to submit review.");
      setRestErrorMsg(msg);
    } finally {
      setSubmittingRest(false);
    }
  };

  // Handle Restaurant Review Delete
  const handleRestaurantDelete = async () => {
    if (!existingRestReview) return;
    if (!confirm("Are you sure you want to delete your restaurant review?")) return;

    try {
      setDeletingRest(true);
      setRestErrorMsg(null);
      await deleteRestaurantReview(existingRestReview.id);
      setRestSuccessMsg("Restaurant review deleted.");
      setRestRating(5);
      setRestReviewText("");
      await loadExistingReviews();
      setTimeout(() => setRestSuccessMsg(null), 3000);
    } catch (err: unknown) {
      const msg = parseSupabaseError(err, "Failed to delete review.");
      setRestErrorMsg(msg);
    } finally {
      setDeletingRest(false);
    }
  };

  // Handle Menu Item Review Submit
  const handleItemSubmit = async (itemKey: string, menuItemId: string) => {
    try {
      setSubmittingItems((prev) => ({ ...prev, [itemKey]: true }));
      setItemErrorMsgs((prev) => ({ ...prev, [itemKey]: "" }));
      setItemSuccessMsgs((prev) => ({ ...prev, [itemKey]: "" }));

      const rating = itemRatings[itemKey] || 5;
      const text = itemTexts[itemKey] || "";

      await submitMenuItemReview(orderId, menuItemId, rating, text);
      setItemSuccessMsgs((prev) => ({ ...prev, [itemKey]: "Item feedback saved!" }));
      await loadExistingReviews();
      setTimeout(() => {
        setItemSuccessMsgs((prev) => ({ ...prev, [itemKey]: "" }));
      }, 3500);
    } catch (err: unknown) {
      const msg = parseSupabaseError(err, "Failed to save item feedback.");
      setItemErrorMsgs((prev) => ({ ...prev, [itemKey]: msg }));
    } finally {
      setSubmittingItems((prev) => ({ ...prev, [itemKey]: false }));
    }
  };

  // Handle Menu Item Review Delete
  const handleItemDelete = async (itemKey: string, reviewId: string) => {
    if (!confirm("Are you sure you want to delete this food review?")) return;

    try {
      setDeletingItems((prev) => ({ ...prev, [itemKey]: true }));
      await deleteMenuItemReview(reviewId);
      setItemSuccessMsgs((prev) => ({ ...prev, [itemKey]: "Item review removed." }));
      await loadExistingReviews();
      setTimeout(() => {
        setItemSuccessMsgs((prev) => ({ ...prev, [itemKey]: "" }));
      }, 3000);
    } catch (err: unknown) {
      const msg = parseSupabaseError(err, "Failed to delete item review.");
      setItemErrorMsgs((prev) => ({ ...prev, [itemKey]: msg }));
    } finally {
      setDeletingItems((prev) => ({ ...prev, [itemKey]: false }));
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-[28px] p-6 sm:p-8 border border-[#F0E4D8] shadow-premium flex items-center justify-center gap-2 text-gray-400 py-10">
        <Loader2 className="w-5 h-5 animate-spin text-[#FF6B35]" />
        <span className="text-xs font-bold">Checking review eligibility...</span>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[28px] p-6 sm:p-8 border border-[#F0E4D8] shadow-premium space-y-8">
      {/* Section Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[#F5EBE1]">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-[#FF6B35] text-xs font-black uppercase tracking-wider mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            Verified Order Delivered
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#202020] tracking-tight">
            Rate &amp; Review Your Meal
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Help other foodies and support local culinary partners with your genuine feedback
          </p>
        </div>
      </div>

      {/* =============================================================== */}
      {/* 1. RESTAURANT REVIEW CARD                                       */}
      {/* =============================================================== */}
      <div className="bg-gradient-to-br from-[#FFF9F3] to-white rounded-2xl p-5 sm:p-6 border border-orange-200/80 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-100/80 text-[#FF6B35] flex items-center justify-center font-black shadow-xs">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-[#202020]">
                How was your experience with {restaurantName}?
              </h3>
              <p className="text-xs text-gray-500">Packaging, food temperature, and quality</p>
            </div>
          </div>

          {existingRestReview && !isEditingRest && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditingRest(true)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-[#FF6B35] hover:bg-orange-50 transition-colors"
                title="Edit review"
              >
                <Edit2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleRestaurantDelete}
                disabled={deletingRest}
                className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50"
                title="Delete review"
              >
                {deletingRest ? (
                  <Loader2 className="w-4 h-4 animate-spin text-rose-500" />
                ) : (
                  <Trash2 className="w-4 h-4" />
                )}
              </button>
            </div>
          )}
        </div>

        {restSuccessMsg && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{restSuccessMsg}</span>
          </div>
        )}

        {restErrorMsg && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            <span>{restErrorMsg}</span>
          </div>
        )}

        {/* Existing Published Review Card View */}
        {existingRestReview && !isEditingRest ? (
          <div className="p-4 bg-white rounded-xl border border-orange-100 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= existingRestReview.rating
                        ? "fill-[#FF6B35] text-[#FF6B35]"
                        : "text-gray-200"
                    }`}
                  />
                ))}
                <span className="text-xs font-black text-[#FF6B35] ml-1.5">
                  {existingRestReview.rating} / 5 Stars
                </span>
              </div>
              <span className="text-[11px] text-gray-400 font-medium">
                Submitted on {new Date(existingRestReview.created_at).toLocaleDateString("en-IN")}
              </span>
            </div>

            {existingRestReview.review_text ? (
              <p className="text-xs text-gray-700 leading-relaxed italic">
                "{existingRestReview.review_text}"
              </p>
            ) : (
              <p className="text-xs text-gray-400 italic">No written comment provided.</p>
            )}
          </div>
        ) : (
          /* Form for Submitting or Editing */
          <form onSubmit={handleRestaurantSubmit} className="space-y-4 pt-1">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-2">
                Overall Restaurant Rating *
              </label>
              <StarRatingInput
                value={restRating}
                onChange={setRestRating}
                disabled={submittingRest}
                size="md"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-bold text-gray-700">
                  Written Feedback (Optional)
                </label>
                <span className="text-[11px] text-gray-400 font-mono">
                  {restReviewText.length} / 1000
                </span>
              </div>
              <textarea
                rows={3}
                value={restReviewText}
                onChange={(e) => setRestReviewText(e.target.value.slice(0, 1000))}
                placeholder={`Share what you loved about ${restaurantName} (e.g. delicious flavors, prompt delivery packaging, fresh ingredients)...`}
                className="w-full px-4 py-3 rounded-2xl border border-gray-200 focus:border-[#FF6B35] text-xs text-[#202020] outline-none transition-colors resize-none focus:ring-2 focus:ring-orange-500/10 placeholder:text-gray-400"
                disabled={submittingRest}
              />
            </div>

            <div className="flex items-center justify-end gap-2.5">
              {existingRestReview && (
                <button
                  type="button"
                  onClick={() => setIsEditingRest(false)}
                  disabled={submittingRest}
                  className="px-4 py-2 text-xs font-bold text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
              )}
              <button
                type="submit"
                disabled={submittingRest || restRating < 1}
                className="px-6 py-2.5 btn-primary text-white text-xs font-black rounded-xl shadow-sm shadow-orange-500/20 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
              >
                {submittingRest ? (
                  <span className="flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Submitting...
                  </span>
                ) : existingRestReview ? (
                  "Update Restaurant Review"
                ) : (
                  "Submit Restaurant Review"
                )}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* =============================================================== */}
      {/* 2. FOOD ITEM REVIEWS CARDS                                      */}
      {/* =============================================================== */}
      <div className="space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-orange-50 text-[#FF6B35] flex items-center justify-center font-bold">
            <UtensilsCrossed className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-[#202020]">
              Rate the Dishes You Ordered ({orderItems.length})
            </h3>
            <p className="text-xs text-gray-500">
              Your feedback is displayed on each dish to help future customers order with confidence
            </p>
          </div>
        </div>

        <div className="divide-y divide-gray-100 border border-[#F0E4D8] rounded-2xl bg-white overflow-hidden shadow-xs">
          {orderItems.map((item) => {
            const itemKey = item.menu_item_id || item.id;
            const existingReview =
              (item.menu_item_id ? existingItemReviews[item.menu_item_id] : null) ||
              existingItemReviews[item.id];
            const isEditing = editingItemIds[itemKey] || false;
            const rating = itemRatings[itemKey] || 5;
            const text = itemTexts[itemKey] || "";
            const isSubmitting = submittingItems[itemKey] || false;
            const isDeleting = deletingItems[itemKey] || false;
            const successMsg = itemSuccessMsgs[itemKey];
            const errorMsg = itemErrorMsgs[itemKey];

            return (
              <div key={itemKey} className="p-5 sm:p-6 space-y-3.5 hover:bg-gray-50/40 transition-colors">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {item.is_veg ? (
                      <span className="w-4 h-4 rounded border border-green-600 flex items-center justify-center flex-shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-600" />
                      </span>
                    ) : (
                      <span className="w-4 h-4 rounded border border-red-600 flex items-center justify-center flex-shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                      </span>
                    )}
                    <div>
                      <h4 className="text-sm font-black text-[#202020]">{item.name}</h4>
                      <p className="text-xs text-gray-400">
                        ₹{item.price} • Qty: {item.quantity}
                      </p>
                    </div>
                  </div>

                  {existingReview && !isEditing && (
                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      <span className="text-xs font-black text-[#FF6B35] flex items-center gap-1 bg-orange-50 px-2.5 py-1 rounded-xl border border-orange-200">
                        <Star className="w-3.5 h-3.5 fill-[#FF6B35]" />
                        {existingReview.rating} / 5
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingItemIds((prev) => ({ ...prev, [itemKey]: true }))
                        }
                        className="p-1.5 rounded-lg text-gray-400 hover:text-[#FF6B35] hover:bg-orange-50 transition-colors"
                        title="Edit dish review"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleItemDelete(itemKey, existingReview.id)}
                        disabled={isDeleting}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-50"
                        title="Delete dish review"
                      >
                        {isDeleting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-500" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {successMsg && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                    <span>{successMsg}</span>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-2.5 bg-red-50 border border-red-200 rounded-xl text-red-800 text-xs font-bold flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {existingReview && !isEditing ? (
                  existingReview.review_text ? (
                    <p className="text-xs text-gray-600 pl-7 italic">
                      "{existingReview.review_text}"
                    </p>
                  ) : null
                ) : (
                  /* Form for Dish Rating */
                  <div className="pt-2 pl-7 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      <StarRatingInput
                        value={rating}
                        onChange={(val) =>
                          setItemRatings((prev) => ({ ...prev, [itemKey]: val }))
                        }
                        disabled={isSubmitting}
                        size="sm"
                      />
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={text}
                        onChange={(e) =>
                          setItemTexts((prev) => ({
                            ...prev,
                            [itemKey]: e.target.value.slice(0, 1000),
                          }))
                        }
                        placeholder={`Feedback on ${item.name} (optional)...`}
                        className="flex-1 px-3.5 py-2 rounded-xl border border-gray-200 focus:border-[#FF6B35] text-xs text-[#202020] outline-none transition-colors"
                        disabled={isSubmitting}
                      />
                      <button
                        type="button"
                        onClick={() => handleItemSubmit(itemKey, item.menu_item_id || item.id)}
                        disabled={isSubmitting || rating < 1}
                        className="btn-primary text-white text-xs font-bold px-4 py-2 rounded-xl shadow-xs active:scale-95 transition-all cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                      >
                        {isSubmitting ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Saving...</span>
                          </>
                        ) : existingReview ? (
                          "Update"
                        ) : (
                          "Save"
                        )}
                      </button>
                      {existingReview && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingItemIds((prev) => ({ ...prev, [itemKey]: false }))
                          }
                          className="px-3 py-2 text-xs font-bold text-gray-500 hover:text-gray-700 transition-colors"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
