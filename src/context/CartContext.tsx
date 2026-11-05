"use client";

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";
import type { Dish } from "@/lib/data";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/context/AuthContext";
import CartDrawer from "@/components/CartDrawer";
import RestaurantConflictModal from "@/components/RestaurantConflictModal";
import AuthRequiredModal from "@/components/AuthRequiredModal";

export interface CartDish extends Dish {
  restaurantId?: string;
}

export interface CartItem {
  dish: CartDish;
  quantity: number;
}

interface ConflictState {
  pendingDish: CartDish;
  currentRestaurantName: string;
  newRestaurantName: string;
}

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  totalPrice: number;
  restaurantId: string | null;
  restaurantName: string | null;
  isLoading: boolean;
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (dish: CartDish) => Promise<boolean>;
  removeItem: (dishId: string) => Promise<void>;
  updateQuantity: (dishId: string, qty: number) => Promise<void>;
  clearCart: () => Promise<void>;
}

const RESTAURANT_NAME_TO_ID: Record<string, string> = {
  "The Spice Route": "r1",
  "Pizza Bella": "r2",
  "Burger Barn": "r3",
  "Golden Dragon": "r4",
  "Paradise Biryani": "r5",
  "Sweet Treats": "r6",
  "Green Bowl": "r7",
};

const RESTAURANT_ID_TO_NAME: Record<string, string> = {
  r1: "The Spice Route",
  r2: "Pizza Bella",
  r3: "Burger Barn",
  r4: "Golden Dragon",
  r5: "Paradise Biryani",
  r6: "Sweet Treats",
  r7: "Green Bowl",
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  const [items, setItems] = useState<CartItem[]>([]);
  const [cartId, setCartId] = useState<string | null>(null);
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [restaurantName, setRestaurantName] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Modal states
  const [conflictState, setConflictState] = useState<ConflictState | null>(null);
  const [authPromptOpen, setAuthPromptOpen] = useState<boolean>(false);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  /**
   * Helper: Discovers or creates customer cart in public.carts
   */
  const getOrCreateCart = useCallback(
    async (userId: string): Promise<{ id: string; restaurant_id: string | null }> => {
      const { data, error } = (await supabase
        .from("carts")
        .select("id, restaurant_id")
        .eq("user_id", userId)
        .maybeSingle()) as unknown as {
        data: { id: string; restaurant_id: string | null } | null;
        error: { message: string } | null;
      };

      if (!error && data) {
        return data;
      }

      // Create cart if not found
      const { data: newCart, error: createError } = (await (supabase
        .from("carts") as any)
        .insert({ user_id: userId })
        .select("id, restaurant_id")
        .single()) as unknown as {
        data: { id: string; restaurant_id: string | null } | null;
        error: { message: string } | null;
      };

      if (createError || !newCart) {
        throw new Error(createError?.message || "Failed to initialize cart");
      }

      return newCart;
    },
    []
  );

  /**
   * Loads customer cart & items from Supabase
   */
  const loadCartFromSupabase = useCallback(async () => {
    if (!user) {
      setItems([]);
      setCartId(null);
      setRestaurantId(null);
      setRestaurantName(null);
      return;
    }

    try {
      setIsLoading(true);
      const cart = await getOrCreateCart(user.id);
      setCartId(cart.id);
      setRestaurantId(cart.restaurant_id);
      if (cart.restaurant_id) {
        setRestaurantName(RESTAURANT_ID_TO_NAME[cart.restaurant_id] || "Restaurant");
      }

      // Fetch cart items
      const { data: cartItemsData, error: itemsError } = (await supabase
        .from("cart_items")
        .select("id, menu_item_id, quantity, notes")
        .eq("cart_id", cart.id)) as unknown as {
        data: Array<{
          id: string;
          menu_item_id: string;
          quantity: number;
          notes: string | null;
        }> | null;
        error: { message: string } | null;
      };

      if (itemsError || !cartItemsData || cartItemsData.length === 0) {
        setItems([]);
        setIsLoading(false);
        return;
      }

      // Fetch details for the menu items in the cart
      const itemIds = cartItemsData.map((ci) => ci.menu_item_id);
      const { data: menuItemsData } = (await supabase
        .from("menu_items")
        .select(
          "id, name, description, price, rating, review_count, image_url, category_id, restaurant_id, is_veg, is_bestseller, is_spicy, restaurants(name)"
        )
        .in("id", itemIds)) as unknown as {
        data: Array<{
          id: string;
          name: string;
          description: string;
          price: number;
          rating: number;
          review_count: number;
          image_url: string;
          category_id: string;
          restaurant_id: string;
          is_veg: boolean;
          is_bestseller: boolean;
          is_spicy: boolean;
          restaurants?: { name?: string | null } | null;
        }> | null;
      };

      const parsedItems: CartItem[] = cartItemsData.map((ci) => {
        const mi = menuItemsData?.find((m) => m.id === ci.menu_item_id);
        const joinedRest = mi?.restaurants as { name?: string } | null;
        const restName =
          joinedRest?.name ||
          (mi?.restaurant_id ? RESTAURANT_ID_TO_NAME[mi.restaurant_id] : null) ||
          "CraveCart Kitchen";

        return {
          dish: {
            id: ci.menu_item_id,
            name: mi?.name || "Dish",
            description: mi?.description || "",
            price: Number(mi?.price) || 0,
            rating: Number(mi?.rating) || 4.5,
            reviewCount: mi?.review_count || 0,
            imageUrl: mi?.image_url || "",
            category: mi?.category_id || "",
            restaurantId: mi?.restaurant_id || cart.restaurant_id || undefined,
            restaurantName: restName,
            isVeg: Boolean(mi?.is_veg),
            isBestseller: Boolean(mi?.is_bestseller),
            isSpicy: Boolean(mi?.is_spicy),
          },
          quantity: ci.quantity,
        };
      });

      setItems(parsedItems);

      // If active items exist, resolve restaurant name
      if (parsedItems.length > 0 && parsedItems[0].dish.restaurantName) {
        setRestaurantName(parsedItems[0].dish.restaurantName);
        if (parsedItems[0].dish.restaurantId) {
          setRestaurantId(parsedItems[0].dish.restaurantId);
        }
      }

      setIsLoading(false);
    } catch (err) {
      console.warn("Could not load cart from Supabase:", err);
      setIsLoading(false);
    }
  }, [user, getOrCreateCart]);

  // Sync cart when authentication changes
  useEffect(() => {
    loadCartFromSupabase();
  }, [loadCartFromSupabase]);

  /**
   * Add Item to Cart (with Auth & One-Restaurant validations)
   */
  const addItem = useCallback(
    async (dish: CartDish): Promise<boolean> => {
      // 1. Verify Authentication
      if (!user) {
        setAuthPromptOpen(true);
        return false;
      }

      const targetRestaurantId =
        dish.restaurantId ||
        RESTAURANT_NAME_TO_ID[dish.restaurantName] ||
        "r1";
      const targetRestaurantName =
        dish.restaurantName ||
        RESTAURANT_ID_TO_NAME[targetRestaurantId] ||
        "Restaurant";

      // 2. Validate One-Restaurant-Per-Cart Policy
      if (
        items.length > 0 &&
        restaurantId &&
        restaurantId !== targetRestaurantId
      ) {
        setConflictState({
          pendingDish: dish,
          currentRestaurantName: restaurantName || "current restaurant",
          newRestaurantName: targetRestaurantName,
        });
        return false;
      }

      try {
        let activeCartId = cartId;
        if (!activeCartId) {
          const cart = await getOrCreateCart(user.id);
          activeCartId = cart.id;
          setCartId(cart.id);
        }

        const existing = items.find((i) => i.dish.id === dish.id);
        const newQty = existing ? Math.min(existing.quantity + 1, 50) : 1;

        // Optimistic UI update
        if (existing) {
          setItems((prev) =>
            prev.map((i) =>
              i.dish.id === dish.id ? { ...i, quantity: newQty } : i
            )
          );
        } else {
          setItems((prev) => [...prev, { dish, quantity: 1 }]);
          setRestaurantId(targetRestaurantId);
          setRestaurantName(targetRestaurantName);
        }

        // Update restaurant_id on parent carts table if first item
        if (!restaurantId || items.length === 0) {
          await (supabase.from("carts") as any)
            .update({ restaurant_id: targetRestaurantId })
            .eq("id", activeCartId);
        }

        // Upsert into cart_items
        await (supabase.from("cart_items") as any).upsert(
          {
            cart_id: activeCartId,
            menu_item_id: dish.id,
            quantity: newQty,
          },
          { onConflict: "cart_id, menu_item_id" }
        );

        return true;
      } catch (err) {
        console.error("Failed to add item to Supabase cart:", err);
        // Rollback on critical error
        loadCartFromSupabase();
        return false;
      }
    },
    [user, items, restaurantId, restaurantName, cartId, getOrCreateCart, loadCartFromSupabase]
  );

  /**
   * Update Item Quantity
   */
  const updateQuantity = useCallback(
    async (dishId: string, qty: number) => {
      if (!user || !cartId) return;

      const currentItem = items.find((i) => i.dish.id === dishId);
      if (!currentItem) return;

      if (qty <= 0) {
        // Optimistic removal
        const remaining = items.filter((i) => i.dish.id !== dishId);
        setItems(remaining);

        await supabase
          .from("cart_items")
          .delete()
          .eq("cart_id", cartId)
          .eq("menu_item_id", dishId);

        // If cart is now empty, clear restaurant association
        if (remaining.length === 0) {
          setRestaurantId(null);
          setRestaurantName(null);
          await (supabase.from("carts") as any)
            .update({ restaurant_id: null })
            .eq("id", cartId);
        }
      } else {
        const clampedQty = Math.min(Math.max(1, qty), 50);
        setItems((prev) =>
          prev.map((i) =>
            i.dish.id === dishId ? { ...i, quantity: clampedQty } : i
          )
        );

        await (supabase.from("cart_items") as any)
          .update({ quantity: clampedQty })
          .eq("cart_id", cartId)
          .eq("menu_item_id", dishId);
      }
    },
    [user, cartId, items]
  );

  /**
   * Remove Item from Cart
   */
  const removeItem = useCallback(
    async (dishId: string) => {
      await updateQuantity(dishId, 0);
    },
    [updateQuantity]
  );

  /**
   * Clear entire cart
   */
  const clearCart = useCallback(async () => {
    setItems([]);
    setRestaurantId(null);
    setRestaurantName(null);

    if (user && cartId) {
      try {
        await supabase
          .from("cart_items")
          .delete()
          .eq("cart_id", cartId);

        await (supabase.from("carts") as any)
          .update({ restaurant_id: null })
          .eq("id", cartId);
      } catch (err) {
        console.error("Error clearing cart in Supabase:", err);
      }
    }
  }, [user, cartId]);

  /**
   * Handle restaurant conflict modal actions
   */
  const handleConfirmReplace = useCallback(async () => {
    if (conflictState) {
      const pending = conflictState.pendingDish;
      setConflictState(null);
      await clearCart();
      await addItem(pending);
    }
  }, [conflictState, clearCart, addItem]);

  const handleCancelConflict = useCallback(() => {
    setConflictState(null);
  }, []);

  const totalCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const totalPrice = items.reduce(
    (sum, i) => sum + i.dish.price * i.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        totalCount,
        totalPrice,
        restaurantId,
        restaurantName,
        isLoading,
        isOpen,
        openCart,
        closeCart,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
      }}
    >
      {children}

      {/* Global Cart Drawer */}
      <CartDrawer />

      {/* Restaurant Conflict Modal */}
      {conflictState && (
        <RestaurantConflictModal
          isOpen={true}
          currentRestaurantName={conflictState.currentRestaurantName}
          newRestaurantName={conflictState.newRestaurantName}
          onConfirmReplace={handleConfirmReplace}
          onCancel={handleCancelConflict}
        />
      )}

      {/* Auth Required Modal */}
      <AuthRequiredModal
        isOpen={authPromptOpen}
        onClose={() => setAuthPromptOpen(false)}
      />
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
