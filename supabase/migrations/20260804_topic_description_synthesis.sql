-- Topic description (overview) + topic synthesis stored in framing_note
-- Topic synthesis = short brief that orients lens choice (not the closing document)

ALTER TABLE topics
  ADD COLUMN IF NOT EXISTS description text;

ALTER TABLE topic_applications
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS topic_synthesis text;

ALTER TABLE sutradhar_applications
  ADD COLUMN IF NOT EXISTS suggested_description text,
  ADD COLUMN IF NOT EXISTS suggested_topic_synthesis text;

COMMENT ON COLUMN topics.description IS
  'Longer overview of the topic shown on the topic page';
COMMENT ON COLUMN topics.framing_note IS
  'Topic synthesis: short orientation text for choosing lenses in the Anekanta framework';
COMMENT ON COLUMN topic_applications.description IS
  'Proposed topic description';
COMMENT ON COLUMN topic_applications.topic_synthesis IS
  'Proposed short synthesis for lens orientation; becomes topics.framing_note on approve';
