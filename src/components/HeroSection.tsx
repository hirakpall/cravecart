"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Play,
  Store,
  Star,
  Zap,
  X,
} from "lucide-react";

export default function HeroSection() {
  const router = useRouter();
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 60);
    return () => clearTimeout(timer);
  }, []);

  return (
    <section className="relative overflow-hidden pt-32 pb-16 lg:pt-36 lg:pb-24 bg-gradient-to-b from-[#FFF9F3] via-[#FFF9F3] to-white">
      {/* Subtle organic background glow accents */}
      <div
        className="absolute top-10 right-10 w-96 h-96 rounded-full opacity-30 pointer-events-none"
        style={{
          background: "radial-gradient(circle, #FF6B35 0%, transparent 60%)",
          filter: "blur(80px)",
        }}
      />
      <div
        className="absolute bottom-10 left-10 w-80 h-80 rounded-full opacity-20 pointer-events-none"
        style={{
          background: "radial-gradient(circle, #FF9F1C 0%, transparent 60%)",
          filter: "blur(70px)",
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* ========================================================= */}
          {/* LEFT: Tag, Headline, Subtitle, Actions, Stats (7 cols)    */}
          {/* ========================================================= */}
          <div
            className={`lg:col-span-7 space-y-6 sm:space-y-8 transition-all duration-700 ${
              visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
            }`}
          >
            {/* Pill Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-[#F0E4D8] shadow-xs">
              <span className="text-xs font-bold text-[#202020] tracking-wide">
                Fast <span className="text-[#FF6B35]">•</span> Fresh <span className="text-[#FF6B35]">•</span> Delicious
              </span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-[#202020] tracking-tight leading-[1.08] font-display">
              Delicious Food <br />
              <span className="text-[#202020]">Delivered to You</span>
            </h1>

            {/* Supporting Description */}
            <p className="text-base sm:text-lg text-[#6B7280] max-w-lg leading-relaxed font-normal">
              Order from your favourite restaurants and enjoy restaurant-quality meals at home.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/search"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#FF6B35] hover:bg-[#E85A26] text-white text-sm sm:text-base font-semibold shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200"
              >
                <span>Browse Restaurants</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <button
                type="button"
                onClick={() => setVideoModalOpen(true)}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full bg-white hover:bg-[#FFF1EA] border border-[#F0E4D8] text-[#202020] text-sm sm:text-base font-semibold hover:border-[#FF6B35]/40 transition-all duration-200 shadow-xs"
              >
                <div className="w-6 h-6 rounded-full bg-[#FFF1EA] text-[#FF6B35] flex items-center justify-center">
                  <Play className="w-3 h-3 fill-current translate-x-0.5" />
                </div>
                <span>Watch Video</span>
              </button>
            </div>

            {/* 3-Column Stats Card Bar */}
            <div className="pt-4 max-w-xl">
              <div className="bg-white/90 backdrop-blur-md rounded-2xl border border-[#F0E4D8] p-4 sm:p-5 shadow-xs grid grid-cols-3 gap-3 sm:gap-6 divide-x divide-[#F0E4D8]/80">
                {/* 1000+ Restaurants */}
                <div className="flex items-center gap-3 pl-1 sm:pl-2">
                  <div className="w-10 h-10 rounded-xl bg-[#FFF1EA] text-[#FF6B35] flex items-center justify-center flex-shrink-0">
                    <Store className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-base sm:text-xl font-black text-[#202020] leading-tight font-display">
                      1000+
                    </div>
                    <div className="text-[11px] sm:text-xs text-[#6B7280] font-medium leading-tight">
                      Restaurants
                    </div>
                  </div>
                </div>

                {/* 4.8+ Customer Rating */}
                <div className="flex items-center gap-3 pl-3 sm:pl-5">
                  <div className="w-10 h-10 rounded-xl bg-[#FFF1EA] text-[#FF6B35] flex items-center justify-center flex-shrink-0">
                    <Star className="w-5 h-5 fill-[#FF6B35]" />
                  </div>
                  <div>
                    <div className="text-base sm:text-xl font-black text-[#202020] leading-tight font-display">
                      4.8+
                    </div>
                    <div className="text-[11px] sm:text-xs text-[#6B7280] font-medium leading-tight">
                      Customer Rating
                    </div>
                  </div>
                </div>

                {/* 30 min Avg Delivery */}
                <div className="flex items-center gap-3 pl-3 sm:pl-5">
                  <div className="w-10 h-10 rounded-xl bg-[#FFF1EA] text-[#FF6B35] flex items-center justify-center flex-shrink-0">
                    <Zap className="w-5 h-5 fill-[#FF6B35]" />
                  </div>
                  <div>
                    <div className="text-base sm:text-xl font-black text-[#202020] leading-tight font-display">
                      30 min
                    </div>
                    <div className="text-[11px] sm:text-xs text-[#6B7280] font-medium leading-tight">
                      Avg Delivery
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ========================================================= */}
          {/* RIGHT: High Quality Food Composition on Peach Curve Frame */}
          {/* ========================================================= */}
          <div
            className={`lg:col-span-5 relative transition-all duration-700 delay-150 ${
              visible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-6"
            }`}
          >
            <div className="relative mx-auto max-w-lg lg:max-w-none flex items-center justify-center">
              {/* Organic peach/coral backdrop curve */}
              <div
                className="absolute inset-0 rounded-[48px] bg-gradient-to-tr from-[#FFF1EA] via-[#FFEADB] to-[#FFF9F3] transform -rotate-2 scale-95 transition-transform hover:rotate-0 duration-500"
                style={{
                  boxShadow: "0 20px 50px -20px rgba(255, 107, 53, 0.15)",
                }}
              />

              {/* Main Food Bowl Imagery */}
              <div className="relative z-10 p-4 sm:p-6 w-full flex items-center justify-center">
                <div className="relative w-full max-w-[420px] aspect-square rounded-[40px] overflow-hidden shadow-2xl border-4 border-white">
                  <img
                    src="https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=900&h=900&fit=crop&auto=format"
                    alt="Delicious grilled chicken and healthy grain bowl"
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 via-transparent to-transparent pointer-events-none" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Video Modal */}
      {videoModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl overflow-hidden shadow-2xl p-6 border border-gray-100 animate-scale-in">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-[#202020] font-display">
                Experience CraveCart
              </h3>
              <button
                onClick={() => setVideoModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 hover:text-[#202020] transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="py-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#FFF1EA] text-[#FF6B35] flex items-center justify-center mx-auto">
                <Play className="w-8 h-8 fill-current translate-x-0.5" />
              </div>
              <h4 className="text-xl font-bold text-[#202020]">
                Fresh Flavours, Fast Delivery
              </h4>
              <p className="text-sm text-gray-500 max-w-md mx-auto leading-relaxed">
                Watch how CraveCart connects you to your city's premier chefs, packaging every meal with insulated care and express transit.
              </p>
              <button
                onClick={() => {
                  setVideoModalOpen(false);
                  router.push("/search");
                }}
                className="mt-4 px-6 py-2.5 rounded-full bg-[#FF6B35] text-white font-semibold text-sm hover:bg-[#E85A26] transition-colors"
              >
                Explore Restaurants
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
