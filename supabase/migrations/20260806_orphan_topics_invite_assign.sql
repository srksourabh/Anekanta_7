-- Approach A: topics may arrive without a Sutradhar; invite assigns them.
-- Multi-topic invites to the same email stack and are all claimed on signup.

-- 1) Allow unassigned topics again.
ALTER TABLE topics
  ALTER COLUMN sutradhar_id DROP NOT NULL;

-- 2) Trigger: orphans allowed; still protect previous Sutradhar from zero topics.
CREATE OR REPLACE FUNCTION enforce_topic_sutradhar_rules()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  prev_role text;
  remaining integer;
BEGIN
  IF TG_OP = 'UPDATE'
     AND OLD.sutradhar_id IS DISTINCT FROM NEW.sutradhar_id
     AND OLD.sutradhar_id IS NOT NULL THEN
    SELECT global_role INTO prev_role
    FROM profiles
    WHERE id = OLD.sutradhar_id;

    IF prev_role = 'sutradhar' THEN
      SELECT count(*)::integer INTO remaining
      FROM topics
      WHERE sutradhar_id = OLD.sutradhar_id
        AND id <> NEW.id;

      IF remaining < 1 THEN
        RAISE EXCEPTION 'Sutradhar must keep at least one topic';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- 3) Claim: promote invitee, then assign every pending invite topic for that email.
--    Invites target unassigned topics; already-owned-by-self topics are idempotent.
CREATE OR REPLACE FUNCTION claim_sutradhar_invitation(invite_token text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  user_email text;
  token_invite sutradhar_invitations%ROWTYPE;
  pending RECORD;
  assigned_count integer := 0;
  primary_invitation_id uuid;
  primary_topic_id uuid;
  token_trim text;
  updated_rows integer;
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

  token_trim := NULLIF(trim(COALESCE(invite_token, '')), '');

  IF token_trim IS NOT NULL THEN
    SELECT * INTO token_invite
    FROM sutradhar_invitations
    WHERE token = token_trim
      AND status = 'pending'
    FOR UPDATE;

    IF NOT FOUND THEN
      RETURN jsonb_build_object('ok', false, 'error', 'No pending invitation');
    END IF;

    IF token_invite.expires_at <= now() THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Invitation expired');
    END IF;

    IF lower(token_invite.email) <> user_email THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error', 'Sign up with the invited email address to accept this invitation'
      );
    END IF;
  ELSIF NOT EXISTS (
    SELECT 1
    FROM sutradhar_invitations
    WHERE lower(email) = user_email
      AND status = 'pending'
      AND expires_at > now()
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'No pending invitation');
  END IF;

  UPDATE profiles
  SET global_role = 'sutradhar',
      updated_at = now()
  WHERE id = uid
    AND global_role IN ('user', 'pending_sutradhar', 'sutradhar');

  FOR pending IN
    SELECT *
    FROM sutradhar_invitations
    WHERE status = 'pending'
      AND expires_at > now()
      AND lower(email) = user_email
    ORDER BY
      CASE WHEN token_trim IS NOT NULL AND token = token_trim THEN 0 ELSE 1 END,
      created_at ASC
    FOR UPDATE
  LOOP
    IF pending.topic_id IS NULL THEN
      CONTINUE;
    END IF;

    UPDATE topics
    SET sutradhar_id = uid,
        updated_at = now()
    WHERE id = pending.topic_id
      AND (sutradhar_id IS NULL OR sutradhar_id = uid);

    GET DIAGNOSTICS updated_rows = ROW_COUNT;
    IF updated_rows < 1 THEN
      -- Topic already assigned to someone else; leave invite pending for admin.
      CONTINUE;
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM topic_roles
      WHERE topic_id = pending.topic_id
        AND user_id = uid
        AND role = 'sutradhar'
    ) THEN
      INSERT INTO topic_roles (topic_id, user_id, role)
      VALUES (pending.topic_id, uid, 'sutradhar');
    END IF;

    UPDATE sutradhar_invitations
    SET status = 'accepted',
        accepted_by = uid,
        accepted_at = now()
    WHERE id = pending.id;

    assigned_count := assigned_count + 1;

    IF primary_invitation_id IS NULL THEN
      primary_invitation_id := pending.id;
      primary_topic_id := pending.topic_id;
    END IF;
  END LOOP;

  IF assigned_count < 1 THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'No assignable topics on pending invitations'
    );
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'invitation_id', primary_invitation_id,
    'topic_id', primary_topic_id,
    'assigned_count', assigned_count
  );
END;
$$;
