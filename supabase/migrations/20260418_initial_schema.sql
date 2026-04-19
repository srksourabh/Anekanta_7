-- Anekanta_7 — Initial Schema Migration
-- Created: 2026-04-18
-- This migration documents the full database schema as deployed to Supabase.

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Auto-update updated_at timestamp on row modification
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Auto-create a profile row when a new auth user is created
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email)
  VALUES (NEW.id, coalesce(NEW.raw_user_meta_data->>'name', ''), NEW.email);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================================
-- TABLES
-- ============================================================================

-- Profiles (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id),
  name text NOT NULL,
  email text NOT NULL,
  bio text,
  profession text,
  website text,
  global_role text NOT NULL DEFAULT 'user'
    CHECK (global_role IN ('user', 'pending_sutradhar', 'sutradhar', 'admin')),
  language_preference text NOT NULL DEFAULT 'en'
    CHECK (language_preference IN ('en', 'bn')),
  willing_to_pay_translation_costs text DEFAULT 'no'
    CHECK (willing_to_pay_translation_costs IN ('yes', 'no', 'maybe')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Lens types (the 7 Anekanta lenses — seeded below)
CREATE TABLE IF NOT EXISTS lens_types (
  id integer PRIMARY KEY,
  name_en text NOT NULL,
  name_bn text NOT NULL,
  prompt_text_en text NOT NULL,
  prompt_text_bn text NOT NULL,
  description_en text NOT NULL,
  description_bn text NOT NULL,
  display_order integer NOT NULL
);

-- Topics
CREATE TABLE IF NOT EXISTS topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  slug text NOT NULL UNIQUE,
  central_question text NOT NULL,
  framing_note text,
  status text NOT NULL DEFAULT 'proposed'
    CHECK (status IN ('proposed', 'approved', 'active', 'mature', 'archived')),
  sutradhar_id uuid REFERENCES profiles(id),
  proposed_by_user_id uuid NOT NULL REFERENCES profiles(id),
  start_date timestamptz,
  end_date timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Topic roles (sutradhar/drashta assignments per topic)
CREATE TABLE IF NOT EXISTS topic_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid NOT NULL REFERENCES topics(id),
  user_id uuid NOT NULL REFERENCES profiles(id),
  role text NOT NULL CHECK (role IN ('sutradhar', 'drashta')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Topic applications (proposals for new topics)
CREATE TABLE IF NOT EXISTS topic_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposed_by_user_id uuid NOT NULL REFERENCES profiles(id),
  requested_sutradhar_id uuid REFERENCES profiles(id),
  title text NOT NULL,
  central_question text NOT NULL,
  rationale text NOT NULL,
  category text,
  wants_to_be_sutradhar boolean NOT NULL DEFAULT false,
  sutradhar_motivation text,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'revision_requested')),
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Sutradhar applications
CREATE TABLE IF NOT EXISTS sutradhar_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id),
  motivation text NOT NULL,
  expertise_note text,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected', 'revision_requested')),
  admin_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Statements (short-form contributions)
CREATE TABLE IF NOT EXISTS statements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid NOT NULL REFERENCES topics(id),
  lens_type_id integer NOT NULL REFERENCES lens_types(id),
  author_id uuid NOT NULL REFERENCES profiles(id),
  short_text text NOT NULL,
  source_language text NOT NULL DEFAULT 'en'
    CHECK (source_language IN ('en', 'bn')),
  translated_text text,
  is_auto_translated boolean NOT NULL DEFAULT false,
  is_translation_edited boolean NOT NULL DEFAULT false,
  is_featured boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'visible'
    CHECK (status IN ('visible', 'hidden', 'deleted')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Statement versions (edit history)
CREATE TABLE IF NOT EXISTS statement_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  statement_id uuid NOT NULL REFERENCES statements(id),
  short_text text NOT NULL,
  edited_by uuid NOT NULL REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Drashta writings (long-form contributions)
CREATE TABLE IF NOT EXISTS drashta_writings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid NOT NULL REFERENCES topics(id),
  author_id uuid NOT NULL REFERENCES profiles(id),
  title text NOT NULL,
  content_format text NOT NULL DEFAULT 'rich_text'
    CHECK (content_format IN ('rich_text', 'markdown', 'pdf')),
  body_text text,
  file_url text,
  language text NOT NULL DEFAULT 'en'
    CHECK (language IN ('en', 'bn')),
  allow_publish boolean NOT NULL DEFAULT false,
  allow_translate boolean NOT NULL DEFAULT false,
  published_status text DEFAULT 'none'
    CHECK (published_status IN ('none', 'open_to_inquiries', 'published')),
  translated_status text DEFAULT 'none'
    CHECK (translated_status IN ('none', 'open_to_inquiries', 'available')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Statement-writing links (join table)
CREATE TABLE IF NOT EXISTS statement_writing_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  statement_id uuid NOT NULL REFERENCES statements(id),
  writing_id uuid NOT NULL REFERENCES drashta_writings(id)
);

-- Topic summaries (synthesis documents)
CREATE TABLE IF NOT EXISTS topic_summaries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid NOT NULL REFERENCES topics(id),
  content jsonb NOT NULL DEFAULT '[]'::jsonb,
  content_format text NOT NULL DEFAULT 'blocknote',
  is_published boolean NOT NULL DEFAULT false,
  published_at timestamptz,
  created_by uuid NOT NULL REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Moderation events (audit log)
CREATE TABLE IF NOT EXISTS moderation_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  topic_id uuid REFERENCES topics(id),
  target_type text NOT NULL
    CHECK (target_type IN ('statement', 'writing', 'topic', 'user')),
  target_id uuid NOT NULL,
  action text NOT NULL
    CHECK (action IN ('add', 'hide', 'unhide', 'delete', 'move_lens', 'feature', 'unfeature', 'request_revision', 'override')),
  reason text,
  performed_by uuid NOT NULL REFERENCES profiles(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- System settings (key-value config)
CREATE TABLE IF NOT EXISTS system_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text NOT NULL UNIQUE,
  value jsonb NOT NULL,
  updated_by uuid REFERENCES profiles(id),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- TRIGGERS
-- ============================================================================

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

CREATE TRIGGER profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER topics_updated_at
  BEFORE UPDATE ON topics
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER statements_updated_at
  BEFORE UPDATE ON statements
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER topic_summaries_updated_at
  BEFORE UPDATE ON topic_summaries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER writings_updated_at
  BEFORE UPDATE ON drashta_writings
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================================
-- SEED DATA: The 7 Anekanta Lenses
-- ============================================================================

INSERT INTO lens_types (id, name_en, name_bn, prompt_text_en, prompt_text_bn, description_en, description_bn, display_order)
VALUES
  (1, 'Agree', 'সম্মত', 'In some respects, I agree because...', 'কিছু ক্ষেত্রে, আমি সম্মত কারণ...', 'Supports the proposition from at least one valid angle', 'অন্তত একটি বৈধ দৃষ্টিকোণ থেকে প্রস্তাবনাকে সমর্থন করে', 1),
  (2, 'Disagree', 'অসম্মত', 'In some respects, I disagree because...', 'কিছু ক্ষেত্রে, আমি অসম্মত কারণ...', 'Opposes the proposition from at least one valid angle', 'অন্তত একটি বৈধ দৃষ্টিকোণ থেকে প্রস্তাবনার বিরোধিতা করে', 2),
  (3, 'Agree and disagree both', 'সম্মত ও অসম্মত উভয়', 'In some respects, I both agree and disagree because...', 'কিছু ক্ষেত্রে, আমি সম্মত ও অসম্মত উভয় কারণ...', 'Sees simultaneous benefit and harm depending on conditions', 'শর্তের উপর নির্ভর করে একই সাথে উপকার ও ক্ষতি দেখে', 3),
  (4, 'Complex', 'জটিল', 'In some respects, this is complex because...', 'কিছু ক্ষেত্রে, এটি জটিল কারণ...', 'Believes the topic exceeds simple yes/no treatment', 'বিশ্বাস করে যে বিষয়টি সরল হ্যাঁ/না-এর বাইরে', 4),
  (5, 'Agree and complex', 'সম্মত ও জটিল', 'I lean toward agreement, but it is complex because...', 'আমি সম্মতির দিকে ঝুঁকি, কিন্তু এটি জটিল কারণ...', 'Leans toward support but requires nuance', 'সমর্থনের দিকে ঝোঁক কিন্তু সূক্ষ্মতা প্রয়োজন', 5),
  (6, 'Disagree and complex', 'অসম্মত ও জটিল', 'I lean toward disagreement, but it is complex because...', 'আমি অসম্মতির দিকে ঝুঁকি, কিন্তু এটি জটিল কারণ...', 'Leans toward disagreement but requires nuance', 'অসম্মতির দিকে ঝোঁক কিন্তু সূক্ষ্মতা প্রয়োজন', 6),
  (7, 'Agree, disagree and complex', 'সম্মত, অসম্মত ও জটিল', 'I see agreement, disagreement, and irreducible complexity because...', 'আমি সম্মতি, অসম্মতি ও অপরিহার্য জটিলতা দেখি কারণ...', 'Sees support, opposition, and irreducible complexity together', 'সমর্থন, বিরোধিতা ও অপরিহার্য জটিলতা একসাথে দেখে', 7)
ON CONFLICT (id) DO NOTHING;
