-- ==============================================================================
-- CRAVECART: Create or Promote Platform Administrator
-- Run this script in the Supabase Dashboard SQL Editor
-- ==============================================================================

DO $$
DECLARE
  v_user_id uuid := gen_random_uuid();
  v_email text := 'admin@cravecart.com';
  v_password text := 'Admin@123456'; -- Replace with your desired admin password
  v_name text := 'Platform Administrator';
BEGIN
  -- Check if user already exists in auth.users
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = v_email) THEN
    -- 1. Create user in Supabase auth.users
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      v_user_id,
      'authenticated',
      'authenticated',
      v_email,
      crypt(v_password, gen_salt('bf')),
      now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('full_name', v_name),
      now(),
      now()
    );

    -- 2. Update profile to role = 'admin' (the trigger on_auth_user_created created it with 'customer')
    UPDATE public.profiles
    SET role = 'admin', full_name = v_name
    WHERE id = v_user_id;

    RAISE NOTICE 'Admin account % created successfully with role admin!', v_email;
  ELSE
    -- If account already exists, simply elevate its role to admin
    UPDATE public.profiles
    SET role = 'admin'
    WHERE email = v_email;

    RAISE NOTICE 'Existing account % has been promoted to admin!', v_email;
  END IF;
END $$;
