import React from "react";

export default function Loading() {
  return (
    <div className="min-h-screen bg-[#FFF9F3] flex flex-col">
      {/* Top Navigation skeleton */}
      <div className="h-16 w-full bg-white border-b border-gray-100 flex items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-orange-100 animate-pulse" />
          <div className="h-6 w-28 bg-gray-200 rounded-lg animate-pulse" />
        </div>
        <div className="hidden md:flex gap-6">
          <div className="h-4 w-20 bg-gray-200 rounded animate-pulse" />
          <div className="h-4 w-16 bg-gray-200 rounded animate-pulse" />
          <div className="h-4 w-16 bg-gray-200 rounded animate-pulse" />
        </div>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-200 animate-pulse" />
          <div className="w-10 h-10 rounded-full bg-gray-200 animate-pulse" />
        </div>
      </div>

      {/* Hero section skeleton */}
      <div className="py-20 px-6 max-w-7xl mx-auto w-full grid lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-6">
          <div className="h-7 w-48 bg-orange-100 rounded-full animate-pulse" />
          <div className="h-14 w-3/4 bg-gray-300 rounded-2xl animate-pulse" />
          <div className="h-14 w-2/3 bg-orange-200 rounded-2xl animate-pulse" />
          <div className="h-5 w-full max-w-md bg-gray-200 rounded animate-pulse" />
          <div className="h-14 w-full max-w-md bg-white rounded-2xl border border-gray-100 shadow-sm animate-pulse" />
        </div>
        <div className="hidden lg:flex justify-center">
          <div className="w-96 h-96 rounded-3xl bg-orange-100/60 animate-pulse" />
        </div>
      </div>

      {/* Categories skeleton */}
      <div className="py-10 px-6 max-w-7xl mx-auto w-full bg-white rounded-3xl my-6">
        <div className="flex flex-col items-center mb-8 gap-3">
          <div className="h-6 w-36 bg-orange-100 rounded-full animate-pulse" />
          <div className="h-8 w-64 bg-gray-200 rounded-lg animate-pulse" />
        </div>
        <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-8 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2 p-3 bg-gray-50 rounded-2xl animate-pulse">
              <div className="w-14 h-14 rounded-xl bg-gray-200" />
              <div className="h-3 w-12 bg-gray-200 rounded" />
            </div>
          ))}
        </div>
      </div>

      {/* Restaurant section skeleton */}
      <div className="py-12 px-6 max-w-7xl mx-auto w-full">
        <div className="flex justify-between items-end mb-8">
          <div className="space-y-2">
            <div className="h-5 w-32 bg-orange-100 rounded-full animate-pulse" />
            <div className="h-8 w-56 bg-gray-300 rounded-lg animate-pulse" />
          </div>
          <div className="h-9 w-40 bg-white rounded-full border border-gray-100 animate-pulse" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl overflow-hidden border border-gray-100 animate-pulse">
              <div className="h-48 bg-gray-200" />
              <div className="p-4 space-y-3">
                <div className="h-5 w-2/3 bg-gray-300 rounded" />
                <div className="h-4 w-1/2 bg-gray-200 rounded" />
                <div className="h-4 w-full bg-gray-100 rounded pt-2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
