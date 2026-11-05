"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Home,
  Briefcase,
  MapPin,
  Plus,
  Check,
  Edit2,
  Trash2,
  AlertCircle,
  X,
  Loader2,
  Sparkles,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import type { Database } from "@/types/database.types";

export type AddressRow = Database["public"]["Tables"]["addresses"]["Row"];

interface AddressManagerProps {
  selectedAddressId: string | null;
  onSelectAddress: (address: AddressRow) => void;
}

interface AddressFormData {
  recipient_name: string;
  recipient_phone: string;
  label: "Home" | "Work" | "Other";
  street_address: string;
  landmark: string;
  city: string;
  state: string;
  postal_code: string;
  is_default: boolean;
}

const INITIAL_FORM: AddressFormData = {
  recipient_name: "",
  recipient_phone: "",
  label: "Home",
  street_address: "",
  landmark: "",
  city: "Kolkata",
  state: "West Bengal",
  postal_code: "",
  is_default: false,
};

export default function AddressManager({
  selectedAddressId,
  onSelectAddress,
}: AddressManagerProps) {
  const { user, profile } = useAuth();

  const [addresses, setAddresses] = useState<AddressRow[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [formData, setFormData] = useState<AddressFormData>(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof AddressFormData, string>>>({});
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  /**
   * Fetch saved addresses from Supabase
   */
  const loadAddresses = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);
      const { data, error } = (await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", user.id)
        .order("is_default", { ascending: false })
        .order("created_at", { ascending: false })) as unknown as {
        data: AddressRow[] | null;
        error: { message: string } | null;
      };

      if (error) {
        console.error("Error loading addresses:", error);
        setErrorMessage("Could not load saved addresses. Please try again.");
      } else if (data) {
        setAddresses(data);
        // Automatically select default address if nothing is selected
        if (!selectedAddressId && data.length > 0) {
          const defaultAddr = data.find((a) => a.is_default) || data[0];
          onSelectAddress(defaultAddr);
        }
      }
    } catch (err) {
      console.error("Unexpected error loading addresses:", err);
    } finally {
      setLoading(false);
    }
  }, [user, selectedAddressId, onSelectAddress]);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  /**
   * Validate Form
   */
  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof AddressFormData, string>> = {};

    if (!formData.recipient_name.trim()) {
      errors.recipient_name = "Full name is required";
    }

    const cleanPhone = formData.recipient_phone.replace(/\D/g, "");
    if (!cleanPhone || cleanPhone.length < 10) {
      errors.recipient_phone = "Valid 10-digit phone number is required";
    }

    if (!formData.street_address.trim()) {
      errors.street_address = "Street address / flat details are required";
    }

    if (!formData.city.trim()) {
      errors.city = "City is required";
    }

    if (!formData.state.trim()) {
      errors.state = "State is required";
    }

    const cleanPin = formData.postal_code.replace(/\D/g, "");
    if (!cleanPin || cleanPin.length !== 6) {
      errors.postal_code = "Valid 6-digit postal PIN code is required";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  /**
   * Open form to Add Address
   */
  const handleOpenAdd = () => {
    setEditingAddressId(null);
    setFormData({
      ...INITIAL_FORM,
      recipient_name: profile?.full_name || "",
      recipient_phone: profile?.phone || "",
      is_default: addresses.length === 0, // auto default if first address
    });
    setFormErrors({});
    setErrorMessage(null);
    setModalOpen(true);
  };

  /**
   * Open form to Edit Address
   */
  const handleOpenEdit = (addr: AddressRow) => {
    setEditingAddressId(addr.id);
    setFormData({
      recipient_name: addr.recipient_name,
      recipient_phone: addr.recipient_phone,
      label: (addr.label as "Home" | "Work" | "Other") || "Home",
      street_address: addr.street_address,
      landmark: addr.landmark || "",
      city: addr.city,
      state: addr.state,
      postal_code: addr.postal_code,
      is_default: addr.is_default,
    });
    setFormErrors({});
    setErrorMessage(null);
    setModalOpen(true);
  };

  /**
   * Save Address (Insert or Update)
   */
  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!validateForm()) return;

    try {
      setSubmitting(true);
      setErrorMessage(null);

      // If marked as default, unset other addresses
      if (formData.is_default) {
        await (supabase.from("addresses") as any)
          .update({ is_default: false })
          .eq("user_id", user.id);
      }

      if (editingAddressId) {
        // Update existing
        const { error } = await (supabase.from("addresses") as any)
          .update({
            recipient_name: formData.recipient_name.trim(),
            recipient_phone: formData.recipient_phone.trim(),
            label: formData.label,
            street_address: formData.street_address.trim(),
            landmark: formData.landmark.trim() || null,
            city: formData.city.trim(),
            state: formData.state.trim(),
            postal_code: formData.postal_code.trim(),
            is_default: formData.is_default,
          })
          .eq("id", editingAddressId)
          .eq("user_id", user.id);

        if (error) throw error;
      } else {
        // Insert new
        const { data: newAddr, error } = (await (supabase.from("addresses") as any)
          .insert({
            user_id: user.id,
            recipient_name: formData.recipient_name.trim(),
            recipient_phone: formData.recipient_phone.trim(),
            label: formData.label,
            street_address: formData.street_address.trim(),
            landmark: formData.landmark.trim() || null,
            city: formData.city.trim(),
            state: formData.state.trim(),
            postal_code: formData.postal_code.trim(),
            is_default: formData.is_default,
          })
          .select()
          .single()) as unknown as {
          data: AddressRow | null;
          error: { message: string } | null;
        };

        if (error) throw error;
        if (newAddr) {
          onSelectAddress(newAddr);
        }
      }

      setModalOpen(false);
      await loadAddresses();
    } catch (err: unknown) {
      console.error("Failed to save address:", err);
      const msg = err instanceof Error ? err.message : "Failed to save address";
      setErrorMessage(msg);
    } finally {
      setSubmitting(false);
    }
  };

  /**
   * Delete Address
   */
  const handleDeleteAddress = async (id: string) => {
    if (!user) return;
    try {
      const { error } = await supabase
        .from("addresses")
        .delete()
        .eq("id", id)
        .eq("user_id", user.id);

      if (error) throw error;

      setDeleteConfirmId(null);
      const remaining = addresses.filter((a) => a.id !== id);
      setAddresses(remaining);

      // If deleted address was selected, reassign selection
      if (selectedAddressId === id) {
        if (remaining.length > 0) {
          onSelectAddress(remaining[0]);
        }
      }
    } catch (err: unknown) {
      console.error("Failed to delete address:", err);
      const msg = err instanceof Error ? err.message : "Failed to delete address";
      setErrorMessage(msg);
    }
  };

  const getLabelIcon = (label: string) => {
    switch (label) {
      case "Home":
        return <Home className="w-4 h-4 text-[#FF6B35]" />;
      case "Work":
        return <Briefcase className="w-4 h-4 text-blue-600" />;
      default:
        return <MapPin className="w-4 h-4 text-purple-600" />;
    }
  };

  return (
    <div className="bg-white rounded-[28px] p-6 sm:p-7 border border-[#F0E4D8] shadow-premium space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between pb-3.5 border-b border-[#F5EBE1]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-orange-50 flex items-center justify-center text-[#FF6B35] shadow-xs">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-[#202020] tracking-tight">Delivery Address</h2>
            <p className="text-xs text-gray-500">Choose where your order should be delivered</p>
          </div>
        </div>

        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-black text-[#FF6B35] bg-orange-50 hover:bg-orange-100/80 rounded-xl transition-all duration-200 cursor-pointer shadow-xs active:scale-95"
        >
          <Plus className="w-4 h-4" />
          Add Address
        </button>
      </div>

      {/* Global Error Banner */}
      {errorMessage && (
        <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMessage}</span>
          <button
            onClick={() => setErrorMessage(null)}
            className="ml-auto text-red-500 hover:text-red-700"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Address List */}
      {loading ? (
        <div className="py-8 flex flex-col items-center justify-center gap-2 text-gray-400">
          <Loader2 className="w-6 h-6 animate-spin text-[#FF6B35]" />
          <span className="text-xs">Loading your saved addresses...</span>
        </div>
      ) : addresses.length === 0 ? (
        <div className="py-8 text-center bg-[#FFF9F3] rounded-2xl border border-dashed border-orange-200 p-6 space-y-3">
          <div className="w-12 h-12 mx-auto rounded-full bg-orange-100 flex items-center justify-center text-[#FF6B35]">
            <MapPin className="w-6 h-6" />
          </div>
          <div>
            <p className="font-bold text-sm text-[#202020]">No delivery address saved yet</p>
            <p className="text-xs text-gray-500 mt-0.5">
              Please add an address to proceed with your order
            </p>
          </div>
          <button
            onClick={handleOpenAdd}
            className="btn-primary text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            Add First Address
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {addresses.map((addr) => {
            const isSelected = selectedAddressId === addr.id;

            return (
              <div
                key={addr.id}
                onClick={() => onSelectAddress(addr)}
                className={`relative p-4 rounded-2xl border-2 cursor-pointer transition-all duration-200 text-left ${
                  isSelected
                    ? "border-[#FF6B35] bg-orange-50/20 shadow-sm"
                    : "border-gray-100 hover:border-gray-200 bg-white"
                }`}
              >
                {/* Top Label & Actions */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-gray-50 flex items-center justify-center">
                      {getLabelIcon(addr.label)}
                    </div>
                    <span className="text-xs font-bold text-[#202020]">
                      {addr.label}
                    </span>
                    {addr.is_default && (
                      <span className="bg-gray-100 text-gray-600 text-[10px] font-bold px-2 py-0.5 rounded-full">
                        DEFAULT
                      </span>
                    )}
                  </div>

                  {/* Radio / Selection Indicator */}
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all ${
                      isSelected
                        ? "bg-[#FF6B35] border-[#FF6B35] text-white shadow-sm"
                        : "border-gray-300 bg-white"
                    }`}
                  >
                    {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                  </div>
                </div>

                {/* Recipient info */}
                <div className="text-xs text-[#202020] font-bold">
                  {addr.recipient_name}
                  <span className="ml-2 font-normal text-gray-500">
                    {addr.recipient_phone}
                  </span>
                </div>

                {/* Street & Postal */}
                <p className="text-xs text-gray-600 leading-relaxed mt-1 line-clamp-2">
                  {addr.street_address}
                  {addr.landmark ? `, Near ${addr.landmark}` : ""}, {addr.city},{" "}
                  {addr.state} - {addr.postal_code}
                </p>

                {/* Edit & Delete Actions */}
                <div className="flex items-center justify-end gap-2 mt-3 pt-2.5 border-t border-gray-100 text-xs">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleOpenEdit(addr);
                    }}
                    className="p-1.5 text-gray-400 hover:text-[#FF6B35] transition-colors rounded-lg hover:bg-orange-50"
                    title="Edit address"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  {deleteConfirmId === addr.id ? (
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1.5 bg-red-50 p-1 rounded-lg"
                    >
                      <button
                        onClick={() => handleDeleteAddress(addr.id)}
                        className="text-[10px] font-bold text-red-600 hover:underline px-1"
                      >
                        Confirm
                      </button>
                      <button
                        onClick={() => setDeleteConfirmId(null)}
                        className="text-[10px] text-gray-400 hover:text-gray-600"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteConfirmId(addr.id);
                      }}
                      className="p-1.5 text-gray-400 hover:text-red-500 transition-colors rounded-lg hover:bg-red-50"
                      title="Delete address"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Address Form Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto animate-scale-in">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-4 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-orange-50 flex items-center justify-center text-[#FF6B35]">
                  <Sparkles className="w-4 h-4" />
                </div>
                <h3 className="text-base font-black text-[#202020]">
                  {editingAddressId ? "Edit Delivery Address" : "Add New Delivery Address"}
                </h3>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="w-8 h-8 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveAddress} className="space-y-4 pt-4">
              {/* Address Label Selector */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Save Address As
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(["Home", "Work", "Other"] as const).map((lbl) => (
                    <button
                      key={lbl}
                      type="button"
                      onClick={() => setFormData({ ...formData, label: lbl })}
                      className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                        formData.label === lbl
                          ? "border-[#FF6B35] bg-orange-50 text-[#FF6B35] shadow-xs"
                          : "border-gray-200 text-gray-600 hover:bg-gray-50"
                      }`}
                    >
                      {getLabelIcon(lbl)}
                      {lbl}
                    </button>
                  ))}
                </div>
              </div>

              {/* Name & Phone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Contact Person Name *
                  </label>
                  <input
                    type="text"
                    value={formData.recipient_name}
                    onChange={(e) =>
                      setFormData({ ...formData, recipient_name: e.target.value })
                    }
                    placeholder="e.g. Rahul Sharma"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs text-[#202020] outline-none transition-colors ${
                      formErrors.recipient_name
                        ? "border-red-400 bg-red-50/20"
                        : "border-gray-200 focus:border-[#FF6B35]"
                    }`}
                  />
                  {formErrors.recipient_name && (
                    <p className="text-[10px] text-red-500 mt-1 font-medium">
                      {formErrors.recipient_name}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    Phone Number (10 Digits) *
                  </label>
                  <input
                    type="tel"
                    value={formData.recipient_phone}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        recipient_phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                      })
                    }
                    placeholder="9876543210"
                    className={`w-full px-3.5 py-2.5 rounded-xl border text-xs text-[#202020] outline-none transition-colors ${
                      formErrors.recipient_phone
                        ? "border-red-400 bg-red-50/20"
                        : "border-gray-200 focus:border-[#FF6B35]"
                    }`}
                  />
                  {formErrors.recipient_phone && (
                    <p className="text-[10px] text-red-500 mt-1 font-medium">
                      {formErrors.recipient_phone}
                    </p>
                  )}
                </div>
              </div>

              {/* Street Address */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Flat / House No. / Building / Street *
                </label>
                <textarea
                  rows={2}
                  value={formData.street_address}
                  onChange={(e) =>
                    setFormData({ ...formData, street_address: e.target.value })
                  }
                  placeholder="e.g. Flat 4B, Greenfield Heights, 12 Park Street"
                  className={`w-full px-3.5 py-2.5 rounded-xl border text-xs text-[#202020] outline-none transition-colors resize-none ${
                    formErrors.street_address
                      ? "border-red-400 bg-red-50/20"
                      : "border-gray-200 focus:border-[#FF6B35]"
                  }`}
                />
                {formErrors.street_address && (
                  <p className="text-[10px] text-red-500 mt-0.5 font-medium">
                    {formErrors.street_address}
                  </p>
                )}
              </div>

              {/* Landmark */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Landmark (Optional)
                </label>
                <input
                  type="text"
                  value={formData.landmark}
                  onChange={(e) =>
                    setFormData({ ...formData, landmark: e.target.value })
                  }
                  placeholder="e.g. Near City Center Mall, Behind Metro Station"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:border-[#FF6B35] text-xs text-[#202020] outline-none transition-colors"
                />
              </div>

              {/* City, State, PIN */}
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) =>
                      setFormData({ ...formData, city: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:border-[#FF6B35] text-xs text-[#202020] outline-none"
                  />
                  {formErrors.city && (
                    <p className="text-[10px] text-red-500 mt-0.5">
                      {formErrors.city}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    State *
                  </label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) =>
                      setFormData({ ...formData, state: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-gray-200 focus:border-[#FF6B35] text-xs text-[#202020] outline-none"
                  />
                  {formErrors.state && (
                    <p className="text-[10px] text-red-500 mt-0.5">
                      {formErrors.state}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    PIN Code *
                  </label>
                  <input
                    type="text"
                    value={formData.postal_code}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        postal_code: e.target.value.replace(/\D/g, "").slice(0, 6),
                      })
                    }
                    placeholder="700016"
                    className={`w-full px-3 py-2 rounded-xl border text-xs text-[#202020] outline-none ${
                      formErrors.postal_code
                        ? "border-red-400"
                        : "border-gray-200 focus:border-[#FF6B35]"
                    }`}
                  />
                  {formErrors.postal_code && (
                    <p className="text-[10px] text-red-500 mt-0.5">
                      {formErrors.postal_code}
                    </p>
                  )}
                </div>
              </div>

              {/* Set Default Checkbox */}
              <label className="flex items-center gap-2 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={formData.is_default}
                  onChange={(e) =>
                    setFormData({ ...formData, is_default: e.target.checked })
                  }
                  className="w-4 h-4 rounded text-[#FF6B35] focus:ring-[#FF6B35] border-gray-300"
                />
                <span className="text-xs text-gray-700 font-medium select-none">
                  Make this my default delivery address
                </span>
              </label>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-md flex items-center gap-1.5 disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Save Address
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
