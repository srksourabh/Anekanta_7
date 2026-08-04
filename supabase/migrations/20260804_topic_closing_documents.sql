-- Topic closing workspace: Sutradhar narrative + AI comprehensive document

CREATE TABLE IF NOT EXISTS topic_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid NOT NULL UNIQUE REFERENCES topics(id) ON DELETE CASCADE,
  closing_narrative text,
  ai_document text,
  citations jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_ai_generated boolean NOT NULL DEFAULT false,
  is_published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  generated_at timestamptz,
  created_by uuid NOT NULL REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER topic_documents_updated_at
  BEFORE UPDATE ON topic_documents
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at();
