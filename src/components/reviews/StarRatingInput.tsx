"use client";

import React, { useState } from "react";
import { Star } from "lucide-react";

interface StarRatingInputProps {
  value: number;
  onChange: (rating: number) => void;
  disabled?: boolean;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

const RATING_LABELS: Record<number, string> = {
  1: "Poor 😞",
  2: "Fair 😐",
  3: "Good 😊",
  4: "Very Good! 😋",
  5: "Outstanding! 🌟",
};

export default function StarRatingInput({
  value,
  onChange,
  disabled = false,
  size = "md",
  showLabel = true,
}: StarRatingInputProps) {
  const [hoverValue, setHoverValue] = useState<number | null>(null);

  const activeRating = hoverValue !== null ? hoverValue : value;

  const starSizes = {
    sm: "w-5 h-5",
    md: "w-7 h-7",
    lg: "w-9 h-9",
  };

  return (
    <div className="flex flex-col items-start gap-1.5">
      <div
        className="flex items-center gap-1.5 select-none"
        onMouseLeave={() => setHoverValue(null)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const isFilled = star <= activeRating;

          return (
            <button
              key={star}
              type="button"
              disabled={disabled}
              onClick={() => onChange(star)}
              onMouseEnter={() => !disabled && setHoverValue(star)}
              onFocus={() => !disabled && setHoverValue(star)}
              onBlur={() => setHoverValue(null)}
              className={`p-1 rounded-xl transition-all duration-150 cursor-pointer focus:outline-none focus:ring-2 focus:ring-orange-400/50 ${
                disabled ? "cursor-not-allowed opacity-60" : "hover:scale-115 active:scale-95"
              }`}
              aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
            >
              <Star
                className={`${starSizes[size]} transition-all duration-150 ${
                  isFilled
                    ? "fill-[#FF6B35] text-[#FF6B35] drop-shadow-[0_2px_8px_rgba(255,107,53,0.35)]"
                    : "text-gray-300 hover:text-gray-400"
                }`}
              />
            </button>
          );
        })}

        {showLabel && activeRating > 0 && (
          <span className="ml-2 text-xs font-black text-[#FF6B35] tracking-wide transition-opacity duration-150">
            {RATING_LABELS[activeRating] || ""}
          </span>
        )}
      </div>
    </div>
  );
}
