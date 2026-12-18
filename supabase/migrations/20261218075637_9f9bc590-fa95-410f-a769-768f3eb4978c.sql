CREATE OR REPLACE FUNCTION public.create_user_with_profile(user_email text, user_password text, profile_data jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Only administrators (or trusted server code) may create profiles
  IF COALESCE(auth.role(), '') <> 'service_role'
     AND NOT (auth.uid() IS NOT NULL
              AND public.has_any_role(auth.uid(), ARRAY['admin','super_admin']::app_role[])) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Accès non autorisé');
  END IF;

  -- Prevent duplicates
  IF EXISTS (SELECT 1 FROM public.user_profiles WHERE email = user_email) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Un utilisateur avec cet email existe déjà');
  END IF;

  -- Create profile with NULL user_id (will be linked by trigger upon real signup)
  INSERT INTO public.user_profiles (
    user_id, email, first_name, last_name, username, phone, role, address, city,
    function_title, show_name, birth_date, birth_place, social_security_number,
    guso_id, nationality, bank_details, contracts_fees, availability, skills,
    identity_documents, is_active
  ) VALUES (
    NULL,
    user_email,
    COALESCE(profile_data->>'first_name', ''),
    COALESCE(profile_data->>'last_name', ''),
    COALESCE(profile_data->>'username', split_part(user_email, '@', 1)),
    COALESCE(profile_data->>'phone', ''),
    COALESCE(profile_data->>'role', 'utilisateur'),
    COALESCE(profile_data->>'address', ''),
    COALESCE(profile_data->>'city', ''),
    COALESCE(profile_data->>'function_title', ''),
    COALESCE(profile_data->>'show_name', ''),
    CASE WHEN profile_data->>'birth_date' != '' AND profile_data->>'birth_date' IS NOT NULL
         THEN (profile_data->>'birth_date')::date ELSE NULL END,
    COALESCE(profile_data->>'birth_place', ''),
    COALESCE(profile_data->>'social_security_number', ''),
    COALESCE(profile_data->>'guso_id', ''),
    COALESCE(profile_data->>'nationality', ''),
    COALESCE(profile_data->'bank_details', '{}'::jsonb),
    COALESCE(profile_data->'contracts_fees', '[]'::jsonb),
    profile_data->'availability',
    COALESCE((SELECT array_agg(value::text) FROM jsonb_array_elements_text(profile_data->'skills')), '{}'::text[]),
    COALESCE(profile_data->'identity_documents', '[]'::jsonb),
    true
  );

  RETURN jsonb_build_object(
    'success', true,
    'email', user_email,
    'message', 'Profil créé. Le compte auth sera lié automatiquement lors de l’inscription.'
  );

EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$function$;

CREATE OR REPLACE FUNCTION public.delete_user_completely(target_user_id uuid)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
    profile_exists boolean;
BEGIN
    -- Explicit refusal: no session, no role, or a non-admin role are all denied
    IF COALESCE(auth.role(), '') <> 'service_role'
       AND NOT (auth.uid() IS NOT NULL
                AND public.has_any_role(auth.uid(), ARRAY['admin','super_admin']::app_role[])) THEN
        RETURN json_build_object('success', false, 'error', 'Accès non autorisé');
    END IF;

    SELECT EXISTS(SELECT 1 FROM user_profiles WHERE user_id = target_user_id) INTO profile_exists;

    IF profile_exists THEN
        DELETE FROM user_profiles WHERE user_id = target_user_id;
    ELSE
        DELETE FROM user_profiles WHERE id = target_user_id;
    END IF;

    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'error', 'Utilisateur non trouvé');
    END IF;

    RETURN json_build_object('success', true, 'message', 'Utilisateur supprimé avec succès');

EXCEPTION WHEN others THEN
    RETURN json_build_object('success', false, 'error', SQLERRM);
END;
$function$;

CREATE OR REPLACE FUNCTION public.update_email_contact_links()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Only the management team (or trusted server code) may relink emails
  IF COALESCE(auth.role(), '') <> 'service_role'
     AND NOT (auth.uid() IS NOT NULL
              AND public.has_any_role(auth.uid(), ARRAY['super_admin','admin','manager','collaborator']::app_role[])) THEN
    RAISE EXCEPTION 'Accès non autorisé' USING ERRCODE = 'insufficient_privilege';
  END IF;

  UPDATE emails e
  SET contact_id = c.id
  FROM contacts c
  WHERE e.user_id = c.user_id
    AND e.direction = 'received'
    AND e.from_email = c.email
    AND e.contact_id IS NULL;

  UPDATE emails e
  SET contact_id = c.id
  FROM contacts c
  WHERE e.user_id = c.user_id
    AND e.direction = 'sent'
    AND e.to_email = c.email
    AND e.contact_id IS NULL;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.create_user_with_profile(text, text, jsonb) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.delete_user_completely(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.update_email_contact_links() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_user_with_profile(text, text, jsonb) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.delete_user_completely(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.update_email_contact_links() TO authenticated, service_role;