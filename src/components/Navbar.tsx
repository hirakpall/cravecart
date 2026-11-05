"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Search,
  ShoppingCart,
  User,
  Menu,
  X,
  ChevronDown,
  Flame,
  UtensilsCrossed,
  LogOut,
  Package,
  ShieldCheck,
  Star,
  Clock,
  ArrowRight,
  Store,
  Loader2,
  Sparkles,
  Check,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { searchCraveCart, type SearchResults } from "@/lib/search";

const NAV_LINKS = [
  { label: "Restaurants", href: "/#restaurants" },
  { label: "Offers", href: "/#promo" },
  { label: "Why CraveCart", href: "/#why-cravecart" },
];

export default function Navbar() {
  const router = useRouter();
  const { totalCount, totalPrice, openCart } = useCart();
  const { user, profile, signOut, loading: authLoading } = useAuth();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [location, setLocation] = useState("New Delhi");

  // Live Search States
  const [searchQuery, setSearchQuery] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [searchResults, setSearchResults] = useState<SearchResults | null>(null);

  const locationRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 15);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Handle outside clicks for dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (locationRef.current && !locationRef.current.contains(target)) {
        setLocationOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(target)) {
        setUserMenuOpen(false);
      }
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(target) &&
        mobileSearchRef.current &&
        !mobileSearchRef.current.contains(target)
      ) {
        setSuggestionsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Handle Escape key to close open menus
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSuggestionsOpen(false);
        setUserMenuOpen(false);
        setLocationOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Debounced live search
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      setSearchResults(null);
      setSearchLoading(false);
      setSuggestionsOpen(false);
      return;
    }

    setSearchLoading(true);
    const timer = setTimeout(async () => {
      try {
        const results = await searchCraveCart(trimmed);
        setSearchResults(results);
        setSuggestionsOpen(true);
      } catch (err) {
        console.error("Live search failed:", err);
      } finally {
        setSearchLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    setSuggestionsOpen(false);
    setMobileOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const handleSuggestionClick = (queryOverride?: string) => {
    setSuggestionsOpen(false);
    setMobileOpen(false);
    const q = queryOverride || searchQuery;
    if (q.trim()) {
      router.push(`/search?q=${encodeURIComponent(q.trim())}`);
    }
  };

  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Foodie";

  const userInitials = displayName
    .split(" ")
    .filter(Boolean)
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  // Lock body scroll when mobile menu is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const cities = [
    "New Delhi",
    "Mumbai",
    "Bangalore",
    "Hyderabad",
    "Chennai",
    "Kolkata",
    "Pune",
  ];

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          scrolled
            ? "glass shadow-[0_4px_25px_rgba(32,32,32,0.06)] border-b border-[#F0E4D8]/80 py-2.5"
            : "bg-[#FFF9F3]/90 backdrop-blur-md border-b border-[#F0E4D8]/50 py-3.5"
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 sm:gap-4">
            {/* Left: Brand Logo & Location */}
            <div className="flex items-center gap-4 sm:gap-6 flex-shrink-0">
              {/* Logo */}
              <Link href="/" className="flex items-center gap-2.5 group">
                <div className="relative w-10 h-10 rounded-2xl bg-orange-gradient flex items-center justify-center shadow-glow group-hover:scale-105 transition-all duration-200">
                  <Flame className="w-5 h-5 text-white animate-pulse" />
                  <UtensilsCrossed className="w-3.5 h-3.5 text-white/80 absolute -bottom-0.5 -right-0.5" />
                </div>
                <div className="flex flex-col leading-tight">
                  <span className="text-xl sm:text-2xl font-black tracking-tight text-[#202020]">
                    CRAVE<span className="text-[#FF6B35]">CART</span>
                  </span>
                  <span className="text-[9px] text-[#FF6B35] font-extrabold tracking-widest uppercase">
                    Delivered Fresh
                  </span>
                </div>
              </Link>

              {/* Location Selector Pill — Desktop & Tablet */}
              <div className="hidden md:block relative" ref={locationRef}>
                <button
                  onClick={() => setLocationOpen(!locationOpen)}
                  className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-[#F0E4D8] hover:border-[#FF6B35]/50 hover:bg-orange-50/40 transition-all duration-150 shadow-2xs group"
                >
                  <div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center text-[#FF6B35] flex-shrink-0">
                    <MapPin className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-left">
                    <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider leading-none">
                      Deliver to
                    </div>
                    <div className="text-xs font-black text-[#202020] flex items-center gap-1 mt-0.5">
                      <span>{location}</span>
                      <ChevronDown
                        className={`w-3 h-3 text-gray-400 transition-transform duration-200 ${
                          locationOpen ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </div>
                </button>

                {locationOpen && (
                  <div className="absolute top-full left-0 mt-2 w-56 bg-white rounded-2xl shadow-premium border border-gray-100 overflow-hidden z-50 animate-scale-in">
                    <div className="p-2">
                      <div className="text-[10px] text-gray-400 font-extrabold px-3 py-1.5 uppercase tracking-wider">
                        Select Delivery City
                      </div>
                      {cities.map((city) => (
                        <button
                          key={city}
                          onClick={() => {
                            setLocation(city);
                            setLocationOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-colors ${
                            location === city
                              ? "bg-orange-50 text-[#FF6B35]"
                              : "text-[#202020] hover:bg-gray-50"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 opacity-60" />
                            {city}
                          </span>
                          {location === city && <Check className="w-3.5 h-3.5" />}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Center: Live Search Bar (Desktop) */}
            <div
              className="hidden lg:flex flex-1 max-w-md mx-4 relative"
              ref={searchContainerRef}
            >
              <form onSubmit={handleSearchSubmit} className="relative w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onFocus={() => {
                    if (searchQuery.trim() && searchResults) {
                      setSuggestionsOpen(true);
                    }
                  }}
                  placeholder="Search restaurants, dishes, cuisines..."
                  className="w-full pl-11 pr-10 py-2.5 rounded-full bg-white border border-[#F0E4D8] text-xs font-semibold text-[#202020] placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B35] focus:ring-4 focus:ring-[#FF6B35]/10 shadow-2xs transition-all"
                />

                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 flex items-center">
                  {searchLoading ? (
                    <Loader2 className="w-4 h-4 text-[#FF6B35] animate-spin" />
                  ) : searchQuery ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setSuggestionsOpen(false);
                      }}
                      className="p-1 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <kbd className="hidden xl:inline-block px-1.5 py-0.5 text-[10px] font-mono text-gray-400 bg-gray-100 rounded-md border border-gray-200">
                      /
                    </kbd>
                  )}
                </div>
              </form>

              {/* Floating Suggestions Dropdown */}
              {suggestionsOpen && searchResults && (
                <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-3xl shadow-premium border border-gray-100 overflow-hidden z-50 animate-scale-in max-h-[460px] flex flex-col">
                  <div className="overflow-y-auto flex-1 divide-y divide-gray-100">
                    {/* Restaurants */}
                    {searchResults.restaurants.length > 0 && (
                      <div className="p-3">
                        <div className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider px-2 py-1 flex items-center gap-1.5">
                          <Store className="w-3 h-3 text-[#FF6B35]" />
                          <span>Restaurants</span>
                        </div>
                        <div className="space-y-1 mt-1">
                          {searchResults.restaurants.slice(0, 3).map((r) => (
                            <button
                              key={r.id}
                              onClick={() => {
                                setSuggestionsOpen(false);
                                router.push(`/restaurants/${r.id}`);
                              }}
                              className="w-full flex items-center gap-3 p-2 rounded-2xl hover:bg-orange-50/70 transition-colors text-left group"
                            >
                              <img
                                src={r.imageUrl}
                                alt={r.name}
                                className="w-10 h-10 rounded-xl object-cover flex-shrink-0 border border-gray-100"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="text-xs font-bold text-[#202020] truncate group-hover:text-[#FF6B35] transition-colors">
                                  {r.name}
                                </div>
                                <div className="text-[11px] text-gray-400 truncate">
                                  {r.cuisine}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 text-[11px] font-black text-gray-700 bg-gray-50 px-2 py-0.5 rounded-lg flex-shrink-0">
                                <Star className="w-3 h-3 fill-[#FF6B35] text-[#FF6B35]" />
                                <span>{r.rating}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Dishes */}
                    {searchResults.dishes.length > 0 && (
                      <div className="p-3">
                        <div className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider px-2 py-1 flex items-center gap-1.5">
                          <UtensilsCrossed className="w-3 h-3 text-[#FF6B35]" />
                          <span>Dishes</span>
                        </div>
                        <div className="space-y-1 mt-1">
                          {searchResults.dishes.slice(0, 4).map((d) => (
                            <button
                              key={d.id}
                              onClick={() => {
                                setSuggestionsOpen(false);
                                if (d.restaurantId) {
                                  router.push(`/restaurants/${d.restaurantId}`);
                                } else {
                                  handleSuggestionClick(d.name);
                                }
                              }}
                              className="w-full flex items-center gap-3 p-2 rounded-2xl hover:bg-orange-50/70 transition-colors text-left group"
                            >
                              <img
                                src={d.imageUrl}
                                alt={d.name}
                                className="w-10 h-10 rounded-xl object-cover flex-shrink-0 border border-gray-100"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1.5">
                                  {d.isVeg ? (
                                    <span className="veg-indicator">
                                      <span className="veg-indicator-dot" />
                                    </span>
                                  ) : (
                                    <span className="nonveg-indicator">
                                      <span className="nonveg-indicator-triangle" />
                                    </span>
                                  )}
                                  <span className="text-xs font-bold text-[#202020] truncate group-hover:text-[#FF6B35] transition-colors">
                                    {d.name}
                                  </span>
                                </div>
                                <div className="text-[11px] text-gray-400 truncate mt-0.5">
                                  {d.restaurantName}
                                </div>
                              </div>
                              <div className="text-xs font-black text-[#FF6B35] flex-shrink-0">
                                ₹{d.price}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {searchResults.totalMatches === 0 && (
                      <div className="p-6 text-center">
                        <p className="text-xs font-bold text-gray-600">
                          No direct matches for "{searchQuery}"
                        </p>
                        <p className="text-[11px] text-gray-400 mt-1">
                          Press Enter to view all results or search by dish
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="p-3 bg-[#FFF9F3] border-t border-gray-100 flex items-center justify-between">
                    <span className="text-[11px] text-gray-500 font-semibold">
                      Found {searchResults.totalMatches} match
                      {searchResults.totalMatches !== 1 ? "es" : ""}
                    </span>
                    <button
                      onClick={() => handleSuggestionClick()}
                      className="text-xs font-black text-[#FF6B35] hover:underline flex items-center gap-1"
                    >
                      <span>View all results</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Right Actions: Links, Cart Pill, User Pill, Mobile Hamburger */}
            <div className="flex items-center gap-2.5 sm:gap-3">
              {/* Nav links — Desktop */}
              <nav className="hidden xl:flex items-center gap-1">
                {NAV_LINKS.map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    className="px-3.5 py-1.5 rounded-full text-xs font-bold text-gray-600 hover:text-[#FF6B35] hover:bg-orange-50/60 transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </nav>

              {/* Cart Pill Button */}
              <button
                onClick={openCart}
                className={`relative flex items-center gap-2 px-3.5 py-2 rounded-full font-bold text-xs transition-all duration-200 ${
                  totalCount > 0
                    ? "btn-primary text-white shadow-glow"
                    : "bg-white border border-[#F0E4D8] text-gray-700 hover:border-[#FF6B35] hover:text-[#FF6B35] shadow-2xs"
                }`}
                aria-label="Open Cart"
              >
                <ShoppingCart className="w-4 h-4 flex-shrink-0" />
                {totalCount > 0 ? (
                  <span className="flex items-center gap-1.5 font-black">
                    <span>
                      {totalCount} {totalCount === 1 ? "item" : "items"}
                    </span>
                    <span>•</span>
                    <span>₹{totalPrice}</span>
                  </span>
                ) : (
                  <span className="hidden sm:inline font-semibold">Cart</span>
                )}
              </button>

              {/* User Account / Profile */}
              {authLoading ? (
                <div className="w-24 h-9 bg-gray-100 animate-pulse rounded-full hidden sm:block" />
              ) : user ? (
                <div className="relative hidden sm:block" ref={userMenuRef}>
                  <button
                    onClick={() => setUserMenuOpen(!userMenuOpen)}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#F0E4D8] hover:border-[#FF6B35]/40 hover:bg-orange-50/30 transition-all shadow-2xs"
                    aria-expanded={userMenuOpen}
                  >
                    <div className="w-7 h-7 rounded-full bg-orange-gradient text-white flex items-center justify-center font-black text-xs shadow-xs">
                      {userInitials || <User className="w-3.5 h-3.5" />}
                    </div>
                    <div className="text-left max-w-[100px] xl:max-w-[120px]">
                      <div className="text-xs font-bold text-[#202020] truncate">
                        {displayName}
                      </div>
                    </div>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-gray-400 transition-transform duration-200 ${
                        userMenuOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {userMenuOpen && (
                    <div className="absolute top-full right-0 mt-2 w-64 bg-white rounded-3xl shadow-premium border border-gray-100 overflow-hidden z-50 animate-scale-in">
                      <div className="p-4 border-b border-gray-100 bg-[#FFF9F3]">
                        <div className="font-black text-sm text-[#202020] truncate">
                          {displayName}
                        </div>
                        <div className="text-xs text-gray-500 truncate mt-0.5">
                          {user.email}
                        </div>
                        <span className="inline-block mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-orange-100 text-[#FF6B35]">
                          {profile?.role || "customer"}
                        </span>
                      </div>

                      <div className="p-2 space-y-1">
                        {profile?.role === "admin" && (
                          <Link
                            href="/admin"
                            onClick={() => setUserMenuOpen(false)}
                            className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-[#FF6B35] bg-orange-50 hover:bg-orange-100 flex items-center gap-2 transition-colors"
                          >
                            <ShieldCheck className="w-4 h-4 text-[#FF6B35]" />
                            Admin Dashboard
                          </Link>
                        )}
                        <Link
                          href="/profile"
                          onClick={() => setUserMenuOpen(false)}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-gray-700 hover:bg-orange-50 hover:text-[#FF6B35] flex items-center gap-2 transition-colors"
                        >
                          <User className="w-4 h-4 text-[#FF6B35]" />
                          Profile &amp; Addresses
                        </Link>
                        <Link
                          href="/my-orders"
                          onClick={() => setUserMenuOpen(false)}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-gray-700 hover:bg-orange-50 hover:text-[#FF6B35] flex items-center gap-2 transition-colors"
                        >
                          <Package className="w-4 h-4 text-[#FF6B35]" />
                          My Orders &amp; Tracking
                        </Link>
                        <button
                          onClick={async () => {
                            setUserMenuOpen(false);
                            await signOut();
                          }}
                          className="w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2 transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          Log out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-2">
                  <Link
                    href="/login"
                    className="px-3.5 py-2 text-xs font-bold text-gray-700 hover:text-[#FF6B35] transition-colors"
                  >
                    Log In
                  </Link>
                  <Link
                    href="/signup"
                    className="px-4 py-2 btn-primary text-white text-xs font-bold rounded-full shadow-glow"
                  >
                    Sign Up
                  </Link>
                </div>
              )}

              {/* Mobile Hamburger Button */}
              <button
                className="lg:hidden p-2 rounded-full bg-white border border-[#F0E4D8] text-[#202020] hover:text-[#FF6B35] hover:border-[#FF6B35] transition-colors shadow-2xs"
                onClick={() => setMobileOpen(!mobileOpen)}
                aria-label="Toggle menu"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      <div
        className={`fixed inset-0 z-40 lg:hidden transition-all duration-300 ${
          mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        <div
          className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
        <div
          className={`absolute top-18 left-0 right-0 bg-white rounded-b-3xl shadow-premium border-b border-gray-100 transition-transform duration-300 max-h-[calc(100dvh-5rem)] overflow-y-auto ${
            mobileOpen ? "translate-y-0" : "-translate-y-full"
          }`}
        >
          <div className="p-5 space-y-4">
            {/* Mobile Search */}
            <div className="relative" ref={mobileSearchRef}>
              <form onSubmit={handleSearchSubmit} className="relative w-full">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search dishes or restaurants..."
                  className="w-full pl-11 pr-10 py-3 rounded-2xl bg-gray-50 border border-gray-200 text-xs font-bold text-[#202020] placeholder:text-gray-400 focus:bg-white focus:border-[#FF6B35]"
                />
                {searchLoading ? (
                  <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#FF6B35] animate-spin" />
                ) : searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setSuggestionsOpen(false);
                    }}
                    className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-gray-400"
                  >
                    <X className="w-4 h-4" />
                  </button>
                ) : null}
              </form>

              {/* Suggestions */}
              {suggestionsOpen && searchResults && (
                <div className="mt-2 bg-white rounded-2xl border border-gray-100 shadow-md p-2 space-y-2">
                  {searchResults.totalMatches > 0 ? (
                    <>
                      <div className="text-[10px] font-extrabold text-gray-400 uppercase px-2">
                        Found {searchResults.totalMatches} matches
                      </div>

                      {/* Restaurants in mobile dropdown */}
                      {searchResults.restaurants.length > 0 && (
                        <div className="space-y-1">
                          <div className="text-[10px] font-bold text-gray-400 px-2 uppercase">Restaurants</div>
                          {searchResults.restaurants.slice(0, 2).map((r) => (
                            <button
                              key={r.id}
                              onClick={() => {
                                setSuggestionsOpen(false);
                                setMobileOpen(false);
                                router.push(`/restaurants/${r.id}`);
                              }}
                              className="w-full text-left flex items-center gap-2.5 p-2 rounded-xl hover:bg-orange-50 text-xs font-bold text-[#202020] group"
                            >
                              <img
                                src={r.imageUrl}
                                alt={r.name}
                                className="w-8 h-8 rounded-lg object-cover flex-shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="truncate text-xs font-bold group-hover:text-[#FF6B35]">{r.name}</div>
                                <div className="text-[10px] text-gray-400 truncate">{r.cuisine}</div>
                              </div>
                              <div className="flex items-center gap-0.5 text-[10px] font-bold text-gray-700 bg-gray-50 px-1.5 py-0.5 rounded">
                                <Star className="w-2.5 h-2.5 fill-[#FF6B35] text-[#FF6B35]" />
                                <span>{r.rating}</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Dishes in mobile dropdown */}
                      {searchResults.dishes.length > 0 && (
                        <div className="space-y-1">
                          <div className="text-[10px] font-bold text-gray-400 px-2 uppercase">Dishes</div>
                          {searchResults.dishes.slice(0, 3).map((d) => (
                            <button
                              key={d.id}
                              onClick={() => {
                                setSuggestionsOpen(false);
                                setMobileOpen(false);
                                if (d.restaurantId) {
                                  router.push(`/restaurants/${d.restaurantId}`);
                                } else {
                                  handleSuggestionClick(d.name);
                                }
                              }}
                              className="w-full text-left flex items-center justify-between p-2 rounded-xl hover:bg-orange-50 text-xs font-bold text-[#202020] group"
                            >
                              <div className="flex items-center gap-2 truncate">
                                {d.isVeg ? (
                                  <span className="veg-indicator flex-shrink-0">
                                    <span className="veg-indicator-dot" />
                                  </span>
                                ) : (
                                  <span className="nonveg-indicator flex-shrink-0">
                                    <span className="nonveg-indicator-triangle" />
                                  </span>
                                )}
                                <span className="truncate group-hover:text-[#FF6B35]">{d.name}</span>
                              </div>
                              <span className="text-[#FF6B35] font-black flex-shrink-0 ml-2">₹{d.price}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      <button
                        onClick={() => handleSuggestionClick()}
                        className="w-full py-2 bg-orange-50 text-[#FF6B35] text-xs font-bold rounded-xl text-center hover:bg-orange-100 transition-colors"
                      >
                        View all {searchResults.totalMatches} results &rarr;
                      </button>
                    </>
                  ) : (
                    <div className="p-4 text-center">
                      <p className="text-xs font-bold text-gray-600">No direct matches for "{searchQuery}"</p>
                      <button
                        onClick={() => handleSuggestionClick()}
                        className="mt-2 text-xs font-bold text-[#FF6B35] hover:underline"
                      >
                        Search all results
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Mobile City Selector */}
            <div className="flex items-center gap-3 p-3 bg-orange-50/60 border border-orange-100 rounded-2xl">
              <div className="w-8 h-8 rounded-xl bg-[#FF6B35] text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <div className="text-[10px] text-gray-400 font-extrabold uppercase">
                  Delivering in
                </div>
                <div className="text-xs font-black text-[#202020]">{location}</div>
              </div>
            </div>

            {/* Links */}
            <nav className="space-y-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center px-4 py-2.5 rounded-xl text-xs font-bold text-[#202020] hover:bg-orange-50 hover:text-[#FF6B35] transition-colors"
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            {/* View Cart Button */}
            <button
              onClick={() => {
                setMobileOpen(false);
                openCart();
              }}
              className="w-full flex items-center justify-between px-5 py-3.5 btn-primary text-white rounded-2xl text-xs font-black shadow-glow"
            >
              <div className="flex items-center gap-2">
                <ShoppingCart className="w-4 h-4" />
                <span>View Cart</span>
              </div>
              <span>
                {totalCount} items • ₹{totalPrice}
              </span>
            </button>

            {/* Auth Buttons */}
            {authLoading ? (
              <div className="w-full h-12 bg-gray-100 animate-pulse rounded-2xl" />
            ) : user ? (
              <div className="p-3 bg-orange-50/50 border border-orange-100 rounded-2xl space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-orange-gradient text-white flex items-center justify-center font-bold text-xs shadow-xs">
                    {userInitials || <User className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-black text-[#202020] truncate">
                      {displayName}
                    </div>
                    <div className="text-[11px] text-gray-400 truncate">
                      {user.email}
                    </div>
                  </div>
                </div>

                {profile?.role === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="w-full flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold text-white bg-[#FF6B35] rounded-xl shadow-xs"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Admin Dashboard
                  </Link>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <Link
                    href="/profile"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold text-gray-700 bg-white border border-gray-200 rounded-xl"
                  >
                    <User className="w-3.5 h-3.5 text-[#FF6B35]" />
                    Profile
                  </Link>
                  <Link
                    href="/my-orders"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold text-gray-700 bg-white border border-gray-200 rounded-xl"
                  >
                    <Package className="w-3.5 h-3.5 text-[#FF6B35]" />
                    Orders
                  </Link>
                  <button
                    onClick={async () => {
                      setMobileOpen(false);
                      await signOut();
                    }}
                    className="flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold text-rose-600 bg-white border border-rose-200 rounded-xl"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Logout
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center py-3 bg-gray-100 text-[#202020] text-xs font-bold rounded-2xl"
                >
                  Log In
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-center py-3 btn-primary text-white text-xs font-bold rounded-2xl shadow-glow"
                >
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
