-- Sutradhar applications must include a suggested topic / subject area

ALTER TABLE sutradhar_applications
  ADD COLUMN IF NOT EXISTS suggested_topic_title text,
  ADD COLUMN IF NOT EXISTS suggested_central_question text,
  ADD COLUMN IF NOT EXISTS suggested_rationale text,
  ADD COLUMN IF NOT EXISTS subject_area text;

COMMENT ON COLUMN sutradhar_applications.suggested_topic_title IS
  'Topic the applicant wants to curate as Sutradhar';
COMMENT ON COLUMN sutradhar_applications.subject_area IS
  'Subject domain / kind of dialogue they want to lead';
