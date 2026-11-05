-- ==============================================================================
-- CRAVECART — FIX REVIEW PERMISSIONS, STORAGE PERSISTENCE & ADMIN VISIBILITY
-- Migration: 20261105050000_fix_review_permissions_and_persistence.sql
-- Description:
--   1. Grants essential PostgreSQL table permissions on restaurant_reviews
--      and menu_item_reviews to authenticated and anon roles (resolving 42501).
--   2. Grants execute permissions on review RPC functions.
--   3. Adds customer_name and customer_avatar_url columns for privacy-safe
--      public review display without requiring direct access to profiles table.
--   4. Updates submit_restaurant_review and submit_menu_item_review to store
--      reviewer display names and support flexible dish matching.
--   5. Refreshes RLS policies to ensure customers see their own reviews and
--      admins can inspect all reviews.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. SCHEMA ENHANCEMENT: DIRECT CUSTOMER DISPLAY NAME COLUMNS
-- ------------------------------------------------------------------------------

ALTER TABLE public.restaurant_reviews 
  ADD COLUMN IF NOT EXISTS customer_name text,
  ADD COLUMN IF NOT EXISTS customer_avatar_url text;

ALTER TABLE public.menu_item_reviews 
  ADD COLUMN IF NOT EXISTS customer_name text,
  ADD COLUMN IF NOT EXISTS customer_avatar_url text;

-- Backfill from profiles for any existing reviews
UPDATE public.restaurant_reviews r
SET customer_name = COALESCE(p.full_name, 'CraveCart Customer'),
    customer_avatar_url = p.avatar_url
FROM public.profiles p
WHERE p.id = r.user_id AND r.customer_name IS NULL;

UPDATE public.menu_item_reviews r
SET customer_name = COALESCE(p.full_name, 'CraveCart Customer'),
    customer_avatar_url = p.avatar_url
FROM public.profiles p
WHERE p.id = r.user_id AND r.customer_name IS NULL;

-- ------------------------------------------------------------------------------
-- 2. CRITICAL FIX: TABLE & FUNCTION PERMISSION GRANTS (LAYER 1 SECURITY)
-- ------------------------------------------------------------------------------

-- Authenticated customers and administrators
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.restaurant_reviews TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.menu_item_reviews TO authenticated;

-- Anonymous users (reading visible restaurant/dish reviews on storefront)
GRANT SELECT ON TABLE public.restaurant_reviews TO anon;
GRANT SELECT ON TABLE public.menu_item_reviews TO anon;

-- Backend service role
GRANT ALL ON TABLE public.restaurant_reviews TO service_role;
GRANT ALL ON TABLE public.menu_item_reviews TO service_role;

-- Grant EXECUTE on transactional RPC functions to authenticated users
GRANT EXECUTE ON FUNCTION public.submit_restaurant_review(uuid, integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_restaurant_review(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.submit_menu_item_review(uuid, text, integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_menu_item_review(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.moderate_review(text, uuid, boolean, text) TO authenticated;

-- ------------------------------------------------------------------------------
-- 3. UPDATED HARDENED RPCs WITH PERSISTED CUSTOMER DETAILS
-- ------------------------------------------------------------------------------

-- 3.1 Submit or Update Restaurant Review
CREATE OR REPLACE FUNCTION public.submit_restaurant_review(
  p_order_id uuid,
  p_rating integer,
  p_review_text text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_order record;
  v_customer_name text;
  v_customer_avatar text;
  v_review_id uuid;
  v_clean_text text;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to submit a review.';
  END IF;

  IF p_rating < 1 OR p_rating > 5 THEN
    RAISE EXCEPTION 'Rating must be an integer between 1 and 5 stars.';
  END IF;

  v_clean_text := NULLIF(trim(p_review_text), '');
  IF v_clean_text IS NOT NULL AND char_length(v_clean_text) > 1000 THEN
    RAISE EXCEPTION 'Review text cannot exceed 1000 characters.';
  END IF;

  -- Verify order ownership, delivered status, and extract restaurant_id
  SELECT id, user_id, restaurant_id, status
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  IF v_order.user_id <> v_user_id THEN
    RAISE EXCEPTION 'Access denied: You can only review your own orders.';
  END IF;

  IF v_order.status <> 'delivered' THEN
    RAISE EXCEPTION 'Reviews can only be submitted after your order is successfully delivered.';
  END IF;

  -- Fetch customer display details from profiles
  SELECT full_name, avatar_url INTO v_customer_name, v_customer_avatar
  FROM public.profiles
  WHERE id = v_user_id;

  -- Upsert review with permanent customer display details
  INSERT INTO public.restaurant_reviews (
    user_id,
    restaurant_id,
    order_id,
    rating,
    review_text,
    customer_name,
    customer_avatar_url,
    is_hidden,
    updated_at
  )
  VALUES (
    v_user_id,
    v_order.restaurant_id,
    p_order_id,
    p_rating,
    v_clean_text,
    COALESCE(v_customer_name, 'CraveCart Customer'),
    v_customer_avatar,
    false,
    now()
  )
  ON CONFLICT (order_id)
  DO UPDATE SET
    rating = EXCLUDED.rating,
    review_text = EXCLUDED.review_text,
    customer_name = EXCLUDED.customer_name,
    customer_avatar_url = EXCLUDED.customer_avatar_url,
    updated_at = now()
  RETURNING id INTO v_review_id;

  RETURN jsonb_build_object(
    'success', true,
    'review_id', v_review_id,
    'restaurant_id', v_order.restaurant_id,
    'rating', p_rating,
    'customer_name', COALESCE(v_customer_name, 'CraveCart Customer'),
    'message', 'Restaurant review recorded successfully.'
  );
END;
$$;

-- 3.2 Submit or Update Menu Item Review
CREATE OR REPLACE FUNCTION public.submit_menu_item_review(
  p_order_id uuid,
  p_menu_item_id text,
  p_rating integer,
  p_review_text text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_order record;
  v_resolved_menu_item_id text;
  v_customer_name text;
  v_customer_avatar text;
  v_review_id uuid;
  v_clean_text text;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to submit an item review.';
  END IF;

  IF p_rating < 1 OR p_rating > 5 THEN
    RAISE EXCEPTION 'Rating must be an integer between 1 and 5 stars.';
  END IF;

  v_clean_text := NULLIF(trim(p_review_text), '');
  IF v_clean_text IS NOT NULL AND char_length(v_clean_text) > 1000 THEN
    RAISE EXCEPTION 'Review text cannot exceed 1000 characters.';
  END IF;

  -- 1. Verify order belongs to user and is delivered
  SELECT id, user_id, restaurant_id, status INTO v_order
  FROM public.orders
  WHERE id = p_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  IF v_order.user_id <> v_user_id THEN
    RAISE EXCEPTION 'Access denied: You can only review items from your own orders.';
  END IF;

  IF v_order.status <> 'delivered' THEN
    RAISE EXCEPTION 'Reviews can only be submitted after your order has been delivered.';
  END IF;

  -- 2. Verify that this specific item was actually ordered in this order!
  -- Supports matching either by:
  --   a) oi.menu_item_id = p_menu_item_id (e.g. 'm1')
  --   b) oi.id::text = p_menu_item_id (in case order_items row UUID was passed)
  -- And falls back to matching by name against menu_items if menu_item_id was NULL
  SELECT 
    COALESCE(oi.menu_item_id, mi.id) INTO v_resolved_menu_item_id
  FROM public.order_items oi
  LEFT JOIN public.menu_items mi ON mi.name = oi.name AND mi.restaurant_id = v_order.restaurant_id
  WHERE oi.order_id = p_order_id
    AND (
      oi.menu_item_id = p_menu_item_id
      OR oi.id::text = p_menu_item_id
    )
  LIMIT 1;

  IF v_resolved_menu_item_id IS NULL THEN
    RAISE EXCEPTION 'Dish was not found in this order. You can only review items you purchased.';
  END IF;

  -- Fetch customer display details from profiles
  SELECT full_name, avatar_url INTO v_customer_name, v_customer_avatar
  FROM public.profiles
  WHERE id = v_user_id;

  -- Upsert: One review per item per order
  INSERT INTO public.menu_item_reviews (
    user_id,
    order_id,
    menu_item_id,
    rating,
    review_text,
    customer_name,
    customer_avatar_url,
    is_hidden,
    updated_at
  )
  VALUES (
    v_user_id,
    p_order_id,
    v_resolved_menu_item_id,
    p_rating,
    v_clean_text,
    COALESCE(v_customer_name, 'CraveCart Customer'),
    v_customer_avatar,
    false,
    now()
  )
  ON CONFLICT (order_id, menu_item_id)
  DO UPDATE SET
    rating = EXCLUDED.rating,
    review_text = EXCLUDED.review_text,
    customer_name = EXCLUDED.customer_name,
    customer_avatar_url = EXCLUDED.customer_avatar_url,
    updated_at = now()
  RETURNING id INTO v_review_id;

  RETURN jsonb_build_object(
    'success', true,
    'review_id', v_review_id,
    'menu_item_id', v_resolved_menu_item_id,
    'rating', p_rating,
    'customer_name', COALESCE(v_customer_name, 'CraveCart Customer'),
    'message', 'Food item review recorded successfully.'
  );
END;
$$;

-- ------------------------------------------------------------------------------
-- 4. REFRESHED ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------

-- RESTAURANT REVIEWS SELECT POLICY
DROP POLICY IF EXISTS "restaurant_reviews_select_policy" ON public.restaurant_reviews;
CREATE POLICY "restaurant_reviews_select_policy"
  ON public.restaurant_reviews
  FOR SELECT
  USING (
    is_hidden = false
    OR (auth.uid() IS NOT NULL AND user_id = auth.uid())
    OR public.is_admin()
  );

-- RESTAURANT REVIEWS INSERT POLICY
DROP POLICY IF EXISTS "restaurant_reviews_insert_policy" ON public.restaurant_reviews;
CREATE POLICY "restaurant_reviews_insert_policy"
  ON public.restaurant_reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND is_hidden = false
    AND EXISTS (
      SELECT 1 FROM public.orders
      WHERE id = order_id
        AND user_id = auth.uid()
        AND status = 'delivered'
        AND restaurant_id = restaurant_reviews.restaurant_id
    )
  );

-- RESTAURANT REVIEWS UPDATE POLICY
DROP POLICY IF EXISTS "restaurant_reviews_update_policy" ON public.restaurant_reviews;
CREATE POLICY "restaurant_reviews_update_policy"
  ON public.restaurant_reviews
  FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_admin()
  )
  WITH CHECK (
    (
      user_id = auth.uid()
      AND user_id = (SELECT r.user_id FROM public.restaurant_reviews r WHERE r.id = restaurant_reviews.id)
      AND restaurant_id = (SELECT r.restaurant_id FROM public.restaurant_reviews r WHERE r.id = restaurant_reviews.id)
      AND order_id = (SELECT r.order_id FROM public.restaurant_reviews r WHERE r.id = restaurant_reviews.id)
    )
    OR public.is_admin()
  );

-- RESTAURANT REVIEWS DELETE POLICY
DROP POLICY IF EXISTS "restaurant_reviews_delete_policy" ON public.restaurant_reviews;
CREATE POLICY "restaurant_reviews_delete_policy"
  ON public.restaurant_reviews
  FOR DELETE TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_admin()
  );

-- MENU ITEM REVIEWS SELECT POLICY
DROP POLICY IF EXISTS "menu_item_reviews_select_policy" ON public.menu_item_reviews;
CREATE POLICY "menu_item_reviews_select_policy"
  ON public.menu_item_reviews
  FOR SELECT
  USING (
    is_hidden = false
    OR (auth.uid() IS NOT NULL AND user_id = auth.uid())
    OR public.is_admin()
  );

-- MENU ITEM REVIEWS INSERT POLICY
DROP POLICY IF EXISTS "menu_item_reviews_insert_policy" ON public.menu_item_reviews;
CREATE POLICY "menu_item_reviews_insert_policy"
  ON public.menu_item_reviews
  FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND is_hidden = false
    AND EXISTS (
      SELECT 1 FROM public.orders o
      JOIN public.order_items oi ON oi.order_id = o.id
      WHERE o.id = menu_item_reviews.order_id
        AND o.user_id = auth.uid()
        AND o.status = 'delivered'
        AND (
          oi.menu_item_id = menu_item_reviews.menu_item_id
          OR oi.id::text = menu_item_reviews.menu_item_id
        )
    )
  );

-- MENU ITEM REVIEWS UPDATE POLICY
DROP POLICY IF EXISTS "menu_item_reviews_update_policy" ON public.menu_item_reviews;
CREATE POLICY "menu_item_reviews_update_policy"
  ON public.menu_item_reviews
  FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_admin()
  )
  WITH CHECK (
    (
      user_id = auth.uid()
      AND user_id = (SELECT r.user_id FROM public.menu_item_reviews r WHERE r.id = menu_item_reviews.id)
      AND menu_item_id = (SELECT r.menu_item_id FROM public.menu_item_reviews r WHERE r.id = menu_item_reviews.id)
      AND order_id = (SELECT r.order_id FROM public.menu_item_reviews r WHERE r.id = menu_item_reviews.id)
    )
    OR public.is_admin()
  );

-- MENU ITEM REVIEWS DELETE POLICY
DROP POLICY IF EXISTS "menu_item_reviews_delete_policy" ON public.menu_item_reviews;
CREATE POLICY "menu_item_reviews_delete_policy"
  ON public.menu_item_reviews
  FOR DELETE TO authenticated
  USING (
    user_id = auth.uid()
    OR public.is_admin()
  );
