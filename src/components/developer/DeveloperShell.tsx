"use client";

import React, { useState } from "react";
import DeveloperSidebar from "./DeveloperSidebar";
import DeveloperHeader from "./DeveloperHeader";

interface DeveloperOwnerProfile {
  id: string;
  email: string;
  full_name: string | null;
  role: string;
  avatar_url: string | null;
}

interface DeveloperShellProps {
  ownerProfile: DeveloperOwnerProfile;
  children: React.ReactNode;
}

export default function DeveloperShell({
  ownerProfile,
  children,
}: DeveloperShellProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#090D16] text-gray-100 flex overflow-x-hidden">
      {/* Desktop Sidebar (Fixed left) */}
      <div className="hidden lg:block fixed inset-y-0 left-0 w-64 z-30 shadow-[4px_0_24px_rgba(0,0,0,0.4)]">
        <DeveloperSidebar ownerProfile={ownerProfile} />
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden transition-opacity"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Sidebar Drawer */}
      <div
        className={`fixed inset-y-0 left-0 w-64 z-50 lg:hidden transform transition-transform duration-300 ease-in-out ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <DeveloperSidebar
          ownerProfile={ownerProfile}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0 min-h-screen">
        <DeveloperHeader
          ownerProfile={ownerProfile}
          onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
        />
        <main className="flex-1 p-4 sm:p-6 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
