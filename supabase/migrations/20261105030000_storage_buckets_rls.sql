-- ==============================================================================
-- CRAVECART — SUPABASE STORAGE BUCKETS & RLS POLICIES MIGRATION
-- Migration: 20261105030000_storage_buckets_rls.sql
-- Description:
--   1. Ensures 'restaurant-images' and 'food-images' buckets are configured and public.
--   2. Enforces Row Level Security (RLS) on storage.objects:
--      - Public SELECT: Anyone (anonymous and authenticated customers) can view images.
--      - Admin INSERT/UPDATE/DELETE: Only verified administrators (profiles.role = 'admin')
--        can upload, modify, or remove images.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. CONFIGURE STORAGE BUCKETS
-- ------------------------------------------------------------------------------

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES 
  (
    'restaurant-images',
    'restaurant-images',
    true,
    5242880, -- 5MB limit
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
  ),
  (
    'food-images',
    'food-images',
    true,
    5242880, -- 5MB limit
    ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
  )
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];

-- ------------------------------------------------------------------------------
-- 2. PUBLIC VIEWING POLICIES (SELECT)
-- ------------------------------------------------------------------------------

DROP POLICY IF EXISTS "Public can view restaurant images" ON storage.objects;
CREATE POLICY "Public can view restaurant images"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'restaurant-images');

DROP POLICY IF EXISTS "Public can view food images" ON storage.objects;
CREATE POLICY "Public can view food images"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'food-images');

-- ------------------------------------------------------------------------------
-- 3. ADMIN UPLOAD POLICIES (INSERT)
-- ------------------------------------------------------------------------------

DROP POLICY IF EXISTS "Admins can upload restaurant images" ON storage.objects;
CREATE POLICY "Admins can upload restaurant images"
  ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'restaurant-images'
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Admins can upload food images" ON storage.objects;
CREATE POLICY "Admins can upload food images"
  ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'food-images'
    AND public.is_admin()
  );

-- ------------------------------------------------------------------------------
-- 4. ADMIN UPDATE POLICIES (UPDATE)
-- ------------------------------------------------------------------------------

DROP POLICY IF EXISTS "Admins can update restaurant images" ON storage.objects;
CREATE POLICY "Admins can update restaurant images"
  ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'restaurant-images'
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id = 'restaurant-images'
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Admins can update food images" ON storage.objects;
CREATE POLICY "Admins can update food images"
  ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'food-images'
    AND public.is_admin()
  )
  WITH CHECK (
    bucket_id = 'food-images'
    AND public.is_admin()
  );

-- ------------------------------------------------------------------------------
-- 5. ADMIN DELETE POLICIES (DELETE)
-- ------------------------------------------------------------------------------

DROP POLICY IF EXISTS "Admins can delete restaurant images" ON storage.objects;
CREATE POLICY "Admins can delete restaurant images"
  ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'restaurant-images'
    AND public.is_admin()
  );

DROP POLICY IF EXISTS "Admins can delete food images" ON storage.objects;
CREATE POLICY "Admins can delete food images"
  ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'food-images'
    AND public.is_admin()
  );
