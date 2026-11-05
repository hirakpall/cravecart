-- ==============================================================================
-- CRAVECART — COMPLETE DEVELOPER APPROVAL SYSTEM & OWNER SETUP
-- File: supabase/setup_developer_owner.sql
-- Description:
--   Complete, all-in-one SQL script. Creates the developer_owners table,
--   admin_access_requests table, RLS policies, and RPC functions, and configures
--   your account as Developer Owner.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. DEVELOPER OWNERS TABLE & HARDENED OWNER CHECKER
-- ------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.developer_owners (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.developer_owners ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "developer_owners_select_policy" ON public.developer_owners;
CREATE POLICY "developer_owners_select_policy"
  ON public.developer_owners
  FOR SELECT TO authenticated, anon
  USING (true);

-- Ensure permissions for API roles
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON TABLE public.developer_owners TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_developer_owner()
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
    SELECT 1 FROM public.developer_owners
    WHERE user_id = auth.uid()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.is_developer_owner() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_developer_owner() TO anon, authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 2. ADMIN ACCESS REQUESTS TABLE & RLS POLICIES
-- ------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.admin_access_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  reason text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  rejection_reason text
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_one_pending_request_per_user
  ON public.admin_access_requests (user_id)
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_admin_access_requests_status
  ON public.admin_access_requests (status);

CREATE INDEX IF NOT EXISTS idx_admin_access_requests_user_id
  ON public.admin_access_requests (user_id);

CREATE INDEX IF NOT EXISTS idx_admin_access_requests_created_at
  ON public.admin_access_requests (created_at DESC);

ALTER TABLE public.admin_access_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_access_requests_insert_policy" ON public.admin_access_requests;
CREATE POLICY "admin_access_requests_insert_policy"
  ON public.admin_access_requests
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND status = 'pending');

DROP POLICY IF EXISTS "admin_access_requests_select_policy" ON public.admin_access_requests;
CREATE POLICY "admin_access_requests_select_policy"
  ON public.admin_access_requests
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_developer_owner());

DROP POLICY IF EXISTS "admin_access_requests_update_policy" ON public.admin_access_requests;
CREATE POLICY "admin_access_requests_update_policy"
  ON public.admin_access_requests
  FOR UPDATE TO authenticated
  USING (public.is_developer_owner())
  WITH CHECK (public.is_developer_owner());

DROP POLICY IF EXISTS "admin_access_requests_delete_policy" ON public.admin_access_requests;
CREATE POLICY "admin_access_requests_delete_policy"
  ON public.admin_access_requests
  FOR DELETE TO authenticated
  USING (public.is_developer_owner());

-- Ensure permissions for API roles
GRANT ALL ON TABLE public.admin_access_requests TO anon, authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 3. TRANSACTIONAL RPCS (APPROVAL, REJECTION, REVOCATION)
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.approve_admin_access_request(
  p_request_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_request record;
BEGIN
  IF NOT public.is_developer_owner() THEN
    RAISE EXCEPTION 'Access denied: Only the platform developer owner can approve admin access requests.';
  END IF;

  SELECT * INTO v_request
  FROM public.admin_access_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Admin access request not found for id %', p_request_id;
  END IF;

  IF v_request.status = 'approved' THEN
    RETURN jsonb_build_object(
      'success', true,
      'message', 'Request has already been approved.',
      'request_id', p_request_id,
      'user_id', v_request.user_id
    );
  END IF;

  UPDATE public.admin_access_requests
  SET
    status = 'approved',
    reviewed_at = now(),
    reviewed_by = auth.uid(),
    rejection_reason = NULL
  WHERE id = p_request_id;

  UPDATE public.profiles
  SET
    role = 'admin',
    updated_at = now()
  WHERE id = v_request.user_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Admin access request approved successfully. User role upgraded to admin.',
    'request_id', p_request_id,
    'user_id', v_request.user_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.approve_admin_access_request(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.approve_admin_access_request(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.reject_admin_access_request(
  p_request_id uuid,
  p_rejection_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_request record;
BEGIN
  IF NOT public.is_developer_owner() THEN
    RAISE EXCEPTION 'Access denied: Only the platform developer owner can reject admin access requests.';
  END IF;

  SELECT * INTO v_request
  FROM public.admin_access_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Admin access request not found for id %', p_request_id;
  END IF;

  UPDATE public.admin_access_requests
  SET
    status = 'rejected',
    reviewed_at = now(),
    reviewed_by = auth.uid(),
    rejection_reason = p_rejection_reason
  WHERE id = p_request_id;

  UPDATE public.profiles
  SET
    role = 'customer',
    updated_at = now()
  WHERE id = v_request.user_id;

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Admin access request rejected successfully. User remains customer.',
    'request_id', p_request_id,
    'user_id', v_request.user_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.reject_admin_access_request(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reject_admin_access_request(uuid, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.revoke_admin_access(
  p_target_user_id uuid,
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_profile record;
BEGIN
  IF NOT public.is_developer_owner() THEN
    RAISE EXCEPTION 'Access denied: Only the platform developer owner can revoke admin access.';
  END IF;

  IF p_target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Operation not permitted: The developer owner cannot revoke their own account.';
  END IF;

  SELECT * INTO v_profile
  FROM public.profiles
  WHERE id = p_target_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User profile not found for id %', p_target_user_id;
  END IF;

  UPDATE public.profiles
  SET
    role = 'customer',
    updated_at = now()
  WHERE id = p_target_user_id;

  UPDATE public.admin_access_requests
  SET
    status = 'rejected',
    rejection_reason = COALESCE(p_reason, 'Admin access revoked by developer owner'),
    reviewed_at = now(),
    reviewed_by = auth.uid()
  WHERE user_id = p_target_user_id AND status = 'approved';

  RETURN jsonb_build_object(
    'success', true,
    'message', 'Admin privileges revoked successfully. Account role reset to customer.',
    'user_id', p_target_user_id
  );
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_admin_access(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.revoke_admin_access(uuid, text) TO authenticated;

-- ------------------------------------------------------------------------------
-- 4. HARDEN ANTI-PRIVILEGE ESCALATION TRIGGER
-- ------------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    IF public.is_developer_owner() THEN
      RETURN NEW;
    END IF;

    IF (auth.uid() IS NULL OR (auth.jwt() ->> 'role') = 'service_role') THEN
      RETURN NEW;
    END IF;

    RAISE EXCEPTION 'Unauthorized: Only the platform developer owner can change user roles.';
  END IF;
  RETURN NEW;
END;
$$;

-- ------------------------------------------------------------------------------
-- 5. CONFIGURE YOUR DEVELOPER OWNER ACCOUNT
-- ------------------------------------------------------------------------------

DO $$
DECLARE
  -- ⬇️ REPLACE WITH YOUR REAL ACCOUNT EMAIL REGISTERED ON CRAVECART ⬇️
  v_owner_email text := 'your-actual-email@example.com';
  v_user_id uuid;
BEGIN
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = v_owner_email;

  IF v_user_id IS NULL THEN
    RAISE NOTICE '⚠️ Tables & functions created successfully! Note: User % was not found in auth.users yet. If you have not created an account on CraveCart, please sign up first, then re-run this block.', v_owner_email;
  ELSE
    INSERT INTO public.developer_owners (user_id)
    VALUES (v_user_id)
    ON CONFLICT (user_id) DO NOTHING;

    UPDATE public.profiles
    SET role = 'admin', updated_at = now()
    WHERE id = v_user_id;

    RAISE NOTICE '🎉 SUCCESS: % (User ID: %) has been registered as Platform Developer Owner!', v_owner_email, v_user_id;
  END IF;
END;
$$;
