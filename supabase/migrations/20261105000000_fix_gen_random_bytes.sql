-- ==============================================================================
-- CraveCart Migration: Fix unqualified gen_random_bytes() in create_order_checkout
-- Migration ID: 20261105000000_fix_gen_random_bytes.sql
--
-- Description:
-- In Supabase, the pgcrypto extension functions reside in the 'extensions' schema.
-- Because create_order_checkout() enforces SECURITY DEFINER with a restricted
-- search_path ('public, pg_temp'), calling unqualified gen_random_bytes(4)
-- causes runtime errors: "function gen_random_bytes(integer) does not exist".
--
-- This migration updates create_order_checkout() by explicitly prefixing the call
-- with extensions.gen_random_bytes(4), preserving the exact order-number format,
-- arguments, search_path, security definer settings, and execute permissions.
-- ==============================================================================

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

  -- 9. Generate Secure Order Number (Explicitly qualified extensions.gen_random_bytes)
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

-- Preserve permissions
REVOKE ALL ON FUNCTION public.create_order_checkout(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_order_checkout(uuid, text, text, text) TO authenticated;
