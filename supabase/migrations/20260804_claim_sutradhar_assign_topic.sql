-- claim_sutradhar_invitation: always assign invitee as topic sutradhar
CREATE OR REPLACE FUNCTION claim_sutradhar_invitation(invite_token text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  user_email text;
  inv sutradhar_invitations%ROWTYPE;
BEGIN
  IF uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Not authenticated');
  END IF;

  SELECT lower(email) INTO user_email FROM profiles WHERE id = uid;
  IF user_email IS NULL OR user_email = '' THEN
    SELECT lower(email) INTO user_email FROM auth.users WHERE id = uid;
  END IF;

  IF user_email IS NULL OR user_email = '' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'No email on account');
  END IF;

  IF invite_token IS NOT NULL AND length(trim(invite_token)) > 0 THEN
    SELECT * INTO inv
    FROM sutradhar_invitations
    WHERE token = trim(invite_token)
      AND status = 'pending'
    FOR UPDATE;
  ELSE
    SELECT * INTO inv
    FROM sutradhar_invitations
    WHERE lower(email) = user_email
      AND status = 'pending'
      AND expires_at > now()
    ORDER BY created_at DESC
    LIMIT 1
    FOR UPDATE;
  END IF;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'No pending invitation');
  END IF;

  IF inv.expires_at <= now() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Invitation expired');
  END IF;

  IF lower(inv.email) <> user_email THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Sign up with the invited email address to accept this invitation'
    );
  END IF;

  UPDATE profiles
  SET global_role = 'sutradhar',
      updated_at = now()
  WHERE id = uid
    AND global_role IN ('user', 'pending_sutradhar', 'sutradhar');

  IF inv.topic_id IS NOT NULL THEN
    UPDATE topics
    SET sutradhar_id = uid,
        updated_at = now()
    WHERE id = inv.topic_id;

    IF NOT EXISTS (
      SELECT 1 FROM topic_roles
      WHERE topic_id = inv.topic_id
        AND user_id = uid
        AND role = 'sutradhar'
    ) THEN
      INSERT INTO topic_roles (topic_id, user_id, role)
      VALUES (inv.topic_id, uid, 'sutradhar');
    END IF;
  END IF;

  UPDATE sutradhar_invitations
  SET status = 'accepted',
      accepted_by = uid,
      accepted_at = now()
  WHERE id = inv.id;

  RETURN jsonb_build_object('ok', true, 'invitation_id', inv.id, 'topic_id', inv.topic_id);
END;
$$;
