-- ==============================================================================
-- CRAVECART Phase 2.4: Production-Hardened Database Architecture Schema
-- Version: 2.4 (Schema Privilege Hardening, Refund Idempotency, Strict State Graph)
-- ==============================================================================

-- 1. Enable Required Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 2. Schema Privileges Hardening (Layer 0 Defense)
-- ==============================================================================

-- Explicitly revoke CREATE on the public schema from PUBLIC, anon, and authenticated
REVOKE CREATE ON SCHEMA public FROM PUBLIC, anon, authenticated;

-- Revoke default privileges for future objects created in the public schema
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated;

-- ==============================================================================
-- 3. Helper & Security Functions
-- ==============================================================================

-- 3.1 Automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 3.2 Hardened Admin Role Checker (Security Definer with safe search_path)
-- Returns false safely if unauthenticated, preventing RLS evaluation errors for anon
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

-- 3.3 Hardened Restaurant Owner Checker
CREATE OR REPLACE FUNCTION public.is_restaurant_owner(p_restaurant_id text)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.restaurants r
    JOIN public.profiles p ON p.id = auth.uid()
    WHERE r.id = p_restaurant_id
      AND r.owner_id = auth.uid()
      AND p.role IN ('restaurant_partner', 'admin')
  );
END;
$$;

REVOKE ALL ON FUNCTION public.is_restaurant_owner(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_restaurant_owner(text) TO anon, authenticated, service_role;

-- ==============================================================================
-- 4. Database Tables (10 Core Tables)
-- ==============================================================================

-- 4.1 PROFILES (Customer & Staff accounts synced with auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE NOT NULL,
  full_name text,
  phone text,
  avatar_url text,
  role text NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'restaurant_partner', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4.2 ADDRESSES (Delivery addresses)
CREATE TABLE IF NOT EXISTS public.addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Home' CHECK (label IN ('Home', 'Work', 'Other')),
  recipient_name text NOT NULL,
  recipient_phone text NOT NULL,
  street_address text NOT NULL,
  landmark text,
  city text NOT NULL DEFAULT 'Kolkata',
  state text NOT NULL DEFAULT 'West Bengal',
  postal_code text NOT NULL,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4.3 CATEGORIES (Matches Category in src/lib/data.ts)
CREATE TABLE IF NOT EXISTS public.categories (
  id text PRIMARY KEY,
  name text NOT NULL,
  emoji text NOT NULL,
  image_url text NOT NULL,
  color text NOT NULL DEFAULT '#FFF5EE',
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4.4 RESTAURANTS (Matches Restaurant in src/lib/data.ts)
CREATE TABLE IF NOT EXISTS public.restaurants (
  id text PRIMARY KEY,
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  cuisine text NOT NULL,
  rating numeric(2, 1) NOT NULL DEFAULT 4.5 CHECK (rating >= 1.0 AND rating <= 5.0),
  review_count integer NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  delivery_time_display text NOT NULL DEFAULT '25-35 mins',
  delivery_fee numeric(10, 2) NOT NULL DEFAULT 0.00 CHECK (delivery_fee >= 0),
  price_indicator text NOT NULL DEFAULT '₹₹',
  image_url text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  offer text,
  is_new boolean NOT NULL DEFAULT false,
  is_trending boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT true,
  primary_category_id text REFERENCES public.categories(id) ON DELETE SET NULL,
  owner_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4.5 MENU_ITEMS (Matches Dish in src/lib/data.ts)
CREATE TABLE IF NOT EXISTS public.menu_items (
  id text PRIMARY KEY,
  restaurant_id text NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  category_id text NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  name text NOT NULL,
  description text NOT NULL,
  price numeric(10, 2) NOT NULL CHECK (price >= 0),
  rating numeric(2, 1) NOT NULL DEFAULT 4.5 CHECK (rating >= 1.0 AND rating <= 5.0),
  review_count integer NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  image_url text NOT NULL,
  is_veg boolean NOT NULL DEFAULT true,
  is_bestseller boolean NOT NULL DEFAULT false,
  is_spicy boolean NOT NULL DEFAULT false,
  is_available boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4.6 CARTS (1 active cart per customer)
CREATE TABLE IF NOT EXISTS public.carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  restaurant_id text REFERENCES public.restaurants(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4.7 CART_ITEMS (Items in user's cart)
CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_id uuid NOT NULL REFERENCES public.carts(id) ON DELETE CASCADE,
  menu_item_id text NOT NULL REFERENCES public.menu_items(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0 AND quantity <= 50),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_cart_menu_item UNIQUE (cart_id, menu_item_id)
);

-- 4.8 ORDERS (Customer placed orders - RESTRICT preserves historical records)
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE NOT NULL,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  restaurant_id text NOT NULL REFERENCES public.restaurants(id) ON DELETE RESTRICT,
  delivery_address_id uuid REFERENCES public.addresses(id) ON DELETE SET NULL,
  delivery_address_snapshot jsonb NOT NULL,
  status text NOT NULL DEFAULT 'placed' CHECK (status IN ('placed', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled')),
  subtotal numeric(10, 2) NOT NULL CHECK (subtotal >= 0),
  delivery_fee numeric(10, 2) NOT NULL DEFAULT 0.00 CHECK (delivery_fee >= 0),
  discount_amount numeric(10, 2) NOT NULL DEFAULT 0.00 CHECK (discount_amount >= 0),
  promo_code text,
  tax_amount numeric(10, 2) NOT NULL DEFAULT 0.00 CHECK (tax_amount >= 0),
  total_amount numeric(10, 2) NOT NULL CHECK (total_amount >= 0),
  special_instructions text,
  estimated_delivery_time timestamptz,
  delivered_at timestamptz,
  cancelled_at timestamptz,
  cancellation_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4.9 ORDER_ITEMS (Historical frozen line items - RESTRICT preserves audit history)
CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  menu_item_id text REFERENCES public.menu_items(id) ON DELETE SET NULL,
  name text NOT NULL,
  price numeric(10, 2) NOT NULL CHECK (price >= 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  total_price numeric(10, 2) NOT NULL CHECK (total_price >= 0),
  is_veg boolean NOT NULL DEFAULT true,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4.10 PAYMENTS (Transaction settlements with retry and two-phase refund support)
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  payment_method text NOT NULL CHECK (payment_method IN ('upi', 'card', 'net_banking', 'cod', 'wallet')),
  provider text NOT NULL DEFAULT 'razorpay' CHECK (provider IN ('razorpay', 'stripe', 'cash_on_delivery', 'mock_gateway')),
  transaction_id text,
  refund_transaction_id text,
  amount numeric(10, 2) NOT NULL CHECK (amount >= 0),
  currency text NOT NULL DEFAULT 'INR',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'refund_pending', 'refunded')),
  attempt_number integer NOT NULL DEFAULT 1 CHECK (attempt_number >= 1),
  error_message text,
  metadata jsonb DEFAULT '{}'::jsonb,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ==============================================================================
-- 5. Indexes for Performance, Search & Anti-Fraud Integrity
-- ==============================================================================

CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);

CREATE INDEX IF NOT EXISTS idx_addresses_user_id ON public.addresses(user_id);
CREATE INDEX IF NOT EXISTS idx_addresses_user_default ON public.addresses(user_id, is_default);

CREATE INDEX IF NOT EXISTS idx_categories_is_active ON public.categories(is_active, display_order);

CREATE INDEX IF NOT EXISTS idx_restaurants_is_active ON public.restaurants(is_active);
CREATE INDEX IF NOT EXISTS idx_restaurants_owner_id ON public.restaurants(owner_id);
CREATE INDEX IF NOT EXISTS idx_restaurants_primary_category ON public.restaurants(primary_category_id);
CREATE INDEX IF NOT EXISTS idx_restaurants_tags ON public.restaurants USING GIN (tags);

CREATE INDEX IF NOT EXISTS idx_menu_items_restaurant ON public.menu_items(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_category ON public.menu_items(category_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_available ON public.menu_items(is_available);

CREATE INDEX IF NOT EXISTS idx_carts_user_id ON public.carts(user_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_cart_id ON public.cart_items(cart_id);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant_id ON public.orders(restaurant_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);

CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON public.payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_order_attempt ON public.payments(order_id, attempt_number);

-- Partial unique index: Guarantees EXACTLY ONE completed payment per order
CREATE UNIQUE INDEX IF NOT EXISTS uq_order_completed_payment ON public.payments(order_id) WHERE (status = 'completed');

-- Anti-Fraud Unique Index: Prevents the same gateway transaction ID from being claimed across multiple payments
CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_provider_transaction ON public.payments(provider, transaction_id) WHERE (transaction_id IS NOT NULL);

-- Anti-Fraud Unique Index: Prevents the same gateway refund transaction ID from being claimed across multiple refunds
CREATE UNIQUE INDEX IF NOT EXISTS uq_payments_provider_refund_transaction ON public.payments(provider, refund_transaction_id) WHERE (refund_transaction_id IS NOT NULL);

-- ==============================================================================
-- 6. Triggers for Timestamps, User Lifecycle & Cart Mutation Serialization
-- ==============================================================================

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_addresses_updated_at ON public.addresses;
CREATE TRIGGER trg_addresses_updated_at BEFORE UPDATE ON public.addresses FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at BEFORE UPDATE ON public.categories FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_restaurants_updated_at ON public.restaurants;
CREATE TRIGGER trg_restaurants_updated_at BEFORE UPDATE ON public.restaurants FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_menu_items_updated_at ON public.menu_items;
CREATE TRIGGER trg_menu_items_updated_at BEFORE UPDATE ON public.menu_items FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_carts_updated_at ON public.carts;
CREATE TRIGGER trg_carts_updated_at BEFORE UPDATE ON public.carts FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_cart_items_updated_at ON public.cart_items;
CREATE TRIGGER trg_cart_items_updated_at BEFORE UPDATE ON public.cart_items FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_payments_updated_at ON public.payments;
CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON public.payments FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Serialize cart item mutations against checkout:
-- Every insert, update, or delete on cart_items locks the parent cart row (FOR UPDATE)
-- Disallows transferring cart items across carts to maintain strict hierarchy
CREATE OR REPLACE FUNCTION public.lock_parent_cart_on_mutation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_cart_id uuid;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.cart_id <> OLD.cart_id THEN
    RAISE EXCEPTION 'Cart item transfer between carts is prohibited.';
  END IF;

  IF TG_OP = 'DELETE' THEN
    v_cart_id := OLD.cart_id;
  ELSE
    v_cart_id := NEW.cart_id;
  END IF;

  -- Acquire row lock on parent cart to serialize with checkout
  PERFORM 1 FROM public.carts WHERE id = v_cart_id FOR UPDATE;
  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_serialize_cart_mutation ON public.cart_items;
CREATE TRIGGER trg_serialize_cart_mutation
  BEFORE INSERT OR UPDATE OR DELETE ON public.cart_items
  FOR EACH ROW EXECUTE FUNCTION public.lock_parent_cart_on_mutation();

-- 6.2 Automatically create profile record on Supabase auth.users signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url, role)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'avatar_url',
    'customer'
  )
  ON CONFLICT (id) DO UPDATE
  SET
    email = EXCLUDED.email,
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url),
    updated_at = now();

  -- Automatically initialize an empty cart for the newly registered customer
  INSERT INTO public.carts (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 6.3 Hardened Anti-Privilege Escalation Trigger
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    -- Case 1: Verified platform administrator performing update
    IF public.is_admin() THEN
      RETURN NEW;
    END IF;

    -- Case 2: Trusted database administration session (SQL Editor with auth.uid() null or service_role key)
    IF (auth.uid() IS NULL OR (auth.jwt() ->> 'role') = 'service_role') THEN
      RETURN NEW;
    END IF;

    -- Case 3: Unauthorized customer self-promotion attempt
    RAISE EXCEPTION 'Unauthorized: only an administrator can change user roles.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- ==============================================================================
-- 7. Trusted PostgreSQL Functions (Checkout, Partner Status, Payment, Refund, Cancellation)
-- ==============================================================================

-- 7.1 TRANSACTION-SAFE CHECKOUT RPC (WITH CTE ROW LOCKING & SNAPSHOT AGGREGATION)
-- PostgreSQL does not permit FOR UPDATE directly on an aggregate query.
-- Locks parent cart FOR UPDATE first, then menu rows in a CTE, aggregating the locked snapshot.
-- Deadlock Elimination: Parent cart exclusive lock serializes all cart mutations; CTE does NOT lock ci rows.
CREATE OR REPLACE FUNCTION public.create_order_checkout(
  p_delivery_address_id uuid,
  p_special_instructions text DEFAULT NULL,
  p_promo_code text DEFAULT NULL,
  p_payment_method text DEFAULT 'card'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_cart_id uuid;
  v_restaurant_id text;
  v_restaurant record;
  v_address record;
  v_address_snapshot jsonb;
  v_items_snapshot jsonb := '[]'::jsonb;
  v_elem jsonb;
  v_subtotal numeric(10, 2) := 0.00;
  v_delivery_fee numeric(10, 2) := 0.00;
  v_discount_amount numeric(10, 2) := 0.00;
  v_tax_amount numeric(10, 2) := 0.00;
  v_total_amount numeric(10, 2) := 0.00;
  v_order_id uuid;
  v_order_number text;
  v_payment_id uuid;
  v_item_count integer := 0;
BEGIN
  -- 1. Verify Authentication
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required: You must be signed in to checkout.';
  END IF;

  -- 2. Validate Payment Method
  IF p_payment_method NOT IN ('upi', 'card', 'net_banking', 'cod', 'wallet') THEN
    RAISE EXCEPTION 'Invalid payment method: %', p_payment_method;
  END IF;

  -- 3. Lock Customer Cart exclusively to serialize checkout against concurrent cart mutations
  SELECT id, restaurant_id INTO v_cart_id, v_restaurant_id
  FROM public.carts
  WHERE user_id = v_user_id
  FOR UPDATE;

  IF v_cart_id IS NULL OR v_restaurant_id IS NULL THEN
    RAISE EXCEPTION 'Empty cart: No active cart found with selected items.';
  END IF;

  -- 4. Verify Delivery Address Ownership & Validity
  SELECT * INTO v_address
  FROM public.addresses
  WHERE id = p_delivery_address_id AND user_id = v_user_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid delivery address: Address not found or does not belong to you.';
  END IF;

  v_address_snapshot := jsonb_build_object(
    'address_id', v_address.id,
    'label', v_address.label,
    'recipient_name', v_address.recipient_name,
    'recipient_phone', v_address.recipient_phone,
    'street_address', v_address.street_address,
    'landmark', v_address.landmark,
    'city', v_address.city,
    'state', v_address.state,
    'postal_code', v_address.postal_code
  );

  -- 5. Lock & Verify Active Restaurant
  SELECT * INTO v_restaurant
  FROM public.restaurants
  WHERE id = v_restaurant_id AND is_active = true
  FOR SHARE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Restaurant is inactive or currently unavailable.';
  END IF;

  v_delivery_fee := v_restaurant.delivery_fee;

  -- 6. Lock Menu Items (FOR SHARE) in a CTE, then aggregate
  -- Notice: We do NOT lock ci with FOR UPDATE because the parent carts lock already isolates this cart exclusively.
  WITH locked_cart_items AS (
    SELECT
      mi.id AS menu_item_id,
      mi.name,
      mi.price,
      ci.quantity,
      (mi.price * ci.quantity) AS line_total,
      mi.is_veg,
      ci.notes,
      mi.is_available,
      mi.restaurant_id AS item_restaurant_id
    FROM public.cart_items ci
    JOIN public.menu_items mi ON mi.id = ci.menu_item_id
    WHERE ci.cart_id = v_cart_id
    FOR SHARE OF mi
  )
  SELECT jsonb_agg(
    jsonb_build_object(
      'menu_item_id', menu_item_id,
      'name', name,
      'price', price,
      'quantity', quantity,
      'line_total', line_total,
      'is_veg', is_veg,
      'notes', notes,
      'is_available', is_available,
      'item_restaurant_id', item_restaurant_id
    )
  ) INTO v_items_snapshot
  FROM locked_cart_items;

  IF v_items_snapshot IS NULL OR jsonb_array_length(v_items_snapshot) = 0 THEN
    RAISE EXCEPTION 'Cart is empty. Add items before placing an order.';
  END IF;

  -- 7. Validate Snapshot & Calculate Subtotal (Zero re-querying)
  FOR v_elem IN SELECT * FROM jsonb_array_elements(v_items_snapshot)
  LOOP
    v_item_count := v_item_count + 1;

    -- Strict Restaurant Consistency
    IF (v_elem->>'item_restaurant_id') <> v_restaurant_id THEN
      RAISE EXCEPTION 'Cart integrity error: Item "%" does not belong to restaurant %.', (v_elem->>'name'), v_restaurant.name;
    END IF;

    -- Availability Check
    IF NOT (v_elem->>'is_available')::boolean THEN
      RAISE EXCEPTION 'Item "%" is currently unavailable or out of stock.', (v_elem->>'name');
    END IF;

    -- Quantity Bounds
    IF (v_elem->>'quantity')::integer <= 0 OR (v_elem->>'quantity')::integer > 50 THEN
      RAISE EXCEPTION 'Invalid quantity for item "%". Must be between 1 and 50.', (v_elem->>'name');
    END IF;

    v_subtotal := v_subtotal + (v_elem->>'line_total')::numeric;
  END LOOP;

  -- 8. Trusted Tax and Promo Code Calculation
  v_tax_amount := ROUND((v_subtotal * 0.05)::numeric, 2);

  IF p_promo_code IS NOT NULL AND upper(trim(p_promo_code)) = 'CRAVE40' THEN
    IF v_subtotal >= 299.00 THEN
      v_discount_amount := LEAST(ROUND((v_subtotal * 0.40)::numeric, 2), 100.00);
    ELSE
      v_discount_amount := 0.00;
    END IF;
  ELSE
    v_discount_amount := 0.00;
  END IF;

  v_total_amount := v_subtotal + v_delivery_fee + v_tax_amount - v_discount_amount;
  IF v_total_amount < 0.00 THEN
    v_total_amount := 0.00;
  END IF;

  -- 9. Generate Secure Order Number (Explicitly qualified schema for extensions.gen_random_bytes)
  v_order_number := 'CC-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 6));

  -- 10. Create Order
  INSERT INTO public.orders (
    order_number,
    user_id,
    restaurant_id,
    delivery_address_id,
    delivery_address_snapshot,
    status,
    subtotal,
    delivery_fee,
    discount_amount,
    promo_code,
    tax_amount,
    total_amount,
    special_instructions
  )
  VALUES (
    v_order_number,
    v_user_id,
    v_restaurant_id,
    p_delivery_address_id,
    v_address_snapshot,
    'placed',
    v_subtotal,
    v_delivery_fee,
    v_discount_amount,
    p_promo_code,
    v_tax_amount,
    v_total_amount,
    p_special_instructions
  )
  RETURNING id INTO v_order_id;

  -- 11. Freeze Immutable Order Items
  FOR v_elem IN SELECT * FROM jsonb_array_elements(v_items_snapshot)
  LOOP
    INSERT INTO public.order_items (
      order_id,
      menu_item_id,
      name,
      price,
      quantity,
      total_price,
      is_veg,
      notes
    )
    VALUES (
      v_order_id,
      (v_elem->>'menu_item_id'),
      (v_elem->>'name'),
      (v_elem->>'price')::numeric,
      (v_elem->>'quantity')::integer,
      (v_elem->>'line_total')::numeric,
      (v_elem->>'is_veg')::boolean,
      (v_elem->>'notes')
    );
  END LOOP;

  -- 12. Create Initial Payment Record (Attempt #1)
  INSERT INTO public.payments (
    order_id,
    user_id,
    payment_method,
    provider,
    amount,
    currency,
    status,
    attempt_number
  )
  VALUES (
    v_order_id,
    v_user_id,
    p_payment_method,
    CASE WHEN p_payment_method = 'cod' THEN 'cash_on_delivery' ELSE 'razorpay' END,
    v_total_amount,
    'INR',
    'pending',
    1
  )
  RETURNING id INTO v_payment_id;

  -- 13. Empty Customer Cart
  DELETE FROM public.cart_items WHERE cart_id = v_cart_id;
  UPDATE public.carts SET restaurant_id = NULL WHERE id = v_cart_id;

  RETURN jsonb_build_object(
    'success', true,
    'order_id', v_order_id,
    'order_number', v_order_number,
    'payment_id', v_payment_id,
    'subtotal', v_subtotal,
    'delivery_fee', v_delivery_fee,
    'tax_amount', v_tax_amount,
    'discount_amount', v_discount_amount,
    'total_amount', v_total_amount,
    'item_count', v_item_count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_order_checkout(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_order_checkout(uuid, text, text, text) TO authenticated;

-- 7.2 RESTRICTED ORDER STATUS RPC (WITH STRICT STATE MACHINE: NO SKIPS, NO REVERSALS)
-- Explicit transition graph: placed -> confirmed -> preparing -> out_for_delivery -> delivered
-- Partners cannot execute arbitrary SQL UPDATE on orders.
-- Disallows resurrecting cancelled/delivered orders, skipping stages, or reversing past states.
CREATE OR REPLACE FUNCTION public.update_partner_order_status(
  p_order_id uuid,
  p_next_status text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order record;
  v_payment record;
  v_is_owner boolean;
  v_is_adm boolean;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  -- Cancellation must strictly route through cancel_order() workflow
  IF p_next_status = 'cancelled' THEN
    RAISE EXCEPTION 'Order cancellation must be performed through the cancel_order() workflow.';
  END IF;

  -- Consistent Global Lock Hierarchy: Lock orders FIRST
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  -- Terminal States Check: No order can transition out of cancelled or delivered
  IF v_order.status = 'cancelled' THEN
    RAISE EXCEPTION 'Invalid operation: Order is cancelled and cannot be modified.';
  END IF;

  IF v_order.status = 'delivered' THEN
    RAISE EXCEPTION 'Invalid operation: Order is already delivered and cannot be modified.';
  END IF;

  -- Lock associated payment record SECOND
  SELECT * INTO v_payment
  FROM public.payments
  WHERE order_id = p_order_id
  ORDER BY attempt_number DESC
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Integrity error: No payment record found for order %.', p_order_id;
  END IF;

  v_is_adm := public.is_admin();
  v_is_owner := public.is_restaurant_owner(v_order.restaurant_id);

  IF NOT (v_is_owner OR v_is_adm) THEN
    RAISE EXCEPTION 'Access denied: You do not have permissions for this restaurant order.';
  END IF;

  -- Enforce strict transition state graph: placed -> confirmed -> preparing -> out_for_delivery -> delivered
  IF v_order.status = 'placed' AND p_next_status = 'confirmed' THEN
    -- For online payments, confirmation MUST occur through verified payment webhook
    IF v_payment.payment_method <> 'cod' AND v_payment.status <> 'completed' THEN
      RAISE EXCEPTION 'Cannot advance placed order with unverified online payment. Order must be confirmed via complete_order_payment().';
    END IF;
  ELSIF v_order.status = 'confirmed' AND p_next_status = 'preparing' THEN
    NULL; -- Allowed
  ELSIF v_order.status = 'preparing' AND p_next_status = 'out_for_delivery' THEN
    NULL; -- Allowed
  ELSIF v_order.status = 'out_for_delivery' AND p_next_status = 'delivered' THEN
    NULL; -- Allowed
  ELSE
    RAISE EXCEPTION 'Invalid status transition: Order in status "%" cannot transition to "%". Skipping stages or reversing state is prohibited.',
      v_order.status, p_next_status;
  END IF;

  -- If a COD order is delivered, lock payment and mark COD payment completed
  IF p_next_status = 'delivered' AND v_payment.payment_method = 'cod' AND v_payment.status = 'pending' THEN
    UPDATE public.payments
    SET
      status = 'completed',
      transaction_id = 'COD-COLLECTED-' || p_order_id::text,
      metadata = metadata || jsonb_build_object(
        'collection_type', 'cash_on_delivery',
        'collected_at', now()
      ),
      completed_at = now()
    WHERE id = v_payment.id;
  END IF;

  UPDATE public.orders
  SET
    status = p_next_status,
    delivered_at = CASE WHEN p_next_status = 'delivered' THEN now() ELSE delivered_at END
  WHERE id = p_order_id;

  RETURN jsonb_build_object(
    'success', true,
    'order_id', p_order_id,
    'previous_status', v_order.status,
    'current_status', p_next_status
  );
END;
$$;

REVOKE ALL ON FUNCTION public.update_partner_order_status(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.update_partner_order_status(uuid, text) TO authenticated;

-- 7.3 DEADLOCK-FREE PAYMENT RETRY RPC
-- Enforces lock hierarchy: orders (FOR UPDATE) -> payments (FOR UPDATE).
-- Rejects retries if an attempt is currently 'processing' or order is already completed.
CREATE OR REPLACE FUNCTION public.retry_order_payment(
  p_order_id uuid,
  p_payment_method text DEFAULT 'card',
  p_provider text DEFAULT 'razorpay'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_order record;
  v_next_attempt integer := 1;
  v_payment_id uuid;
  v_valid_provider text;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  -- COD orders do not use online payment retries
  IF p_payment_method = 'cod' THEN
    RAISE EXCEPTION 'COD orders do not require an online payment retry.';
  END IF;

  IF p_payment_method NOT IN ('upi', 'card', 'net_banking', 'wallet') THEN
    RAISE EXCEPTION 'Invalid payment method: %', p_payment_method;
  END IF;

  IF p_provider NOT IN ('razorpay', 'stripe', 'mock_gateway') THEN
    RAISE EXCEPTION 'Invalid payment provider % for method %', p_provider, p_payment_method;
  END IF;
  v_valid_provider := p_provider;

  -- 1. Lock Order FIRST (Consistent Lock Hierarchy)
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id AND user_id = v_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found or access denied.';
  END IF;

  IF v_order.status = 'cancelled' THEN
    RAISE EXCEPTION 'Cannot retry payment for a cancelled order.';
  END IF;

  IF v_order.status = 'delivered' THEN
    RAISE EXCEPTION 'Order has already been delivered.';
  END IF;

  -- 2. Check if an attempt is currently 'processing' or already 'completed'
  IF EXISTS (
    SELECT 1 FROM public.payments
    WHERE order_id = p_order_id AND status = 'completed'
  ) THEN
    RAISE EXCEPTION 'This order has already been successfully paid.';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.payments
    WHERE order_id = p_order_id AND status = 'processing'
  ) THEN
    RAISE EXCEPTION 'Cannot retry payment: An active payment attempt is currently processing. Please wait for gateway resolution.';
  END IF;

  -- 3. Expire prior pending attempts under order lock
  UPDATE public.payments
  SET status = 'failed', error_message = 'Superseded by new payment retry attempt'
  WHERE order_id = p_order_id AND status = 'pending';

  -- 4. Calculate next attempt number safely under order lock
  SELECT COALESCE(MAX(attempt_number), 0) + 1 INTO v_next_attempt
  FROM public.payments
  WHERE order_id = p_order_id;

  -- 5. Insert new payment attempt with exact verified order total
  INSERT INTO public.payments (
    order_id,
    user_id,
    payment_method,
    provider,
    amount,
    currency,
    status,
    attempt_number
  )
  VALUES (
    p_order_id,
    v_user_id,
    p_payment_method,
    v_valid_provider,
    v_order.total_amount,
    'INR',
    'pending',
    v_next_attempt
  )
  RETURNING id INTO v_payment_id;

  RETURN jsonb_build_object(
    'success', true,
    'order_id', p_order_id,
    'payment_id', v_payment_id,
    'attempt_number', v_next_attempt,
    'amount', v_order.total_amount
  );
END;
$$;

REVOKE ALL ON FUNCTION public.retry_order_payment(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.retry_order_payment(uuid, text, text) TO authenticated;

-- 7.4 TRUSTED PAYMENT COMPLETION RPC (RESTRICTED TO SERVICE_ROLE / SERVER WEBHOOKS ONLY)
-- Enforces lock order: orders (FOR UPDATE) -> payments (FOR UPDATE).
-- Mandatory amount and currency verification against BOTH orders and payments tables.
-- Rejects COD payments. Validates consistency BEFORE returning idempotent replays.
-- Marks other pending attempts for that order as failed.
-- IMPORTANT: Backend webhook route MUST verify provider HMAC signature before calling this RPC.
CREATE OR REPLACE FUNCTION public.complete_order_payment(
  p_payment_id uuid,
  p_transaction_id text,
  p_provider text,
  p_verified_amount numeric(10, 2),
  p_verified_currency text,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_payment record;
  v_order record;
  v_order_id uuid;
  v_caller_role text;
BEGIN
  -- 1. Strict Server/Admin Authorization
  -- (Do NOT check current_user = 'postgres' as security definer functions execute as owner!)
  v_caller_role := COALESCE(auth.jwt() ->> 'role', '');

  IF NOT (v_caller_role = 'service_role' OR public.is_admin()) THEN
    RAISE EXCEPTION 'Access denied: Payment completion must be performed by verified server webhook or platform administrator.';
  END IF;

  -- 2. Validate Parameters
  IF p_provider IS NULL OR p_provider NOT IN ('razorpay', 'stripe', 'mock_gateway') THEN
    RAISE EXCEPTION 'Validation error: Valid non-null gateway provider is required (razorpay, stripe, mock_gateway).';
  END IF;

  IF p_transaction_id IS NULL OR trim(p_transaction_id) = '' OR length(trim(p_transaction_id)) < 6 THEN
    RAISE EXCEPTION 'Validation error: Valid non-empty gateway transaction ID required.';
  END IF;

  IF p_verified_amount IS NULL OR p_verified_amount <= 0 THEN
    RAISE EXCEPTION 'Validation error: Valid non-zero verified payment amount is mandatory.';
  END IF;

  IF p_verified_currency IS NULL OR p_verified_currency <> 'INR' THEN
    RAISE EXCEPTION 'Validation error: Verified currency is mandatory and must be INR.';
  END IF;

  -- 3. Discover associated order_id without locks first
  SELECT order_id INTO v_order_id
  FROM public.payments
  WHERE id = p_payment_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment record not found.';
  END IF;

  -- 4. Consistent Global Lock Hierarchy: Lock orders FIRST
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = v_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Associated order not found.';
  END IF;

  -- 5. Lock payments SECOND
  SELECT * INTO v_payment
  FROM public.payments
  WHERE id = p_payment_id
  FOR UPDATE;

  -- 6. Reject COD from online gateway completion
  IF v_payment.payment_method = 'cod' OR v_payment.provider = 'cash_on_delivery' THEN
    RAISE EXCEPTION 'Invalid operation: COD payments cannot be completed via online gateway webhook.';
  END IF;

  -- 7. Check Order State
  IF v_order.status = 'cancelled' THEN
    RAISE EXCEPTION 'Cannot complete payment: Order % is cancelled.', v_order.order_number;
  END IF;

  -- 8. Verify User Consistency
  IF v_payment.user_id <> v_order.user_id THEN
    RAISE EXCEPTION 'Integrity mismatch: payment user_id does not match order user_id.';
  END IF;

  -- 9. Verify Provider Match
  IF v_payment.provider <> p_provider THEN
    RAISE EXCEPTION 'Provider mismatch: payment record expected provider "%", webhook reported "%".', v_payment.provider, p_provider;
  END IF;

  -- 10. Verify Currency Match against payment record
  IF p_verified_currency <> v_payment.currency THEN
    RAISE EXCEPTION 'Currency mismatch: Verified currency (%) does not match payment currency (%).', p_verified_currency, v_payment.currency;
  END IF;

  -- 11. Verify Amount against BOTH orders.total_amount and payments.amount
  IF p_verified_amount <> v_order.total_amount OR p_verified_amount <> v_payment.amount THEN
    RAISE EXCEPTION 'Financial mismatch: Verified amount (%) does not match order total (%) or payment record (%).',
      p_verified_amount, v_order.total_amount, v_payment.amount;
  END IF;

  -- 12. Safe Idempotent Replay Handling: ONLY AFTER ALL VALIDATIONS PASS
  IF v_payment.status = 'completed' THEN
    IF v_payment.transaction_id = p_transaction_id THEN
      RETURN jsonb_build_object(
        'success', true,
        'message', 'Idempotent replay: Payment already recorded as completed.',
        'payment_id', p_payment_id,
        'order_id', v_payment.order_id,
        'status', 'completed'
      );
    ELSE
      RAISE EXCEPTION 'Conflict: Payment already completed under a different transaction ID (%).', v_payment.transaction_id;
    END IF;
  END IF;

  -- 13. Restrict Completion to 'pending' or 'processing' states
  IF v_payment.status NOT IN ('pending', 'processing') THEN
    RAISE EXCEPTION 'Invalid payment state: Cannot complete payment in "%" status.', v_payment.status;
  END IF;

  -- 14. Check that no other payment for this order was already completed
  IF EXISTS (
    SELECT 1 FROM public.payments
    WHERE order_id = v_order_id
      AND status = 'completed'
      AND id <> p_payment_id
  ) THEN
    RAISE EXCEPTION 'Duplicate payment error: A completed payment already exists for order %.', v_order.order_number;
  END IF;

  -- 15. Update Payment to Completed
  UPDATE public.payments
  SET
    status = 'completed',
    transaction_id = p_transaction_id,
    metadata = v_payment.metadata || p_metadata,
    completed_at = now()
  WHERE id = p_payment_id;

  -- 16. Invalidate any other pending or processing attempts for this order
  UPDATE public.payments
  SET
    status = 'failed',
    error_message = 'Superseded by verified payment attempt ' || p_payment_id::text
  WHERE order_id = v_order_id
    AND id <> p_payment_id
    AND status IN ('pending', 'processing');

  -- 17. Transition Order from 'placed' to 'confirmed'
  UPDATE public.orders
  SET status = 'confirmed'
  WHERE id = v_order_id AND status = 'placed';

  RETURN jsonb_build_object(
    'success', true,
    'payment_id', p_payment_id,
    'order_id', v_order_id,
    'transaction_id', p_transaction_id,
    'status', 'completed'
  );
END;
$$;

-- RESTRICT EXECUTION: Never grant to PUBLIC, anon, or ordinary authenticated users!
REVOKE ALL ON FUNCTION public.complete_order_payment(uuid, text, text, numeric, text, jsonb) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.complete_order_payment(uuid, text, text, numeric, text, jsonb) TO service_role;

-- 7.5 CONTROLLED CANCELLATION RPC (With Safe Two-Phase Refund Pending Workflow)
CREATE OR REPLACE FUNCTION public.cancel_order(
  p_order_id uuid,
  p_reason text DEFAULT 'Customer requested cancellation'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_order record;
  v_is_adm boolean;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  -- Consistent Global Lock Hierarchy: Lock orders FIRST
  SELECT * INTO v_order
  FROM public.orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  v_is_adm := public.is_admin();

  -- Customer can only cancel their own order
  IF v_order.user_id <> v_user_id AND NOT v_is_adm THEN
    RAISE EXCEPTION 'Access denied.';
  END IF;

  IF v_order.status = 'cancelled' THEN
    RAISE EXCEPTION 'Order is already cancelled.';
  END IF;

  IF v_order.status IN ('delivered', 'out_for_delivery') THEN
    RAISE EXCEPTION 'Order cannot be cancelled in status "%".', v_order.status;
  END IF;

  -- Customer cancellation policy: Strictly limited to 'placed' status (unprocessed)
  IF NOT v_is_adm THEN
    IF v_order.status <> 'placed' THEN
      RAISE EXCEPTION 'Order cannot be cancelled in status "%". Please contact support.', v_order.status;
    END IF;

    -- Block customer self-service cancellation if payment was captured/completed
    IF EXISTS (
      SELECT 1 FROM public.payments
      WHERE order_id = p_order_id AND status = 'completed'
    ) THEN
      RAISE EXCEPTION 'Payment has already been captured. Please contact support to initiate a refund cancellation.';
    END IF;
  ELSE
    -- Two-Phase Refund Workflow:
    -- If administrator cancels an order with a completed payment, transition payment to 'refund_pending'
    -- (Do NOT mark 'refunded' until the gateway confirms the actual transfer)
    UPDATE public.payments
    SET
      status = 'refund_pending',
      metadata = metadata || jsonb_build_object(
        'refund_initiated_at', now(),
        'refund_reason', p_reason,
        'refund_requested_by', auth.uid()
      )
    WHERE order_id = p_order_id AND status = 'completed';
  END IF;

  -- Lock and mark any pending or processing payment attempts as failed
  UPDATE public.payments
  SET status = 'failed', error_message = 'Order cancelled prior to completion'
  WHERE order_id = p_order_id AND status IN ('pending', 'processing');

  -- Update order status
  UPDATE public.orders
  SET
    status = 'cancelled',
    cancelled_at = now(),
    cancellation_reason = p_reason
  WHERE id = p_order_id;

  RETURN jsonb_build_object(
    'success', true,
    'order_id', p_order_id,
    'status', 'cancelled'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_order(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_order(uuid, text) TO authenticated;

-- 7.6 VERIFIED GATEWAY REFUND CONFIRMATION RPC (SERVICE_ROLE / SERVER WEBHOOKS ONLY)
-- Called only after payment gateway webhook confirms actual fund reversal to customer.
-- Enforces refund transaction ID uniqueness and strict validation before idempotent replay.
CREATE OR REPLACE FUNCTION public.confirm_order_refund(
  p_payment_id uuid,
  p_refund_transaction_id text,
  p_refunded_amount numeric(10, 2),
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_payment record;
  v_order_id uuid;
  v_caller_role text;
BEGIN
  v_caller_role := COALESCE(auth.jwt() ->> 'role', '');
  IF NOT (v_caller_role = 'service_role' OR public.is_admin()) THEN
    RAISE EXCEPTION 'Access denied: Refund confirmation must be performed by verified server webhook or platform administrator.';
  END IF;

  IF p_refund_transaction_id IS NULL OR trim(p_refund_transaction_id) = '' OR length(trim(p_refund_transaction_id)) < 6 THEN
    RAISE EXCEPTION 'Validation error: Valid non-empty refund transaction ID is required.';
  END IF;

  IF p_refunded_amount IS NULL OR p_refunded_amount <= 0 THEN
    RAISE EXCEPTION 'Validation error: Valid positive refund amount is required.';
  END IF;

  -- Discover order_id
  SELECT order_id INTO v_order_id
  FROM public.payments
  WHERE id = p_payment_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment record not found.';
  END IF;

  -- Consistent Global Lock Hierarchy: Lock orders FIRST, payments SECOND
  PERFORM 1 FROM public.orders WHERE id = v_order_id FOR UPDATE;
  SELECT * INTO v_payment FROM public.payments WHERE id = p_payment_id FOR UPDATE;

  -- Verify exact amount against original payment
  IF p_refunded_amount <> v_payment.amount THEN
    RAISE EXCEPTION 'Refund amount mismatch: Reported (%) does not match original payment amount (%).', p_refunded_amount, v_payment.amount;
  END IF;

  -- Safe Idempotent Replay Handling: ONLY AFTER ALL VALIDATIONS PASS
  IF v_payment.status = 'refunded' THEN
    IF v_payment.refund_transaction_id = p_refund_transaction_id THEN
      RETURN jsonb_build_object(
        'success', true,
        'message', 'Idempotent replay: Refund already confirmed.',
        'payment_id', p_payment_id,
        'refund_transaction_id', p_refund_transaction_id,
        'status', 'refunded'
      );
    ELSE
      RAISE EXCEPTION 'Conflict: Refund already confirmed under transaction ID % (attempted %)',
        v_payment.refund_transaction_id, p_refund_transaction_id;
    END IF;
  END IF;

  IF v_payment.status NOT IN ('refund_pending', 'completed') THEN
    RAISE EXCEPTION 'Invalid payment state for refund: Payment status is "%". Must be in refund_pending or completed.', v_payment.status;
  END IF;

  -- Record confirmed refund
  UPDATE public.payments
  SET
    status = 'refunded',
    refund_transaction_id = p_refund_transaction_id,
    metadata = metadata || jsonb_build_object(
      'refund_transaction_id', p_refund_transaction_id,
      'refund_confirmed_at', now()
    ) || p_metadata
  WHERE id = p_payment_id;

  RETURN jsonb_build_object(
    'success', true,
    'payment_id', p_payment_id,
    'refund_transaction_id', p_refund_transaction_id,
    'status', 'refunded'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_order_refund(uuid, text, numeric, jsonb) FROM PUBLIC, authenticated, anon;
GRANT EXECUTE ON FUNCTION public.confirm_order_refund(uuid, text, numeric, jsonb) TO service_role;

-- ==============================================================================
-- 8. SQL Table Grants (Layer 1 Defense before RLS)
-- ==============================================================================

-- Revoke all privileges from PUBLIC, anon, and authenticated on all 10 tables
REVOKE ALL ON TABLE
  public.profiles,
  public.addresses,
  public.categories,
  public.restaurants,
  public.menu_items,
  public.carts,
  public.cart_items,
  public.orders,
  public.order_items,
  public.payments
FROM PUBLIC, anon, authenticated;

-- Explicitly grant only what is needed:
-- 1. Schema usage
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- 2. anon role: Read-only access to active public catalog
GRANT SELECT ON TABLE public.categories, public.restaurants, public.menu_items TO anon;

-- 3. authenticated role:
GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.addresses, public.carts, public.cart_items TO authenticated;
GRANT SELECT ON TABLE public.categories, public.restaurants, public.menu_items TO authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.restaurants, public.menu_items TO authenticated; -- Governed by partner/admin RLS
GRANT SELECT ON TABLE public.orders, public.order_items, public.payments TO authenticated; -- NO direct INSERT, UPDATE, DELETE!

-- 4. service_role:
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO service_role;

-- ==============================================================================
-- 9. Row Level Security (RLS) Policies (Layer 2 Defense)
-- ==============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- 9.1 PROFILES
CREATE POLICY "profiles_select" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id OR public.is_admin());

CREATE POLICY "profiles_update" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 9.2 ADDRESSES
CREATE POLICY "addresses_owner_crud" ON public.addresses
  FOR ALL TO authenticated
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

-- 9.3 CATEGORIES (Public catalog)
CREATE POLICY "categories_select_public" ON public.categories
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_admin());

CREATE POLICY "categories_admin_all" ON public.categories
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 9.4 RESTAURANTS (Public catalog + Partner ownership + Admin)
CREATE POLICY "restaurants_select_public" ON public.restaurants
  FOR SELECT TO anon, authenticated
  USING (
    is_active = true
    OR (auth.uid() IS NOT NULL AND auth.uid() = owner_id)
    OR public.is_admin()
  );

CREATE POLICY "restaurants_update_owner_or_admin" ON public.restaurants
  FOR UPDATE TO authenticated
  USING (
    (auth.uid() = owner_id AND public.is_restaurant_owner(id))
    OR public.is_admin()
  )
  WITH CHECK (
    (auth.uid() = owner_id AND public.is_restaurant_owner(id))
    OR public.is_admin()
  );

CREATE POLICY "restaurants_admin_insert_delete" ON public.restaurants
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 9.5 MENU ITEMS (Public catalog + Partner ownership + Admin)
CREATE POLICY "menu_items_select_public" ON public.menu_items
  FOR SELECT TO anon, authenticated
  USING (
    is_available = true
    OR public.is_restaurant_owner(restaurant_id)
    OR public.is_admin()
  );

CREATE POLICY "menu_items_owner_or_admin_manage" ON public.menu_items
  FOR ALL TO authenticated
  USING (
    public.is_restaurant_owner(restaurant_id)
    OR public.is_admin()
  )
  WITH CHECK (
    public.is_restaurant_owner(restaurant_id)
    OR public.is_admin()
  );

-- 9.6 CARTS & CART ITEMS (Customer scoped)
CREATE POLICY "carts_owner_crud" ON public.carts
  FOR ALL TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "cart_items_owner_crud" ON public.cart_items
  FOR ALL TO authenticated
  USING (
    cart_id IN (SELECT id FROM public.carts WHERE user_id = auth.uid())
  )
  WITH CHECK (
    cart_id IN (SELECT id FROM public.carts WHERE user_id = auth.uid())
  );

-- 9.7 ORDERS
-- Customers read own orders; Partners read orders for their restaurant; Admins read all
CREATE POLICY "orders_select" ON public.orders
  FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR public.is_restaurant_owner(restaurant_id)
    OR public.is_admin()
  );

-- Direct client INSERT is blocked; orders are placed strictly via create_order_checkout()
CREATE POLICY "orders_admin_insert" ON public.orders
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

-- Direct client UPDATE is blocked; partner advances status strictly via update_partner_order_status()
CREATE POLICY "orders_admin_update" ON public.orders
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- DELETION IS STRICTLY BLOCKED for everyone to preserve order history
CREATE POLICY "orders_no_delete" ON public.orders
  FOR DELETE TO authenticated, anon
  USING (false);

-- 9.8 ORDER ITEMS (Immutable historical line items)
CREATE POLICY "order_items_select" ON public.order_items
  FOR SELECT TO authenticated
  USING (
    order_id IN (
      SELECT id FROM public.orders
      WHERE user_id = auth.uid() OR public.is_restaurant_owner(restaurant_id)
    )
    OR public.is_admin()
  );

CREATE POLICY "order_items_admin_insert" ON public.order_items
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "order_items_no_update" ON public.order_items
  FOR UPDATE TO authenticated, anon
  USING (false);

CREATE POLICY "order_items_no_delete" ON public.order_items
  FOR DELETE TO authenticated, anon
  USING (false);

-- 9.9 PAYMENTS
CREATE POLICY "payments_select" ON public.payments
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "payments_admin_insert" ON public.payments
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "payments_admin_update" ON public.payments
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "payments_no_delete" ON public.payments
  FOR DELETE TO authenticated, anon
  USING (false);
