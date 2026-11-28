-- Local development seed. `supabase db reset` / `supabase start` run this after
-- the migrations; `supabase db push` never does, so it can't reach a hosted project.
--
-- Creates one confirmed email user for local testing:
--   email:    demo@honestfit.test
--   password: honestfit-local
-- (Email login must be on: NEXT_PUBLIC_ENABLE_EMAIL_LOGIN=true.)
-- The profile row is created by the on_auth_user_created_handle_profile trigger.

do $$
declare
  demo_id constant uuid := '00000000-0000-4000-8000-00000000d3e0';
  demo_email constant text := 'demo@honestfit.test';
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  )
  values (
    '00000000-0000-0000-0000-000000000000', demo_id, 'authenticated', 'authenticated', demo_email,
    extensions.crypt('honestfit-local', extensions.gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"]}', '{"full_name": "Demo User"}', now(), now(),
    '', '', '', ''
  )
  on conflict (id) do nothing;

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), demo_id, demo_id::text,
    jsonb_build_object('sub', demo_id::text, 'email', demo_email, 'email_verified', true),
    'email', now(), now(), now()
  )
  on conflict do nothing;

  update public.profiles set full_name = 'Demo User' where id = demo_id;
end;
$$;
