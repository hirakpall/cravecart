-- ==============================================================================
-- CRAVECART — COMPLETE REVIEWS & RATINGS SYSTEM MIGRATION
-- Migration: 20261105040000_reviews_and_ratings.sql
-- Description:
--   1. Creates public.restaurant_reviews table with verified order constraint.
--   2. Creates public.menu_item_reviews table with verified order item constraint.
--   3. Adds performance indexes and strict integrity checks (1 <= rating <= 5).
--   4. Configures Row Level Security (RLS) policies for customers and admins.
--   5. Implements rating recalculation functions and automatic triggers for
--      accurate aggregation from visible reviews only.
--   6. Implements secure transactional RPCs for submitting, editing, deleting,
--      and moderating customer reviews.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. RESTAURANT REVIEWS TABLE
-- ------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.restaurant_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  restaurant_id text NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text text CHECK (char_length(review_text) <= 1000),
  is_hidden boolean NOT NULL DEFAULT false,
  moderation_reason text,
  moderated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  moderated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  -- Strictly at most ONE review per order for a restaurant
  CONSTRAINT uq_restaurant_review_order UNIQUE (order_id)
);

-- ------------------------------------------------------------------------------
-- 2. FOOD / MENU ITEM REVIEWS TABLE
-- ------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.menu_item_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  menu_item_id text NOT NULL REFERENCES public.menu_items(id) ON DELETE CASCADE,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review_text text CHECK (char_length(review_text) <= 1000),
  is_hidden boolean NOT NULL DEFAULT false,
  moderation_reason text,
  moderated_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  moderated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  -- Strictly at most ONE review per food item per order
  CONSTRAINT uq_menu_item_review_order_item UNIQUE (order_id, menu_item_id)
);

-- ------------------------------------------------------------------------------
-- 3. PERFORMANCE INDEXES
-- ------------------------------------------------------------------------------

CREATE INDEX IF NOT EXISTS idx_restaurant_reviews_restaurant_id 
  ON public.restaurant_reviews (restaurant_id, is_hidden);

CREATE INDEX IF NOT EXISTS idx_restaurant_reviews_user_id 
  ON public.restaurant_reviews (user_id);

CREATE INDEX IF NOT EXISTS idx_restaurant_reviews_order_id 
  ON public.restaurant_reviews (order_id);

CREATE INDEX IF NOT EXISTS idx_menu_item_reviews_item_id 
  ON public.menu_item_reviews (menu_item_id, is_hidden);

CREATE INDEX IF NOT EXISTS idx_menu_item_reviews_order_id 
  ON public.menu_item_reviews (order_id);

CREATE INDEX IF NOT EXISTS idx_menu_item_reviews_user_id 
  ON public.menu_item_reviews (user_id);

-- ------------------------------------------------------------------------------
-- 4. AGGREGATE RATING RECALCULATION FUNCTIONS & TRIGGERS
-- ------------------------------------------------------------------------------

-- Recalculate Restaurant Rating from visible, published reviews only
CREATE OR REPLACE FUNCTION public.recalculate_restaurant_rating(p_restaurant_id text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_avg numeric(2, 1);
  v_count integer;
BEGIN
  SELECT 
    COALESCE(ROUND(AVG(rating)::numeric, 1), 4.5),
    COUNT(*)
  INTO v_avg, v_count
  FROM public.restaurant_reviews
  WHERE restaurant_id = p_restaurant_id
    AND is_hidden = false;

  UPDATE public.restaurants
  SET rating = CASE WHEN v_count > 0 THEN v_avg ELSE 4.5 END,
      review_count = v_count,
      updated_at = now()
  WHERE id = p_restaurant_id;
END;
$$;

-- Recalculate Menu Item Rating from visible, published reviews only
CREATE OR REPLACE FUNCTION public.recalculate_menu_item_rating(p_menu_item_id text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_avg numeric(2, 1);
  v_count integer;
BEGIN
  SELECT 
    COALESCE(ROUND(AVG(rating)::numeric, 1), 4.5),
    COUNT(*)
  INTO v_avg, v_count
  FROM public.menu_item_reviews
  WHERE menu_item_id = p_menu_item_id
    AND is_hidden = false;

  UPDATE public.menu_items
  SET rating = CASE WHEN v_count > 0 THEN v_avg ELSE 4.5 END,
      review_count = v_count,
      updated_at = now()
  WHERE id = p_menu_item_id;
END;
$$;

-- Trigger Function for Restaurant Reviews
CREATE OR REPLACE FUNCTION public.trg_restaurant_reviews_update_rating()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.recalculate_restaurant_rating(OLD.restaurant_id);
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.restaurant_id <> NEW.restaurant_id THEN
      PERFORM public.recalculate_restaurant_rating(OLD.restaurant_id);
    END IF;
    PERFORM public.recalculate_restaurant_rating(NEW.restaurant_id);
    RETURN NEW;
  ELSE
    PERFORM public.recalculate_restaurant_rating(NEW.restaurant_id);
    RETURN NEW;
  END IF;
END;
$$;

DROP TRIGGER IF EXISTS trg_restaurant_reviews_rating_sync ON public.restaurant_reviews;
CREATE TRIGGER trg_restaurant_reviews_rating_sync
  AFTER INSERT OR UPDATE OR DELETE ON public.restaurant_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_restaurant_reviews_update_rating();

-- Trigger Function for Menu Item Reviews
CREATE OR REPLACE FUNCTION public.trg_menu_item_reviews_update_rating()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.recalculate_menu_item_rating(OLD.menu_item_id);
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.menu_item_id <> NEW.menu_item_id THEN
      PERFORM public.recalculate_menu_item_rating(OLD.menu_item_id);
    END IF;
    PERFORM public.recalculate_menu_item_rating(NEW.menu_item_id);
    RETURN NEW;
  ELSE
    PERFORM public.recalculate_menu_item_rating(NEW.menu_item_id);
    RETURN NEW;
  END IF;
END;
$$;

DROP TRIGGER IF EXISTS trg_menu_item_reviews_rating_sync ON public.menu_item_reviews;
CREATE TRIGGER trg_menu_item_reviews_rating_sync
  AFTER INSERT OR UPDATE OR DELETE ON public.menu_item_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_menu_item_reviews_update_rating();

-- ------------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ------------------------------------------------------------------------------

ALTER TABLE public.restaurant_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_item_reviews ENABLE ROW LEVEL SECURITY;

-- RESTAURANT REVIEWS SELECT POLICY
-- Published reviews visible to all; author can view own even if hidden; admin can view all
DROP POLICY IF EXISTS "restaurant_reviews_select_policy" ON public.restaurant_reviews;
CREATE POLICY "restaurant_reviews_select_policy"
  ON public.restaurant_reviews
  FOR SELECT
  USING (
    is_hidden = false
    OR (auth.uid() IS NOT NULL AND user_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- RESTAURANT REVIEWS INSERT POLICY
-- Customers can insert only for their own delivered order from the specified restaurant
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
-- Customers can update rating & review_text of their own reviews. Admins can update moderation fields.
DROP POLICY IF EXISTS "restaurant_reviews_update_policy" ON public.restaurant_reviews;
CREATE POLICY "restaurant_reviews_update_policy"
  ON public.restaurant_reviews
  FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    (
      -- Customer updating own review
      user_id = auth.uid()
      AND user_id = (SELECT r.user_id FROM public.restaurant_reviews r WHERE r.id = restaurant_reviews.id)
      AND restaurant_id = (SELECT r.restaurant_id FROM public.restaurant_reviews r WHERE r.id = restaurant_reviews.id)
      AND order_id = (SELECT r.order_id FROM public.restaurant_reviews r WHERE r.id = restaurant_reviews.id)
    )
    OR
    (
      -- Admin moderating review
      EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
      )
    )
  );

-- RESTAURANT REVIEWS DELETE POLICY
-- Customers can delete their own reviews; admins can delete any
DROP POLICY IF EXISTS "restaurant_reviews_delete_policy" ON public.restaurant_reviews;
CREATE POLICY "restaurant_reviews_delete_policy"
  ON public.restaurant_reviews
  FOR DELETE TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- MENU ITEM REVIEWS SELECT POLICY
DROP POLICY IF EXISTS "menu_item_reviews_select_policy" ON public.menu_item_reviews;
CREATE POLICY "menu_item_reviews_select_policy"
  ON public.menu_item_reviews
  FOR SELECT
  USING (
    is_hidden = false
    OR (auth.uid() IS NOT NULL AND user_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- MENU ITEM REVIEWS INSERT POLICY
-- Customers can insert only for items in their own delivered order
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
        AND oi.menu_item_id = menu_item_reviews.menu_item_id
    )
  );

-- MENU ITEM REVIEWS UPDATE POLICY
DROP POLICY IF EXISTS "menu_item_reviews_update_policy" ON public.menu_item_reviews;
CREATE POLICY "menu_item_reviews_update_policy"
  ON public.menu_item_reviews
  FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    (
      -- Customer updating own review
      user_id = auth.uid()
      AND user_id = (SELECT r.user_id FROM public.menu_item_reviews r WHERE r.id = menu_item_reviews.id)
      AND menu_item_id = (SELECT r.menu_item_id FROM public.menu_item_reviews r WHERE r.id = menu_item_reviews.id)
      AND order_id = (SELECT r.order_id FROM public.menu_item_reviews r WHERE r.id = menu_item_reviews.id)
    )
    OR
    (
      -- Admin moderating review
      EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'admin'
      )
    )
  );

-- MENU ITEM REVIEWS DELETE POLICY
DROP POLICY IF EXISTS "menu_item_reviews_delete_policy" ON public.menu_item_reviews;
CREATE POLICY "menu_item_reviews_delete_policy"
  ON public.menu_item_reviews
  FOR DELETE TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ------------------------------------------------------------------------------
-- 6. HARDENED TRANSACTIONAL RPCs FOR REVIEWS & MODERATION
-- ------------------------------------------------------------------------------

-- 6.1 Submit or Update Restaurant Review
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

  -- Upsert: If a review for this order already exists, update it; otherwise insert
  INSERT INTO public.restaurant_reviews (
    user_id,
    restaurant_id,
    order_id,
    rating,
    review_text,
    is_hidden,
    updated_at
  )
  VALUES (
    v_user_id,
    v_order.restaurant_id,
    p_order_id,
    p_rating,
    v_clean_text,
    false,
    now()
  )
  ON CONFLICT (order_id)
  DO UPDATE SET
    rating = EXCLUDED.rating,
    review_text = EXCLUDED.review_text,
    updated_at = now()
  RETURNING id INTO v_review_id;

  RETURN jsonb_build_object(
    'success', true,
    'review_id', v_review_id,
    'restaurant_id', v_order.restaurant_id,
    'rating', p_rating,
    'message', 'Restaurant review recorded successfully.'
  );
END;
$$;

-- 6.2 Delete Restaurant Review
CREATE OR REPLACE FUNCTION public.delete_restaurant_review(p_review_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_review record;
  v_is_admin boolean := false;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT id, user_id, restaurant_id INTO v_review
  FROM public.restaurant_reviews
  WHERE id = p_review_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Review not found.';
  END IF;

  -- Check if user is owner or admin
  SELECT (role = 'admin') INTO v_is_admin
  FROM public.profiles
  WHERE id = v_user_id;

  IF v_review.user_id <> v_user_id AND NOT COALESCE(v_is_admin, false) THEN
    RAISE EXCEPTION 'Access denied: You cannot delete another customer review.';
  END IF;

  DELETE FROM public.restaurant_reviews WHERE id = p_review_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Restaurant review deleted successfully.'
  );
END;
$$;

-- 6.3 Submit or Update Menu Item Review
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
  --   a) oi.menu_item_id = p_menu_item_id
  --   b) oi.id::text = p_menu_item_id (in case order_items row uuid was passed)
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

  -- Upsert: One review per item per order
  INSERT INTO public.menu_item_reviews (
    user_id,
    order_id,
    menu_item_id,
    rating,
    review_text,
    is_hidden,
    updated_at
  )
  VALUES (
    v_user_id,
    p_order_id,
    v_resolved_menu_item_id,
    p_rating,
    v_clean_text,
    false,
    now()
  )
  ON CONFLICT (order_id, menu_item_id)
  DO UPDATE SET
    rating = EXCLUDED.rating,
    review_text = EXCLUDED.review_text,
    updated_at = now()
  RETURNING id INTO v_review_id;

  RETURN jsonb_build_object(
    'success', true,
    'review_id', v_review_id,
    'menu_item_id', v_resolved_menu_item_id,
    'rating', p_rating,
    'message', 'Food item review recorded successfully.'
  );
END;
$$;

-- 6.4 Delete Menu Item Review
CREATE OR REPLACE FUNCTION public.delete_menu_item_review(p_review_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id uuid;
  v_review record;
  v_is_admin boolean := false;
BEGIN
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT id, user_id, menu_item_id INTO v_review
  FROM public.menu_item_reviews
  WHERE id = p_review_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Item review not found.';
  END IF;

  SELECT (role = 'admin') INTO v_is_admin
  FROM public.profiles
  WHERE id = v_user_id;

  IF v_review.user_id <> v_user_id AND NOT COALESCE(v_is_admin, false) THEN
    RAISE EXCEPTION 'Access denied: You cannot delete another customer review.';
  END IF;

  DELETE FROM public.menu_item_reviews WHERE id = p_review_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Food item review deleted successfully.'
  );
END;
$$;

-- 6.5 Admin Review Moderation (Hide or Restore)
-- Prevents ordinary admins from changing the original rating or review text!
CREATE OR REPLACE FUNCTION public.moderate_review(
  p_review_type text,      -- 'restaurant' or 'menu_item'
  p_review_id uuid,
  p_is_hidden boolean,
  p_moderation_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin_id uuid;
  v_is_admin boolean := false;
BEGIN
  v_admin_id := auth.uid();
  IF v_admin_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required.';
  END IF;

  SELECT (role = 'admin') INTO v_is_admin
  FROM public.profiles
  WHERE id = v_admin_id;

  IF NOT COALESCE(v_is_admin, false) THEN
    RAISE EXCEPTION 'Administrator privileges required to moderate reviews.';
  END IF;

  IF p_review_type = 'restaurant' THEN
    UPDATE public.restaurant_reviews
    SET is_hidden = p_is_hidden,
        moderation_reason = p_moderation_reason,
        moderated_by = v_admin_id,
        moderated_at = now(),
        updated_at = now()
    WHERE id = p_review_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Restaurant review not found.';
    END IF;
  ELSIF p_review_type = 'menu_item' THEN
    UPDATE public.menu_item_reviews
    SET is_hidden = p_is_hidden,
        moderation_reason = p_moderation_reason,
        moderated_by = v_admin_id,
        moderated_at = now(),
        updated_at = now()
    WHERE id = p_review_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Food item review not found.';
    END IF;
  ELSE
    RAISE EXCEPTION 'Invalid review_type. Expected "restaurant" or "menu_item".';
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'review_id', p_review_id,
    'review_type', p_review_type,
    'is_hidden', p_is_hidden,
    'message', CASE WHEN p_is_hidden THEN 'Review hidden from public views.' ELSE 'Review restored to public views.' END
  );
END;
$$;
