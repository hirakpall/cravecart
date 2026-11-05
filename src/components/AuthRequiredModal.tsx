"use client";

import React from "react";
import Link from "next/link";
import { User, X, LogIn, UserPlus } from "lucide-react";

interface AuthRequiredModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AuthRequiredModal({
  isOpen,
  onClose,
}: AuthRequiredModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-200"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-100 max-w-md w-full p-6 sm:p-8 z-10 animate-scale-in text-center">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
          aria-label="Close"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Icon */}
        <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-4 text-[#FF6B35]">
          <User className="w-8 h-8" />
        </div>

        {/* Text */}
        <h3 className="text-xl font-black text-[#202020] mb-2">
          Sign in to add items
        </h3>
        <p className="text-sm text-gray-600 leading-relaxed mb-6">
          You must be logged in to add dishes to your CraveCart and save your
          favorite meals. Sign in to your account or create a new one in seconds!
        </p>

        {/* Buttons */}
        <div className="flex flex-col gap-3">
          <Link
            href="/login"
            onClick={onClose}
            className="w-full py-3.5 px-4 btn-primary text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-orange-500/20"
          >
            <LogIn className="w-4 h-4" />
            Log In to Account
          </Link>
          <Link
            href="/signup"
            onClick={onClose}
            className="w-full py-3 px-4 bg-orange-50 hover:bg-orange-100 text-[#FF6B35] text-sm font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            Create New Account
          </Link>
          <button
            onClick={onClose}
            className="text-xs text-gray-400 hover:text-gray-600 font-medium py-1 transition-colors"
          >
            Continue Browsing
          </button>
        </div>
      </div>
    </div>
  );
}
