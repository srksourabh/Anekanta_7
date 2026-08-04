-- Sutradhar invitations: tokenized signup that auto-grants sutradhar role

CREATE TABLE IF NOT EXISTS sutradhar_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  recipient_name text NOT NULL,
  topic_title text NOT NULL,
  topic_id uuid REFERENCES topics(id) ON DELETE SET NULL,
  token text NOT NULL UNIQUE,
  invited_by uuid NOT NULL REFERENCES profiles(id),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'accepted', 'revoked')),
  accepted_by uuid REFERENCES profiles(id),
  accepted_at timestamptz,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sutradhar_invitations_email_pending_idx
  ON sutradhar_invitations (lower(email))
  WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS sutradhar_invitations_token_idx
  ON sutradhar_invitations (token);

-- Redeem a pending invitation for the signed-in user (by token and/or matching email).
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

  -- Promote to sutradhar (never downgrade admin)
  UPDATE profiles
  SET global_role = 'sutradhar',
      updated_at = now()
  WHERE id = uid
    AND global_role IN ('user', 'pending_sutradhar', 'sutradhar');

  -- Attach to topic when invited for a specific topic without a sutradhar
  IF inv.topic_id IS NOT NULL THEN
    UPDATE topics
    SET sutradhar_id = uid,
        updated_at = now()
    WHERE id = inv.topic_id
      AND (sutradhar_id IS NULL OR sutradhar_id = uid);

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

  RETURN jsonb_build_object('ok', true, 'invitation_id', inv.id);
END;
$$;

REVOKE ALL ON FUNCTION claim_sutradhar_invitation(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION claim_sutradhar_invitation(text) TO authenticated;
