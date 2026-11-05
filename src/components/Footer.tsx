"use client";

import React from "react";
import Link from "next/link";
import { Flame, UtensilsCrossed, Share2, AtSign, Globe, Hash, Mail, Phone, MapPin, ArrowRight, Heart } from "lucide-react";

const links = {
  company: [
    { label: "About Us", href: "#" },
    { label: "Careers", href: "#" },
    { label: "Blog", href: "#" },
    { label: "Press", href: "#" },
    { label: "Investors", href: "#" },
  ],
  support: [
    { label: "Help Centre", href: "#" },
    { label: "Track Order", href: "#" },
    { label: "Refund Policy", href: "#" },
    { label: "Partner with Us", href: "#" },
    { label: "Delivery Info", href: "#" },
  ],
  legal: [
    { label: "Privacy Policy", href: "#" },
    { label: "Terms of Service", href: "#" },
    { label: "Cookie Policy", href: "#" },
    { label: "Disclaimer", href: "#" },
  ],
};

const socials = [
  { icon: AtSign, label: "Instagram", href: "#", color: "hover:text-pink-500" },
  { icon: Hash, label: "Twitter / X", href: "#", color: "hover:text-sky-400" },
  { icon: Globe, label: "Facebook", href: "#", color: "hover:text-blue-500" },
  { icon: Share2, label: "YouTube", href: "#", color: "hover:text-red-500" },
];

export default function Footer() {
  return (
    <footer className="bg-[#202020] text-white">
      {/* Top newsletter strip */}
      <div className="bg-orange-gradient">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div>
              <h3 className="text-2xl font-black text-white flex items-center gap-2">
                <span>Never miss a deal!</span>
                <Flame className="w-6 h-6 text-yellow-300 fill-yellow-300 inline-block" />
              </h3>
              <p className="text-orange-100 text-sm mt-1">Subscribe and get exclusive offers straight to your inbox.</p>
            </div>
            <div className="flex items-center gap-3 w-full md:w-auto">
              <div className="relative flex-1 md:w-72">
                <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="email"
                  placeholder="Enter your email address"
                  className="w-full pl-10 pr-4 py-3 rounded-xl bg-white text-sm text-gray-800 placeholder:text-gray-400 outline-none border-2 border-transparent focus:border-white/40"
                />
              </div>
              <button className="flex items-center gap-2 px-5 py-3 bg-[#202020] text-white text-sm font-bold rounded-xl hover:bg-[#2a2a2a] transition-colors duration-200 whitespace-nowrap">
                Subscribe
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-10">

          {/* Brand */}
          <div className="col-span-2 lg:col-span-2 space-y-5">
            {/* Logo */}
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-orange-gradient rounded-xl flex items-center justify-center shadow-lg">
                <Flame className="w-5 h-5 text-white" />
                <UtensilsCrossed className="w-3 h-3 text-white/70 absolute" />
              </div>
              <div>
                <span className="text-xl font-black tracking-tight">
                  CRAVE<span className="text-[#FF6B35]">CART</span>
                </span>
                <div className="text-[9px] text-[#FF6B35] font-semibold tracking-widest uppercase">
                  Delivered Fresh
                </div>
              </div>
            </div>

            <p className="text-gray-400 text-sm leading-relaxed max-w-xs">
              CraveCart brings you the finest food from the best restaurants right to your doorstep.
              Taste the city without leaving home.
            </p>

            {/* Contact */}
            <div className="space-y-2.5">
              <a href="mailto:support@cravecart.in" className="flex items-center gap-2 text-sm text-gray-400 hover:text-[#FF6B35] transition-colors duration-150">
                <Mail className="w-4 h-4 text-[#FF6B35]" />
                support@cravecart.in
              </a>
              <a href="tel:+911800123456" className="flex items-center gap-2 text-sm text-gray-400 hover:text-[#FF6B35] transition-colors duration-150">
                <Phone className="w-4 h-4 text-[#FF6B35]" />
                1800-123-4567 (Toll Free)
              </a>
              <div className="flex items-start gap-2 text-sm text-gray-400">
                <MapPin className="w-4 h-4 text-[#FF6B35] flex-shrink-0 mt-0.5" />
                CraveCart HQ, Cyber City, Gurugram, Haryana 122002
              </div>
            </div>

            {/* Socials */}
            <div className="flex items-center gap-3">
              {socials.map((s) => {
                const Icon = s.icon;
                return (
                  <a
                    key={s.label}
                    href={s.href}
                    aria-label={s.label}
                    className={`w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-gray-400 ${s.color} hover:border-white/20 hover:bg-white/10 transition-all duration-200`}
                  >
                    <Icon className="w-4 h-4" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Company */}
          <div>
            <h4 className="text-sm font-bold text-white mb-5 uppercase tracking-wider">Company</h4>
            <ul className="space-y-3">
              {links.company.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-sm text-gray-400 hover:text-[#FF6B35] transition-colors duration-150"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Customer Support */}
          <div>
            <h4 className="text-sm font-bold text-white mb-5 uppercase tracking-wider">Support</h4>
            <ul className="space-y-3">
              {links.support.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-sm text-gray-400 hover:text-[#FF6B35] transition-colors duration-150"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="text-sm font-bold text-white mb-5 uppercase tracking-wider">Legal</h4>
            <ul className="space-y-3">
              {links.legal.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-sm text-gray-400 hover:text-[#FF6B35] transition-colors duration-150"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>

            {/* App badges */}
            <div className="mt-8 space-y-2.5">
              <div className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-3">Get the app</div>
              <a
                href="#"
                className="flex items-center gap-3 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/20 transition-all duration-200 group"
              >
                <svg className="w-5 h-5 fill-current text-white flex-shrink-0" viewBox="0 0 24 24">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.61-.75 1.04-1.8 1.01-2.87-.9.04-2.03.62-2.67 1.37-.56.65-1.06 1.71-.97 2.76 1.02.08 2.06-.54 2.63-1.26z"/>
                </svg>
                <div>
                  <div className="text-[10px] text-gray-500">Download on the</div>
                  <div className="text-xs font-bold text-white">App Store</div>
                </div>
              </a>
              <a
                href="#"
                className="flex items-center gap-3 px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 hover:border-white/20 transition-all duration-200 group"
              >
                <svg className="w-5 h-5 fill-current text-white flex-shrink-0" viewBox="0 0 24 24">
                  <path d="M3.609 1.814L13.792 12 3.61 22.186c-.358-.358-.61-.925-.61-1.632V3.446c0-.707.252-1.274.61-1.632zM15.207 13.414l2.424 2.424-11.838 6.726 9.414-9.15zm2.424-2.828l-2.424 2.424-9.414-9.15 11.838 6.726zm1.414 1.414l3.197 1.817c.768.436.768 1.15 0 1.586l-3.197 1.817-2.012-2.61 2.012-2.61z"/>
                </svg>
                <div>
                  <div className="text-[10px] text-gray-500">Get it on</div>
                  <div className="text-xs font-bold text-white">Google Play</div>
                </div>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-gray-500">
            <span>© {new Date().getFullYear()} CraveCart. All rights reserved.</span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span>Made with</span>
                <Heart className="w-3.5 h-3.5 fill-red-500 text-red-500" />
                <span>in India</span>
              </span>
              <span className="hidden sm:inline">•</span>
              <span className="hidden sm:inline font-medium text-gray-400">Proudly Indian</span>
              <span className="hidden sm:inline">•</span>
              <Link
                href="/admin/login"
                className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
              >
                Admin Portal
              </Link>
              <span className="hidden sm:inline">•</span>
              <Link
                href="/developer"
                className="text-xs text-gray-500 hover:text-gray-300 transition-colors"
              >
                Developer
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
