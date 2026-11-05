"use client";

import React, { useState, useRef, useCallback } from "react";
import {
  Upload,
  Image as ImageIcon,
  CheckCircle2,
  AlertCircle,
  X,
  RotateCcw,
  Loader2,
  Link as LinkIcon,
  Eye,
} from "lucide-react";
import {
  StorageBucket,
  uploadImageToStorage,
  validateImageFile,
} from "@/lib/storage";

interface ImageUploaderProps {
  bucket: StorageBucket;
  currentImageUrl: string;
  onImageUploaded: (url: string) => void;
  onImageRemoved?: () => void;
  label?: string;
  identifier?: string;
  aspectRatio?: "banner" | "dish" | "square";
  hint?: string;
}

export default function ImageUploader({
  bucket,
  currentImageUrl,
  onImageUploaded,
  onImageRemoved,
  label = "Upload Image",
  identifier,
  aspectRatio = "banner",
  hint = "Supports JPEG, PNG, WebP, GIF, AVIF up to 5 MB",
}: ImageUploaderProps) {
  const [activeTab, setActiveTab] = useState<"upload" | "url">("upload");
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [directUrl, setDirectUrl] = useState(currentImageUrl || "");

  const fileInputRef = useRef<HTMLInputElement>(null);

  const displayImage = localPreview || currentImageUrl;

  const handleFile = async (file: File) => {
    setErrorMessage(null);

    // Validate
    const validation = validateImageFile(file);
    if (!validation.valid) {
      setErrorMessage(validation.error || "Invalid file.");
      return;
    }

    // Local thumbnail preview
    const previewUrl = URL.createObjectURL(file);
    setLocalPreview(previewUrl);

    try {
      setUploading(true);
      const { url } = await uploadImageToStorage(file, bucket, identifier);
      onImageUploaded(url);
      setDirectUrl(url);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to upload image.";
      setErrorMessage(msg);
      // Revert preview on failure
      setLocalPreview(null);
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setDragOver(false);

      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        const file = e.dataTransfer.files[0];
        handleFile(file);
      }
    },
    [bucket, identifier]
  );

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleRemove = () => {
    setLocalPreview(null);
    setDirectUrl("");
    setErrorMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (onImageRemoved) {
      onImageRemoved();
    }
  };

  const handleApplyDirectUrl = () => {
    if (directUrl.trim()) {
      setLocalPreview(null);
      setErrorMessage(null);
      onImageUploaded(directUrl.trim());
    }
  };

  const aspectClass =
    aspectRatio === "banner"
      ? "h-40 sm:h-48"
      : aspectRatio === "dish"
      ? "h-36 sm:h-44"
      : "h-32 sm:h-36 w-32 sm:w-36";

  return (
    <div className="space-y-3">
      {/* Header and Switch Tabs */}
      <div className="flex items-center justify-between">
        <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
          {label}
        </label>
        <div className="flex items-center gap-1 p-0.5 bg-gray-100 rounded-lg text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setActiveTab("upload")}
            className={`px-2.5 py-1 rounded-md transition-all ${
              activeTab === "upload"
                ? "bg-white text-[#FF6B35] shadow-xs font-bold"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            Upload File
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("url")}
            className={`px-2.5 py-1 rounded-md transition-all ${
              activeTab === "url"
                ? "bg-white text-[#FF6B35] shadow-xs font-bold"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            Paste URL
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 text-xs text-red-700">
          <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
          <span className="leading-snug">{errorMessage}</span>
        </div>
      )}

      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={ALLOWED_IMAGE_TYPES.join(",")}
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files[0]) {
            handleFile(e.target.files[0]);
          }
        }}
      />

      {activeTab === "upload" ? (
        <>
          {displayImage ? (
            /* Uploaded Image Preview & Management Card */
            <div className="relative rounded-2xl overflow-hidden border border-gray-200 bg-gray-50 group shadow-xs">
              <div className={`relative w-full ${aspectClass} overflow-hidden`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={displayImage}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />

                {/* Uploading Overlay */}
                {uploading && (
                  <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center text-white gap-2">
                    <Loader2 className="w-6 h-6 text-[#FF6B35] animate-spin" />
                    <span className="text-xs font-bold">
                      Uploading to Supabase Storage...
                    </span>
                  </div>
                )}

                {/* Storage Bucket Badge */}
                {!uploading && (
                  <div className="absolute top-2.5 left-2.5 bg-black/70 backdrop-blur-xs text-white text-[10px] font-mono px-2 py-0.5 rounded-md flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <span>{bucket}</span>
                  </div>
                )}
              </div>

              {/* Action Toolbar */}
              <div className="p-2.5 bg-white border-t border-gray-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-semibold text-gray-700 transition-colors flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-gray-500" />
                  <span>Replace Image</span>
                </button>

                <button
                  type="button"
                  onClick={handleRemove}
                  disabled={uploading}
                  className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-xs font-semibold text-red-600 transition-colors flex items-center gap-1.5"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ) : (
            /* Drag and Drop Zone */
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-2xl border-2 border-dashed p-6 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-3 ${
                dragOver
                  ? "border-[#FF6B35] bg-orange-50/50 scale-[1.01]"
                  : "border-gray-300 hover:border-[#FF6B35]/60 hover:bg-orange-50/20 bg-gray-50/50"
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-orange-100/80 text-[#FF6B35] flex items-center justify-center shadow-xs">
                {uploading ? (
                  <Loader2 className="w-6 h-6 animate-spin" />
                ) : (
                  <Upload className="w-6 h-6" />
                )}
              </div>

              <div>
                <p className="text-xs font-bold text-[#202020]">
                  {uploading
                    ? "Uploading image..."
                    : "Drag & drop image here, or click to browse"}
                </p>
                <p className="text-[11px] text-gray-500 mt-1">{hint}</p>
              </div>
            </div>
          )}
        </>
      ) : (
        /* Direct URL Input Mode */
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <LinkIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="url"
                placeholder="https://images.unsplash.com/photo-..."
                value={directUrl}
                onChange={(e) => setDirectUrl(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-gray-200 text-xs text-[#202020] placeholder:text-gray-400 focus:outline-none focus:border-[#FF6B35]"
              />
            </div>
            <button
              type="button"
              onClick={handleApplyDirectUrl}
              className="px-4 py-2.5 rounded-xl bg-[#FF6B35] hover:bg-[#e85a26] text-white text-xs font-bold transition-colors"
            >
              Apply
            </button>
          </div>

          {currentImageUrl && (
            <div className="relative rounded-xl overflow-hidden border border-gray-200 bg-gray-50">
              <div className={`relative w-full ${aspectClass}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={currentImageUrl}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
];
