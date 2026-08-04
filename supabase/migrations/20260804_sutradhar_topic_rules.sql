-- Enforce Sutradhar ↔ topic business rules (app also enforces these).
-- Safe: orphan topics count was 0 at apply time for project fsdpmpyexagivtbwqqgl.

-- 1) Every topic must have a Sutradhar (no new nulls).
ALTER TABLE topics
  ALTER COLUMN sutradhar_id SET NOT NULL;

-- 2) Admin observability: Sutradhars with zero topics (data cleanup queue).
CREATE OR REPLACE VIEW admin_sutradhar_without_topics AS
SELECT
  p.id,
  p.name,
  p.email,
  p.global_role,
  p.created_at
FROM profiles p
WHERE p.global_role = 'sutradhar'
  AND NOT EXISTS (
    SELECT 1 FROM topics t WHERE t.sutradhar_id = p.id
  );

COMMENT ON VIEW admin_sutradhar_without_topics IS
  'Sutradhar profiles that currently curate zero topics — admin should assign a topic or demote.';

-- 3) Trigger: never clear sutradhar_id; never leave previous Sutradhar with zero topics.
CREATE OR REPLACE FUNCTION enforce_topic_sutradhar_rules()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  prev_role text;
  remaining integer;
BEGIN
  IF NEW.sutradhar_id IS NULL THEN
    RAISE EXCEPTION 'Every topic must have a Sutradhar.';
  END IF;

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

DROP TRIGGER IF EXISTS trg_enforce_topic_sutradhar_rules ON topics;
CREATE TRIGGER trg_enforce_topic_sutradhar_rules
  BEFORE INSERT OR UPDATE OF sutradhar_id ON topics
  FOR EACH ROW
  EXECUTE FUNCTION enforce_topic_sutradhar_rules();

-- 4) claim_sutradhar_invitation: same keep-at-least-one rule on reassignment.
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
  prev_id uuid;
  prev_role text;
  remaining integer;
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

  IF inv.topic_id IS NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error', 'Assign a topic when promoting to Sutradhar.'
    );
  END IF;

  SELECT sutradhar_id INTO prev_id FROM topics WHERE id = inv.topic_id;
  IF prev_id IS NOT NULL AND prev_id <> uid THEN
    SELECT global_role INTO prev_role FROM profiles WHERE id = prev_id;
    IF prev_role = 'sutradhar' THEN
      SELECT count(*)::integer INTO remaining
      FROM topics
      WHERE sutradhar_id = prev_id
        AND id <> inv.topic_id;
      IF remaining < 1 THEN
        RETURN jsonb_build_object(
          'ok', false,
          'error', 'Sutradhar must keep at least one topic'
        );
      END IF;
    END IF;
  END IF;

  UPDATE profiles
  SET global_role = 'sutradhar',
      updated_at = now()
  WHERE id = uid
    AND global_role IN ('user', 'pending_sutradhar', 'sutradhar');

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

  UPDATE sutradhar_invitations
  SET status = 'accepted',
      accepted_by = uid,
      accepted_at = now()
  WHERE id = inv.id;

  RETURN jsonb_build_object('ok', true, 'invitation_id', inv.id, 'topic_id', inv.topic_id);
END;
$$;
