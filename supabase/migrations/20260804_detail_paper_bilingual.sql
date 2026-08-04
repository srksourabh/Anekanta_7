-- Detail Paper: bilingual body storage + writing asset storage

ALTER TABLE drashta_writings
  ADD COLUMN IF NOT EXISTS translated_body_text text,
  ADD COLUMN IF NOT EXISTS is_auto_translated boolean NOT NULL DEFAULT false;

-- Public bucket for images embedded in Detail Papers
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'writing-assets',
  'writing-assets',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/gif', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to upload into their own folder: {userId}/*
CREATE POLICY "Authenticated users can upload writing assets"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'writing-assets'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Anyone can read writing assets"
  ON storage.objects FOR SELECT
  TO public
  USING (bucket_id = 'writing-assets');

CREATE POLICY "Users can update their own writing assets"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'writing-assets'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete their own writing assets"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'writing-assets'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
