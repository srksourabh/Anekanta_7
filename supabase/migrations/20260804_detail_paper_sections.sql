-- Structured Detail Paper sections (JSON) + docx uploads

ALTER TABLE drashta_writings
  ADD COLUMN IF NOT EXISTS sections_json jsonb;

-- Allow docx alongside existing formats
ALTER TABLE drashta_writings DROP CONSTRAINT IF EXISTS drashta_writings_content_format_check;
ALTER TABLE drashta_writings
  ADD CONSTRAINT drashta_writings_content_format_check
  CHECK (content_format IN ('rich_text', 'markdown', 'pdf', 'docx', 'structured'));

-- Extend writing-assets bucket for document uploads
UPDATE storage.buckets
SET
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY[
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword'
  ]
WHERE id = 'writing-assets';
