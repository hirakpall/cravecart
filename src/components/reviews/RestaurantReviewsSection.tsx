"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Star,
  MessageSquare,
  ThumbsUp,
  CheckCircle2,
  Trash2,
  Loader2,
  AlertCircle,
  Filter,
  Sparkles,
  ShoppingBag,
} from "lucide-react";
import {
  fetchRestaurantReviews,
  deleteRestaurantReview,
  type RestaurantReviewRow,
  type RestaurantReviewStats,
} from "@/lib/reviews";
import { useAuth } from "@/context/AuthContext";

interface RestaurantReviewsSectionProps {
  restaurantId: string;
  restaurantName: string;
}

export default function RestaurantReviewsSection({
  restaurantId,
  restaurantName,
}: RestaurantReviewsSectionProps) {
  const { user } = useAuth();

  const [reviews, setReviews] = useState<RestaurantReviewRow[]>([]);
  const [stats, setStats] = useState<RestaurantReviewStats>({
    totalCount: 0,
    averageRating: 4.5,
    distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    distributionPercentages: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [selectedStarFilter, setSelectedStarFilter] = useState<number | "all">("all");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetchRestaurantReviews(restaurantId);
      setReviews(res.reviews);
      setStats(res.stats);
    } catch (err) {
      console.warn("Could not load restaurant reviews:", err);
    } finally {
      setLoading(false);
    }
  }, [restaurantId]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleDeleteOwnReview = async (reviewId: string) => {
    if (!confirm("Are you sure you want to delete your review?")) return;

    try {
      setDeletingId(reviewId);
      setDeleteError(null);
      await deleteRestaurantReview(reviewId);
      await loadReviews();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete review.";
      setDeleteError(msg);
    } finally {
      setDeletingId(null);
    }
  };

  const filteredReviews = reviews.filter((r) => {
    if (selectedStarFilter === "all") return true;
    return Math.round(r.rating) === selectedStarFilter;
  });

  const formatDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    } catch {
      return "Recently";
    }
  };

  return (
    <section className="mt-12 pt-8 border-t border-[#F0E4D8] space-y-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-[#FF6B35] text-xs font-black uppercase tracking-wider mb-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            Verified Customer Feedback
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-[#202020] tracking-tight">
            Reviews &amp; Ratings for {restaurantName}
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Authentic reviews submitted only by diners with delivered orders
          </p>
        </div>

        <Link
          href="/my-orders"
          className="self-start sm:self-auto flex items-center gap-2 px-4 py-2.5 rounded-xl border border-orange-200/80 bg-orange-50/50 hover:bg-orange-100/70 text-[#FF6B35] text-xs font-black shadow-xs transition-colors cursor-pointer"
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>Review a Delivered Order</span>
        </Link>
      </div>

      {deleteError && (
        <div className="p-3.5 bg-red-50 border border-red-200 rounded-2xl text-red-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{deleteError}</span>
        </div>
      )}

      {/* Main Stats Card with Breakdown */}
      <div className="bg-white rounded-[28px] p-6 sm:p-8 border border-[#F0E4D8] shadow-premium">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          {/* Left: Overall Numeric Score */}
          <div className="md:col-span-5 flex flex-col items-center md:items-start text-center md:text-left border-b md:border-b-0 md:border-r border-[#F5EBE1] pb-6 md:pb-0 md:pr-8">
            <div className="text-5xl sm:text-6xl font-black text-[#202020] tracking-tight flex items-baseline gap-1">
              <span>{stats.averageRating.toFixed(1)}</span>
              <span className="text-xl text-gray-400 font-bold">/ 5</span>
            </div>

            <div className="flex items-center gap-1.5 mt-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-5 h-5 ${
                    star <= Math.round(stats.averageRating)
                      ? "fill-[#FF6B35] text-[#FF6B35]"
                      : "text-gray-200"
                  }`}
                />
              ))}
            </div>

            <p className="text-xs text-gray-500 font-semibold mt-2.5">
              Based on{" "}
              <strong className="text-[#202020]">
                {stats.totalCount} verified {stats.totalCount === 1 ? "review" : "reviews"}
              </strong>
            </p>
            <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full mt-3">
              <CheckCircle2 className="w-3.5 h-3.5" />
              100% Verified Deliveries
            </div>
          </div>

          {/* Right: 5-Star Distribution Bars */}
          <div className="md:col-span-7 space-y-2.5">
            {[5, 4, 3, 2, 1].map((star) => {
              const count = stats.distribution[star as 1 | 2 | 3 | 4 | 5] || 0;
              const percent = stats.distributionPercentages[star as 1 | 2 | 3 | 4 | 5] || 0;
              const isSelected = selectedStarFilter === star;

              return (
                <div
                  key={star}
                  onClick={() => setSelectedStarFilter(isSelected ? "all" : star)}
                  className={`flex items-center gap-3 text-xs p-1.5 rounded-xl cursor-pointer transition-all duration-150 ${
                    isSelected ? "bg-orange-50 font-bold ring-1 ring-orange-300" : "hover:bg-gray-50"
                  }`}
                >
                  <span className="w-8 font-black text-[#202020] flex items-center gap-1">
                    {star} <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                  </span>

                  <div className="flex-1 bg-gray-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-amber-400 to-[#FF6B35] h-full rounded-full transition-all duration-500"
                      style={{ width: `${percent}%` }}
                    />
                  </div>

                  <span className="w-16 text-right text-gray-400 text-[11px] font-medium tabular-nums">
                    {count} ({percent}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-6 mt-6 border-t border-[#F5EBE1]">
          <span className="text-xs font-bold text-gray-500 flex items-center gap-1 mr-1">
            <Filter className="w-3 h-3 text-gray-400" />
            Filter:
          </span>
          <button
            type="button"
            onClick={() => setSelectedStarFilter("all")}
            className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer ${
              selectedStarFilter === "all"
                ? "bg-[#FF6B35] text-white shadow-xs"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            All Reviews ({stats.totalCount})
          </button>
          {[5, 4, 3, 2, 1].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSelectedStarFilter(s)}
              className={`px-3 py-1.5 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1 ${
                selectedStarFilter === s
                  ? "bg-[#FF6B35] text-white shadow-xs"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              <span>{s}★</span>
              <span className="text-[10px] opacity-75">
                ({stats.distribution[s as 1 | 2 | 3 | 4 | 5]})
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Reviews List */}
      <div className="space-y-4">
        {loading ? (
          <div className="py-12 flex flex-col items-center justify-center gap-2 text-gray-400">
            <Loader2 className="w-6 h-6 animate-spin text-[#FF6B35]" />
            <span className="text-xs font-bold">Loading customer reviews...</span>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="bg-white rounded-[28px] p-10 border border-[#F0E4D8] text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-orange-50 text-[#FF6B35] flex items-center justify-center mx-auto shadow-xs">
              <MessageSquare className="w-7 h-7" />
            </div>
            <h3 className="text-base font-black text-[#202020]">
              {selectedStarFilter === "all"
                ? "No reviews for this restaurant yet"
                : `No ${selectedStarFilter}-star reviews found`}
            </h3>
            <p className="text-xs text-gray-500 max-w-sm mx-auto leading-relaxed">
              {selectedStarFilter === "all"
                ? "Be the first diner to place an order from this kitchen and share your authentic rating!"
                : "Try selecting 'All Reviews' to see ratings from other customers."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredReviews.map((review) => {
              const isOwnReview = user?.id === review.user_id;
              const displayName =
                review.profiles?.full_name || review.customer_name || "CraveCart Customer";
              const initial = displayName.charAt(0).toUpperCase();

              return (
                <div
                  key={review.id}
                  className={`bg-white rounded-3xl p-5 sm:p-6 border transition-all duration-200 space-y-3.5 ${
                    isOwnReview
                      ? "border-orange-300 bg-orange-50/15 shadow-sm"
                      : "border-[#F0E4D8] shadow-xs"
                  }`}
                >
                  {/* Review Top Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {review.profiles?.avatar_url ? (
                        <img
                          src={review.profiles.avatar_url}
                          alt={displayName}
                          className="w-10 h-10 rounded-2xl object-cover border border-gray-200"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-[#FF6B35] to-amber-500 text-white font-black text-sm flex items-center justify-center shadow-xs">
                          {initial}
                        </div>
                      )}

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-[#202020] truncate">
                            {displayName}
                          </span>
                          {isOwnReview && (
                            <span className="bg-orange-100 text-orange-800 text-[10px] font-black px-2 py-0.2 rounded-full uppercase">
                              You
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-gray-400 mt-0.5">
                          <span className="flex items-center gap-1 text-emerald-700 font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            Verified Order
                          </span>
                          <span>•</span>
                          <span>{formatDate(review.created_at)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Star Score Pill */}
                    <div className="flex items-center gap-1 px-2.5 py-1 rounded-xl bg-orange-50 border border-orange-200 text-[#FF6B35] font-black text-xs shadow-2xs">
                      <Star className="w-3.5 h-3.5 fill-[#FF6B35]" />
                      <span>{review.rating}</span>
                    </div>
                  </div>

                  {/* Review Text */}
                  {review.review_text && (
                    <p className="text-xs text-gray-700 leading-relaxed break-words">
                      "{review.review_text}"
                    </p>
                  )}

                  {/* Actions for Own Review */}
                  {isOwnReview && (
                    <div className="pt-2 border-t border-orange-100/60 flex items-center justify-between text-xs">
                      <span className="text-[11px] text-gray-400 font-medium">
                        Your submitted review
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteOwnReview(review.id)}
                        disabled={deletingId === review.id}
                        className="text-rose-600 hover:text-rose-700 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {deletingId === review.id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Trash2 className="w-3 h-3" />
                        )}
                        <span>Delete</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
