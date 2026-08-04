-- Admin moderation feed: allow Sutradhar edit actions + unified activity view
-- Root cause: inserts used actions outside the old CHECK, so moderation_events stayed empty.

ALTER TABLE moderation_events DROP CONSTRAINT IF EXISTS moderation_events_action_check;

ALTER TABLE moderation_events ADD CONSTRAINT moderation_events_action_check
  CHECK (action IN (
    'add',
    'hide',
    'unhide',
    'delete',
    'move_lens',
    'feature',
    'unfeature',
    'request_revision',
    'override',
    'edit',
    'sutradhar_edit_short_note',
    'sutradhar_edit_detail_paper',
    'assign_sutradhar',
    'reassign_sutradhar'
  ));

-- Unified chronological feed: moderation events + statement edit history
CREATE OR REPLACE VIEW admin_activity_feed AS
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
INNER JOIN statements s ON s.id = sv.statement_id;

GRANT SELECT ON admin_activity_feed TO authenticated;
GRANT SELECT ON admin_activity_feed TO anon;
GRANT SELECT ON admin_activity_feed TO service_role;
