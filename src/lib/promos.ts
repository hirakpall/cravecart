/**
 * CraveCart Promo Codes Configuration & Validation
 *
 * Centralized promotional offers.
 *
 * NOTE: The PostgreSQL `create_order_checkout` RPC server-side logic
 * validates and applies promo codes directly in the database.
 * Currently, the active server-backed code is `CRAVE40`.
 */

export interface PromoOffer {
  code: string;
  title: string;
  description: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  maxDiscount?: number;
  minOrderValue: number;
  serverSupported: boolean;
}

export const PROMO_OFFERS: Record<string, PromoOffer> = {
  CRAVE40: {
    code: "CRAVE40",
    title: "40% OFF",
    description: "40% off up to ₹100 on orders above ₹299",
    discountType: "percentage",
    discountValue: 40,
    maxDiscount: 100,
    minOrderValue: 299,
    serverSupported: true,
  },
  WELCOME10: {
    code: "WELCOME10",
    title: "10% OFF",
    description: "10% off on orders above ₹199 (Coming soon)",
    discountType: "percentage",
    discountValue: 10,
    minOrderValue: 199,
    serverSupported: false,
  },
  CRAVE50: {
    code: "CRAVE50",
    title: "Flat ₹50 OFF",
    description: "Flat ₹50 off on orders above ₹249 (Coming soon)",
    discountType: "fixed",
    discountValue: 50,
    minOrderValue: 249,
    serverSupported: false,
  },
};

export interface PromoValidationResult {
  valid: boolean;
  code: string;
  discount: number;
  message: string;
  serverSupported: boolean;
}

/**
 * Validates a promo code against the current subtotal and computes the discount.
 */
export function validatePromoCode(
  inputCode: string,
  subtotal: number
): PromoValidationResult {
  const normalized = inputCode.trim().toUpperCase();

  if (!normalized) {
    return {
      valid: false,
      code: "",
      discount: 0,
      message: "Please enter a coupon code.",
      serverSupported: false,
    };
  }

  const offer = PROMO_OFFERS[normalized];

  if (!offer) {
    return {
      valid: false,
      code: normalized,
      discount: 0,
      message: `Coupon "${normalized}" is not valid. Try using CRAVE40.`,
      serverSupported: false,
    };
  }

  if (subtotal < offer.minOrderValue) {
    return {
      valid: false,
      code: normalized,
      discount: 0,
      message: `Coupon "${normalized}" requires a minimum order value of ₹${offer.minOrderValue}. Add items worth ₹${(
        offer.minOrderValue - subtotal
      ).toFixed(0)} more!`,
      serverSupported: offer.serverSupported,
    };
  }

  // If promo is not yet activated on the database RPC
  if (!offer.serverSupported) {
    return {
      valid: false,
      code: normalized,
      discount: 0,
      message: `Coupon "${normalized}" is pending database activation. Use active coupon CRAVE40 instead!`,
      serverSupported: false,
    };
  }

  // Calculate discount for CRAVE40 matching Postgres ROUND((v_subtotal * 0.40)::numeric, 2)
  let discount = 0;
  if (offer.discountType === "percentage") {
    const rawDiscount = (subtotal * offer.discountValue) / 100;
    discount = Math.round(rawDiscount * 100) / 100;
    if (offer.maxDiscount) {
      discount = Math.min(discount, offer.maxDiscount);
    }
  } else {
    discount = offer.discountValue;
  }

  // Ensure discount doesn't exceed subtotal
  discount = Math.min(discount, subtotal);

  return {
    valid: true,
    code: normalized,
    discount,
    message: `Coupon "${normalized}" applied successfully! You saved ₹${discount.toFixed(
      2
    )}.`,
    serverSupported: true,
  };
}
