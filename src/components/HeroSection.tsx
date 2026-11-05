"use client";

import React, { useRef, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  ChevronRight,
  ArrowRight,
  Star,
  Clock,
  Flame,
  Sparkles,
  ShieldCheck,
  Truck,
  CheckCircle2,
} from "lucide-react";

export default function HeroSection() {
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [visible, setVisible] = useState(false);
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setVisible(true), 80);
    return () => clearTimeout(timer);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleTagClick = (tag: string) => {
    setSearchQuery(tag);
    router.push(`/search?q=${encodeURIComponent(tag)}`);
  };

  const stats = [
    { label: "Partner Outlets", value: "500+" },
    { label: "Handcrafted Dishes", value: "10K+" },
    { label: "Avg. Delivery", value: "25 min" },
  ];

  return (
    <section
      ref={heroRef}
      className="relative min-h-[90vh] flex items-center overflow-hidden hero-ambient-mesh pt-28 pb-16 lg:py-32"
    >
      {/* Ambient background glow orbs */}
      <div
        className="absolute top-12 right-1/4 w-96 h-96 rounded-full opacity-35 pointer-events-none"
        style={{
          background: "radial-gradient(circle, #FF6B35 0%, transparent 65%)",
          filter: "blur(70px)",
        }}
      />
      <div
        className="absolute bottom-8 left-1/3 w-80 h-80 rounded-full opacity-25 pointer-events-none"
        style={{
          background: "radial-gradient(circle, #FF9F1C 0%, transparent 65%)",
          filter: "blur(60px)",
        }}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full relative z-10">
        <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* ========================================================= */}
          {/* LEFT: Headline, Description, Search Dock, Stats (7 cols)  */}
          {/* ========================================================= */}
          <div
            className={`lg:col-span-7 space-y-7 transition-all duration-700 ${
              visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
            }`}
          >
            {/* Top Pill Offer Badge */}
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-orange-200/80 shadow-2xs backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-ping" />
              <span className="text-xs font-black text-[#202020] tracking-wide flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FF6B35]" />
                <span>Express delivery in 25 mins</span>
                <span className="text-gray-300">•</span>
                <span className="text-[#FF6B35]">Flat 40% OFF with CRAVE40</span>
              </span>
            </div>

            {/* Main Headline */}
            <div className="space-y-1">
              <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-[#202020] tracking-tight leading-[1.06]">
                Good food.
              </h1>
              <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.06] gradient-text">
                Delivered fast.
              </h1>
              <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black text-[#202020] tracking-tight leading-[1.06]">
                Every single day.
              </h1>
            </div>

            {/* Subtitle */}
            <p className="text-base sm:text-lg text-gray-600 max-w-xl leading-relaxed font-medium">
              Explore hundreds of premier restaurants and mouth-watering meals in
              your city. From sizzlers to authentic biryani, delivered hot to your doorstep.
            </p>

            {/* Search Dock */}
            <div className="max-w-xl bg-white rounded-3xl p-2.5 sm:p-3 border border-[#F0E4D8] shadow-premium">
              <form onSubmit={handleSearch} className="flex items-center gap-2">
                <div className="flex-1 flex items-center gap-2.5 pl-3 sm:pl-4 py-1">
                  <Search className="w-5 h-5 text-[#FF6B35] flex-shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search dishes, restaurants or cuisines..."
                    className="w-full text-xs sm:text-sm font-semibold text-[#202020] placeholder:text-gray-400 bg-transparent outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="btn-primary px-5 sm:px-7 py-3 sm:py-3.5 rounded-2xl text-xs sm:text-sm font-black flex items-center gap-2 flex-shrink-0 shadow-glow"
                >
                  <span>Search</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Popular tags below search */}
              <div className="pt-3 px-2 border-t border-gray-100 mt-2.5 flex items-center gap-2 flex-wrap text-xs">
                <span className="text-[11px] font-extrabold text-gray-400 uppercase tracking-wider">
                  Popular:
                </span>
                {["Biryani", "Pizza", "Burgers", "Rolls", "Dessert", "Healthy"].map((tag) => (
                  <button
                    key={tag}
                    onClick={() => handleTagClick(tag)}
                    className="px-2.5 py-1 rounded-lg bg-orange-50/70 hover:bg-[#FF6B35] text-gray-700 hover:text-white font-bold text-[11px] transition-all"
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Stats row */}
            <div className="pt-3 flex items-center gap-8 sm:gap-12">
              {stats.map((s) => (
                <div key={s.label}>
                  <div className="text-2xl sm:text-3xl font-black text-[#FF6B35] tracking-tight">
                    {s.value}
                  </div>
                  <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mt-0.5">
                    {s.label}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ========================================================= */}
          {/* RIGHT: High-end Food Showcase & Interactive Live Cards    */}
          {/* ========================================================= */}
          <div
            className={`lg:col-span-5 relative transition-all duration-700 delay-200 ${
              visible ? "opacity-100 translate-x-0" : "opacity-0 translate-x-8"
            }`}
          >
            <div className="relative max-w-md mx-auto">
              {/* Main Food Photo Frame */}
              <div className="relative rounded-[32px] overflow-hidden shadow-premium border-4 border-white animate-float">
                <img
                  src="https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=800&h=850&fit=crop&auto=format"
                  alt="Delicious food delivery"
                  className="w-full h-80 sm:h-96 object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

                {/* Bottom Overlay Label */}
                <div className="absolute bottom-4 left-4 right-4 p-3 bg-white/95 backdrop-blur-md rounded-2xl flex items-center justify-between shadow-md">
                  <div>
                    <div className="text-xs font-black text-[#202020]">
                      Artisanal Margherita Pizza
                    </div>
                    <div className="text-[11px] text-gray-400 font-semibold">
                      Wood-fired • Fresh Basil • Mozzarella
                    </div>
                  </div>
                  <span className="text-xs font-black text-[#FF6B35] bg-orange-50 px-2.5 py-1 rounded-xl">
                    ₹349
                  </span>
                </div>
              </div>

              {/* Floating Top-Left Card: Live Rating Badge */}
              <div className="absolute -left-6 -top-6 bg-white p-3.5 rounded-2xl shadow-premium border border-gray-100 flex items-center gap-3 animate-slide-in-right">
                <div className="w-11 h-11 rounded-xl overflow-hidden flex-shrink-0 border border-gray-100">
                  <img
                    src="https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=100&h=100&fit=crop&auto=format"
                    alt="Biryani"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <div className="text-xs font-black text-[#202020]">Dum Biryani</div>
                  <div className="flex items-center gap-1 mt-0.5">
                    <Star className="w-3 h-3 fill-[#FF6B35] text-[#FF6B35]" />
                    <span className="text-xs font-extrabold text-gray-700">4.9</span>
                    <span className="text-[10px] text-gray-400 font-semibold">(2.1k+)</span>
                  </div>
                </div>
              </div>

              {/* Floating Bottom-Right Card: Live Delivery Tracker */}
              <div className="absolute -right-4 -bottom-6 bg-white p-4 rounded-2xl shadow-premium border border-gray-100 w-52">
                <div className="flex items-center gap-2.5 mb-2.5">
                  <div className="w-9 h-9 rounded-xl bg-orange-gradient text-white flex items-center justify-center shadow-xs">
                    <Truck className="w-4 h-4 animate-bounce" />
                  </div>
                  <div>
                    <div className="text-[10px] text-gray-400 font-extrabold uppercase">
                      Live Delivery
                    </div>
                    <div className="text-xs font-black text-[#202020]">18 mins left</div>
                  </div>
                </div>
                {/* Progress bar */}
                <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                  <div
                    className="bg-orange-gradient h-1.5 rounded-full animate-pulse"
                    style={{ width: "70%" }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10px] text-gray-400 font-bold mt-1.5">
                  <span>Picked up</span>
                  <span className="text-[#FF6B35]">On the way</span>
                </div>
              </div>

              {/* Floating Discount Sticker */}
              <div className="absolute -right-5 top-12 w-16 h-16 rounded-2xl bg-orange-gradient text-white flex flex-col items-center justify-center shadow-glow -rotate-12">
                <span className="text-base font-black leading-none">40%</span>
                <span className="text-[10px] font-bold uppercase tracking-wider">OFF</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
