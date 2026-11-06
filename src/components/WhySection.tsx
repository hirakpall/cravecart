"use client";

import React, { useRef, useEffect, useState } from "react";
import { Zap, Sprout, ShieldCheck, Store, Star } from "lucide-react";

const features = [
  {
    icon: Zap,
    title: "Lightning Fast Delivery",
    description:
      "Our optimised delivery network ensures your food arrives hot and fresh within 25 minutes. Real-time tracking included.",
    color: "#FF6B35",
    bgColor: "#FFF3ED",
    stat: "25 min",
    statLabel: "Avg. delivery",
  },
  {
    icon: Sprout,
    title: "Fresh Ingredients",
    description:
      "Every partner restaurant is vetted for quality. We ensure only the freshest, locally sourced ingredients make it to your plate.",
    color: "#2A9D8F",
    bgColor: "#E8F5F3",
    stat: "100%",
    statLabel: "Quality checked",
  },
  {
    icon: ShieldCheck,
    title: "Secure Payments",
    description:
      "Bank-grade encryption on all transactions. Pay via UPI, cards, net banking, or cash on delivery — whatever suits you.",
    color: "#4361EE",
    bgColor: "#EEF0FD",
    stat: "256-bit",
    statLabel: "SSL Encryption",
  },
  {
    icon: Store,
    title: "Quality Restaurants",
    description:
      "Partnered with 500+ hand-picked restaurants. Every listing is reviewed for hygiene, taste, and customer satisfaction.",
    color: "#9B72CF",
    bgColor: "#F5F0FB",
    stat: "500+",
    statLabel: "Partner restaurants",
  },
];

export default function WhySection() {
  const [visible, setVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setVisible(true); },
      { threshold: 0.15 }
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} id="why-cravecart" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div
          className={`text-center mb-14 transition-all duration-600 ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          <div className="inline-flex items-center gap-2 bg-[#FFF1EA] border border-[#FF6B35]/20 rounded-full px-4 py-1.5 mb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#FF6B35]">Our Promise</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#202020] mb-4 font-display">
            Why Choose CraveCart?
          </h2>
          <p className="text-[#6B7280] max-w-xl mx-auto leading-relaxed text-sm sm:text-base">
            We obsess over every detail — from restaurant selection to your doorstep — so you
            always have an experience worth coming back for.
          </p>
        </div>

        {/* Features grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className={`group relative p-6 rounded-2xl border border-gray-100 cursor-default transition-all duration-500 hover:shadow-[0_12px_30px_rgba(0,0,0,0.08)] hover:-translate-y-1 ${
                  visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
                }`}
                style={{
                  background: "white",
                  transitionDelay: `${idx * 100}ms`,
                }}
              >
                {/* Top accent bar */}
                <div
                  className="absolute top-0 left-6 right-6 h-0.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  style={{ background: `linear-gradient(90deg, ${feat.color}, transparent)` }}
                />

                {/* Icon */}
                <div
                  className="w-14 h-14 rounded-2xl flex items-center justify-center mb-5 transition-transform duration-300 group-hover:scale-110"
                  style={{ background: feat.bgColor }}
                >
                  <Icon className="w-7 h-7" style={{ color: feat.color }} />
                </div>

                {/* Stat */}
                <div className="mb-3">
                  <span
                    className="text-2xl font-black"
                    style={{ color: feat.color }}
                  >
                    {feat.stat}
                  </span>
                  <span className="text-xs text-gray-400 ml-1 font-medium">{feat.statLabel}</span>
                </div>

                {/* Text */}
                <h3 className="text-base font-black text-[#202020] mb-2 leading-tight">
                  {feat.title}
                </h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Bottom trust row */}
        <div
          className={`mt-16 grid grid-cols-2 md:grid-cols-4 gap-8 items-center justify-items-center transition-all duration-700 ${
            visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
          style={{ transitionDelay: "400ms" }}
        >
          {[
            { number: "2M+", label: "Happy Customers" },
            { number: "50K+", label: "Orders per Day" },
            { number: "4.8", hasStar: true, label: "Customer Rating" },
            { number: "25 min", label: "Avg. Delivery Time" },
          ].map((item) => (
            <div key={item.label} className="text-center">
              <div className="text-3xl font-black text-[#FF6B35] font-display flex items-center justify-center gap-1">
                <span>{item.number}</span>
                {item.hasStar && <Star className="w-5 h-5 fill-[#FF6B35] text-[#FF6B35]" />}
              </div>
              <div className="text-xs text-[#6B7280] font-medium mt-1">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
