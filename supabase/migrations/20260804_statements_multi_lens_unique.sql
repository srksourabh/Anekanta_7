-- Multi-lens journey: one statement per (topic, author, lens), not per topic alone.
-- Replaces statements_topic_id_author_id_key which blocked a second lens on the same topic.

ALTER TABLE statements
  DROP CONSTRAINT IF EXISTS statements_topic_id_author_id_key;

ALTER TABLE statements
  ADD CONSTRAINT statements_topic_id_author_id_lens_type_id_key
  UNIQUE (topic_id, author_id, lens_type_id);
