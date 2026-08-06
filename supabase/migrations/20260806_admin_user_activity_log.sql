-- Broad admin activity log: all users, all major platform activities.
CREATE OR REPLACE VIEW admin_user_activity_log AS
-- Moderation / Sutradhar admin actions
SELECT
  me.id,
  me.created_at,
  me.topic_id,
  me.target_type,
  me.target_id,
  me.action,
  me.reason,
  me.performed_by,
  'moderation'::text AS source
FROM moderation_events me

UNION ALL

-- Statement short-note edits
SELECT
  sv.id,
  sv.created_at,
  s.topic_id,
  'statement'::text AS target_type,
  sv.statement_id AS target_id,
  'edit'::text AS action,
  left(sv.short_text, 160) AS reason,
  sv.edited_by AS performed_by,
  'statement_version'::text AS source
FROM statement_versions sv
INNER JOIN statements s ON s.id = sv.statement_id

UNION ALL

-- New contributions (statements)
SELECT
  st.id,
  st.created_at,
  st.topic_id,
  'statement'::text AS target_type,
  st.id AS target_id,
  'contribute'::text AS action,
  left(st.short_text, 160) AS reason,
  st.author_id AS performed_by,
  'statement'::text AS source
FROM statements st

UNION ALL

-- Detail papers / writings
SELECT
  w.id,
  w.created_at,
  w.topic_id,
  'writing'::text AS target_type,
  w.id AS target_id,
  'submit_writing'::text AS action,
  left(COALESCE(w.title, ''), 160) AS reason,
  w.author_id AS performed_by,
  'writing'::text AS source
FROM drashta_writings w

UNION ALL

-- Topic proposals
SELECT
  ta.id,
  ta.created_at,
  NULL::uuid AS topic_id,
  'topic_application'::text AS target_type,
  ta.id AS target_id,
  'propose_topic'::text AS action,
  left(ta.title, 160) AS reason,
  ta.proposed_by_user_id AS performed_by,
  'topic_application'::text AS source
FROM topic_applications ta

UNION ALL

-- Sutradhar applications
SELECT
  sa.id,
  sa.created_at,
  NULL::uuid AS topic_id,
  'sutradhar_application'::text AS target_type,
  sa.id AS target_id,
  'apply_sutradhar'::text AS action,
  left(COALESCE(sa.suggested_topic_title, sa.motivation, ''), 160) AS reason,
  sa.user_id AS performed_by,
  'sutradhar_application'::text AS source
FROM sutradhar_applications sa

UNION ALL

-- Account signups
SELECT
  p.id,
  p.created_at,
  NULL::uuid AS topic_id,
  'user'::text AS target_type,
  p.id AS target_id,
  'signup'::text AS action,
  COALESCE(p.email, p.name)::text AS reason,
  p.id AS performed_by,
  'profile'::text AS source
FROM profiles p

UNION ALL

-- Sutradhar invitations sent
SELECT
  si.id,
  si.created_at,
  si.topic_id,
  'invitation'::text AS target_type,
  si.id AS target_id,
  'invite_sutradhar'::text AS action,
  left(
    COALESCE(si.recipient_name, '') || ' <' || si.email || '> — ' || COALESCE(si.topic_title, ''),
    160
  ) AS reason,
  si.invited_by AS performed_by,
  'sutradhar_invitation'::text AS source
FROM sutradhar_invitations si
WHERE si.invited_by IS NOT NULL

UNION ALL

-- Sutradhar invitations accepted
SELECT
  si.id,
  COALESCE(si.accepted_at, si.created_at) AS created_at,
  si.topic_id,
  'invitation'::text AS target_type,
  si.id AS target_id,
  'accept_invite'::text AS action,
  left(COALESCE(si.topic_title, ''), 160) AS reason,
  si.accepted_by AS performed_by,
  'sutradhar_invitation_accept'::text AS source
FROM sutradhar_invitations si
WHERE si.status = 'accepted'
  AND si.accepted_by IS NOT NULL;

GRANT SELECT ON admin_user_activity_log TO authenticated;
GRANT SELECT ON admin_user_activity_log TO anon;
GRANT SELECT ON admin_user_activity_log TO service_role;

COMMENT ON VIEW admin_user_activity_log IS
  'Unified activity for all users: signups, contributions, writings, applications, invites, moderation.';
