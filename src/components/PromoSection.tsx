"use client";

import React, { useRef, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Tag, Zap, Gift, Users } from "lucide-react";

export default function PromoSection() {
  const [visible, setVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.2 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} id="promo" className="py-16 bg-[#FFF9F3]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className={`relative rounded-3xl overflow-hidden transition-all duration-700 ${
            visible ? "opacity-100 scale-100" : "opacity-0 scale-95"
          }`}
        >
          {/* Background */}
          <div className="bg-dark-gradient relative overflow-hidden">
            {/* Decorative circles */}
            <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-[#FF6B35]/15 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-10 -left-10 w-60 h-60 rounded-full bg-[#FF9F1C]/10 blur-3xl pointer-events-none" />
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 rounded-full bg-[#FF6B35]/5 blur-3xl pointer-events-none" />

            <div className="relative grid md:grid-cols-2 gap-8 items-center p-8 sm:p-12 lg:p-16">
              {/* Text side */}
              <div className="space-y-6">
                {/* Badge */}
                <div className="inline-flex items-center gap-2 bg-[#FF6B35]/20 border border-[#FF6B35]/30 rounded-full px-4 py-2">
                  <Tag className="w-4 h-4 text-[#FF9F1C]" />
                  <span className="text-sm font-bold text-[#FF9F1C] uppercase tracking-wider">
                    Limited Time Offer
                  </span>
                </div>

                {/* Headline */}
                <div>
                  <h2 className="text-4xl sm:text-5xl font-black text-white leading-tight">
                    Get Flat
                    <span className="block gradient-text text-6xl sm:text-7xl">40% OFF</span>
                    Your First Order!
                  </h2>
                </div>

                <p className="text-gray-400 text-base leading-relaxed max-w-sm">
                  New to CraveCart? Use code{" "}
                  <code className="bg-[#FF6B35]/20 text-[#FF9F1C] px-2 py-0.5 rounded-lg font-mono font-bold text-sm">
                    CRAVE40
                  </code>{" "}
                  at checkout and enjoy your first meal on us — delivered in 25 minutes or less.
                </p>

                {/* Code box */}
                <div className="flex items-center gap-4 flex-wrap">
                  <div className="flex items-center gap-3 bg-white/10 border border-white/20 rounded-2xl px-5 py-3">
                    <span className="text-white/60 text-sm">Code:</span>
                    <span className="text-[#FF6B35] font-mono font-black text-lg tracking-widest">
                      CRAVE40
                    </span>
                  </div>
                  <Link
                    href="/search"
                    className="flex items-center gap-2 px-6 py-3 bg-[#FF6B35] hover:bg-[#E85A26] text-white font-semibold rounded-full text-sm shadow-sm transition-all"
                  >
                    Order Now
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>

                {/* Fine print */}
                <p className="text-gray-600 text-xs">
                  *Valid on orders above ₹299. Limited to one use per customer. T&C apply.
                </p>
              </div>

              {/* Image side */}
              <div className="relative flex items-center justify-center">
                <div className="relative w-72 h-72 mx-auto">
                  {/* Glow ring */}
                  <div className="absolute inset-0 rounded-full bg-[#FF6B35]/20 blur-3xl animate-pulse" />
                  <div className="relative w-full h-full rounded-full overflow-hidden border-4 border-[#FF6B35]/30 shadow-[0_0_60px_rgba(255,107,53,0.3)]">
                    <img
                      src="https://images.unsplash.com/photo-1565299507177-b0ac66763828?w=600&h=600&fit=crop&auto=format"
                      alt="Promotional food"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  {/* Floating discount badge */}
                  <div className="absolute -top-4 -right-4 w-20 h-20 bg-orange-gradient rounded-full flex flex-col items-center justify-center shadow-[0_8px_30px_rgba(255,107,53,0.5)] animate-bounce-gentle">
                    <span className="text-white text-xl font-black leading-none">40%</span>
                    <span className="text-white/80 text-xs font-bold">OFF</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Secondary promos */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
          {[
            {
              icon: Zap,
              title: "Free Delivery",
              desc: "On your first 3 orders above ₹199",
              bg: "bg-blue-50",
              border: "border-blue-100",
              iconBg: "bg-blue-100",
              color: "text-blue-600",
            },
            {
              icon: Gift,
              title: "Birthday Treats",
              desc: "Special 20% off on your birthday month",
              bg: "bg-pink-50",
              border: "border-pink-100",
              iconBg: "bg-pink-100",
              color: "text-pink-600",
            },
            {
              icon: Users,
              title: "Refer & Earn",
              desc: "Get ₹100 for every friend you refer",
              bg: "bg-emerald-50",
              border: "border-emerald-100",
              iconBg: "bg-emerald-100",
              color: "text-emerald-600",
            },
          ].map((item) => (
            <div
              key={item.title}
              className={`${item.bg} ${item.border} border rounded-2xl p-5 flex items-center gap-4 cursor-pointer hover:shadow-md transition-all duration-200 hover:-translate-y-0.5`}
            >
              <div className={`w-11 h-11 rounded-xl ${item.iconBg} ${item.color} flex items-center justify-center flex-shrink-0 shadow-2xs`}>
                <item.icon className="w-5 h-5" />
              </div>
              <div>
                <h3 className={`font-bold text-sm ${item.color}`}>{item.title}</h3>
                <p className="text-xs text-gray-500 mt-0.5 font-medium">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
