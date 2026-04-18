# Anekanta — Master Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Anekanta — a bilingual structured dialogue platform with 7-lens heptagon visualization, Sutradhar curation, and archival knowledge objects.

**Architecture:** Next.js 14 App Router for the frontend + Supabase (PostgreSQL, Auth, Storage) for the backend. Tailwind CSS for styling. BlockNote for rich text editing. All server-side logic via Supabase Row Level Security and Edge Functions. No separate backend server.

**Tech Stack:**
- **Framework:** Next.js 14+ (App Router, Server Components, Server Actions)
- **Database:** Supabase PostgreSQL
- **Auth:** Supabase Auth (Email/password + Google OAuth)
- **Storage:** Supabase Storage (for long writings, file uploads)
- **CSS:** Tailwind CSS v4
- **Editor:** BlockNote (Notion-like blocks)
- **Icons:** Lucide React (sparingly)
- **Fonts:** Google Fonts — Playfair Display, Inter, Noto Serif Bengali, Noto Sans Bengali
- **Translation API:** Google Cloud Translation (for short statement auto-translation)
- **Deployment:** Vercel
- **Language:** TypeScript (strict mode)

**Specs:**
- PRD: `docs/superpowers/specs/2026-04-18-anekanta-prd-spec.md`
- Design System: `docs/superpowers/specs/2026-04-18-anekanta-design-system.md`

---

## Phase Overview

| Phase | Name | What It Delivers | Dependency |
|-------|------|-----------------|------------|
| 1 | Foundation | Project scaffold, database schema, auth, design tokens, layout shell | None |
| 2 | Topic System | Topic CRUD, lifecycle state machine, heptagon component, topic page | Phase 1 |
| 3 | Contributions | Drashta statements, lens selection, long writing upload, auto-translation | Phase 2 |
| 4 | Sutradhar Tools | Dashboard, curation actions, BlockNote synthesis editor, moderation audit trail | Phase 3 |
| 5 | Admin Panel | User/topic approvals, role management, moderation logs, system settings | Phase 4 |
| 6 | Polish & Launch | Archive experience, bilingual chrome, mobile optimization, homepage, SEO | Phase 5 |

Each phase has its own detailed plan document. Phase 1 is fully specified below. Subsequent phases get detailed plans when the previous phase is complete and reviewed.

---

## File Structure (Full Project)

```
anekanta/
├── .env.local                          # Supabase keys, Google Translate API key
├── .env.example                        # Template for env vars
├── next.config.ts                      # Next.js config
├── tailwind.config.ts                  # Design tokens, fonts, colors
├── tsconfig.json                       # TypeScript strict mode
├── package.json
│
├── supabase/
│   ├── migrations/
│   │   ├── 001_create_users.sql
│   │   ├── 002_create_lens_types.sql
│   │   ├── 003_create_topics.sql
│   │   ├── 004_create_statements.sql
│   │   ├── 005_create_writings.sql
│   │   ├── 006_create_applications.sql
│   │   ├── 007_create_moderation.sql
│   │   └── 008_create_rls_policies.sql
│   └── seed.sql                        # 7 lens types + admin user
│
├── src/
│   ├── app/
│   │   ├── layout.tsx                  # Root layout: fonts, locale, nav
│   │   ├── page.tsx                    # Homepage
│   │   ├── globals.css                 # Tailwind imports + design tokens
│   │   │
│   │   ├── (auth)/
│   │   │   ├── login/page.tsx
│   │   │   ├── signup/page.tsx
│   │   │   └── callback/route.ts       # OAuth callback
│   │   │
│   │   ├── topics/
│   │   │   ├── page.tsx                # Topics listing (active + archive)
│   │   │   ├── [slug]/
│   │   │   │   ├── page.tsx            # Topic page (heptagon + lenses)
│   │   │   │   ├── contribute/page.tsx # Drashta contribution form
│   │   │   │   └── repository/
│   │   │   │       └── [userId]/page.tsx # Drashta repository
│   │   │   └── propose/page.tsx        # Topic proposal form
│   │   │
│   │   ├── profile/
│   │   │   ├── page.tsx                # User profile view/edit
│   │   │   └── apply-sutradhar/page.tsx
│   │   │
│   │   ├── sutradhar/
│   │   │   ├── dashboard/page.tsx      # Sutradhar topic management
│   │   │   └── [topicId]/
│   │   │       ├── curate/page.tsx     # Curation tools
│   │   │       └── synthesis/page.tsx  # BlockNote synthesis editor
│   │   │
│   │   ├── admin/
│   │   │   ├── layout.tsx              # Admin layout with sidebar
│   │   │   ├── page.tsx               # Admin dashboard
│   │   │   ├── users/page.tsx
│   │   │   ├── topics/page.tsx
│   │   │   ├── moderation/page.tsx
│   │   │   └── settings/page.tsx
│   │   │
│   │   └── api/
│   │       └── translate/route.ts      # Google Translate proxy
│   │
│   ├── components/
│   │   ├── layout/
│   │   │   ├── navbar.tsx
│   │   │   ├── footer.tsx
│   │   │   └── mobile-menu.tsx
│   │   │
│   │   ├── heptagon/
│   │   │   ├── heptagon.tsx            # Main SVG heptagon component
│   │   │   ├── heptagon-mini.tsx       # Small inline heptagon for cards
│   │   │   └── heptagon-utils.ts       # Geometry calculations
│   │   │
│   │   ├── topic/
│   │   │   ├── topic-card.tsx          # Homepage topic card
│   │   │   ├── topic-header.tsx
│   │   │   ├── lens-section.tsx
│   │   │   ├── statement-card.tsx
│   │   │   ├── sutradhar-block.tsx
│   │   │   ├── contributors-area.tsx
│   │   │   └── status-badge.tsx
│   │   │
│   │   ├── forms/
│   │   │   ├── topic-proposal-form.tsx
│   │   │   ├── statement-form.tsx
│   │   │   ├── sutradhar-application-form.tsx
│   │   │   └── profile-form.tsx
│   │   │
│   │   ├── editor/
│   │   │   ├── block-editor.tsx        # BlockNote wrapper
│   │   │   └── block-renderer.tsx      # Read-only rendered blocks
│   │   │
│   │   ├── translation/
│   │   │   ├── translation-panel.tsx   # Side panel / bottom sheet
│   │   │   └── language-indicator.tsx
│   │   │
│   │   └── ui/
│   │       ├── button.tsx
│   │       ├── input.tsx
│   │       ├── textarea.tsx
│   │       ├── select.tsx
│   │       ├── skeleton.tsx
│   │       └── overline.tsx            # Uppercase label component
│   │
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts              # Browser Supabase client
│   │   │   ├── server.ts              # Server Supabase client
│   │   │   └── middleware.ts          # Auth middleware
│   │   │
│   │   ├── types/
│   │   │   ├── database.ts            # Generated Supabase types
│   │   │   ├── roles.ts               # Role enums and guards
│   │   │   └── lenses.ts              # Lens type definitions
│   │   │
│   │   ├── actions/
│   │   │   ├── auth.ts                # Sign up, sign in, sign out
│   │   │   ├── topics.ts             # Topic CRUD + lifecycle transitions
│   │   │   ├── statements.ts         # Statement CRUD + versioning
│   │   │   ├── writings.ts           # Long writing upload/manage
│   │   │   ├── applications.ts       # Sutradhar + topic applications
│   │   │   ├── moderation.ts         # Moderation actions + audit log
│   │   │   └── translation.ts        # Auto-translate short statements
│   │   │
│   │   ├── hooks/
│   │   │   ├── use-user.ts
│   │   │   ├── use-topic.ts
│   │   │   └── use-locale.ts
│   │   │
│   │   └── i18n/
│   │       ├── en.json                # English UI strings
│   │       ├── bn.json                # Bengali UI strings
│   │       └── index.ts               # Locale provider
│   │
│   └── middleware.ts                   # Next.js middleware (auth + locale)
│
├── public/
│   └── fonts/                          # Self-hosted font files (optional)
│
└── tests/
    ├── unit/
    │   ├── heptagon-utils.test.ts
    │   ├── roles.test.ts
    │   └── lenses.test.ts
    ├── integration/
    │   ├── topics.test.ts
    │   ├── statements.test.ts
    │   └── moderation.test.ts
    └── e2e/
        ├── auth.spec.ts
        ├── topic-lifecycle.spec.ts
        └── contribution.spec.ts
```

---

# PHASE 1: Foundation

**Goal:** Scaffold the project, create the database schema, implement auth, set up design tokens, and build the layout shell with navigation.

**Milestone:** A deployed site with working auth, empty homepage layout, and the database ready for topic data.

---

### Task 1: Project Scaffold

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `tailwind.config.ts`, `.env.example`, `.gitignore`

- [ ] **Step 1: Create Next.js project**

```bash
npx create-next-app@latest anekanta --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
cd anekanta
```

- [ ] **Step 2: Install core dependencies**

```bash
npm install @supabase/supabase-js @supabase/ssr @blocknote/core @blocknote/react @blocknote/mantine lucide-react
npm install -D supabase @types/node vitest @testing-library/react @testing-library/jest-dom playwright @playwright/test
```

- [ ] **Step 3: Create .env.example**

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your-project-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Google Cloud Translation
GOOGLE_TRANSLATE_API_KEY=your-api-key

# App
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

- [ ] **Step 4: Configure TypeScript strict mode in tsconfig.json**

Ensure `"strict": true` is set in `compilerOptions`.

- [ ] **Step 5: Commit**

```bash
git init
git add -A
git commit -m "feat: scaffold Next.js project with core dependencies"
```

---

### Task 2: Design Tokens in Tailwind

**Files:**
- Modify: `tailwind.config.ts`
- Modify: `src/app/globals.css`

- [ ] **Step 1: Configure Tailwind with Anekanta design tokens**

```typescript
// tailwind.config.ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        alabaster: "#F9F8F6",
        charcoal: "#1A1A1A",
        taupe: "#EBE5DE",
        "warm-grey": "#6C6863",
        teal: {
          DEFAULT: "#2B6B5E",
          light: "#E8F0EE",
        },
      },
      fontFamily: {
        serif: ["Playfair Display", "Noto Serif Bengali", "Georgia", "serif"],
        sans: ["Inter", "Noto Sans Bengali", "system-ui", "sans-serif"],
      },
      borderRadius: {
        none: "0px",
      },
      maxWidth: {
        content: "1280px",
        prose: "65ch",
      },
      transitionDuration: {
        "400": "400ms",
        "500": "500ms",
        "700": "700ms",
      },
    },
  },
  plugins: [],
};

export default config;
```

- [ ] **Step 2: Set up globals.css with font imports and base styles**

```css
/* src/app/globals.css */
@import "tailwindcss";

@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Playfair+Display:wght@400;500;600;700&family=Noto+Sans+Bengali:wght@300;400;500;600;700&family=Noto+Serif+Bengali:wght@400;500;600;700&display=swap');

@layer base {
  html {
    font-family: "Inter", "Noto Sans Bengali", system-ui, sans-serif;
    background-color: #F9F8F6;
    color: #1A1A1A;
  }

  * {
    border-radius: 0px;
  }

  body {
    font-size: 1rem;
    line-height: 1.625;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  h1, h2, h3, h4, h5, h6 {
    font-family: "Playfair Display", "Noto Serif Bengali", Georgia, serif;
    line-height: 1.25;
  }

  ::selection {
    background-color: #E8F0EE;
    color: #1A1A1A;
  }

  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after {
      animation-duration: 0.01ms !important;
      transition-duration: 0.01ms !important;
    }
  }
}
```

- [ ] **Step 3: Verify dev server starts**

```bash
npm run dev
```

Expected: Server starts at localhost:3000 with warm alabaster background.

- [ ] **Step 4: Commit**

```bash
git add tailwind.config.ts src/app/globals.css
git commit -m "feat: configure design tokens — colors, fonts, spacing per design system"
```

---

### Task 3: Supabase Client Setup

**Files:**
- Create: `src/lib/supabase/client.ts`
- Create: `src/lib/supabase/server.ts`
- Create: `src/lib/supabase/middleware.ts`
- Create: `src/middleware.ts`

- [ ] **Step 1: Create browser Supabase client**

```typescript
// src/lib/supabase/client.ts
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

- [ ] **Step 2: Create server Supabase client**

```typescript
// src/lib/supabase/server.ts
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component — ignored
          }
        },
      },
    }
  );
}
```

- [ ] **Step 3: Create middleware helper**

```typescript
// src/lib/supabase/middleware.ts
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  await supabase.auth.getUser();
  return supabaseResponse;
}
```

- [ ] **Step 4: Create Next.js middleware**

```typescript
// src/middleware.ts
import { type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

export async function middleware(request: NextRequest) {
  return await updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
```

- [ ] **Step 5: Commit**

```bash
git add src/lib/supabase/ src/middleware.ts
git commit -m "feat: configure Supabase client for browser, server, and middleware"
```

---

### Task 4: Database Schema — Core Tables

**Files:**
- Create: `supabase/migrations/001_create_users.sql`
- Create: `supabase/migrations/002_create_lens_types.sql`
- Create: `supabase/migrations/003_create_topics.sql`
- Create: `supabase/migrations/004_create_statements.sql`
- Create: `supabase/migrations/005_create_writings.sql`
- Create: `supabase/migrations/006_create_applications.sql`
- Create: `supabase/migrations/007_create_moderation.sql`

- [ ] **Step 1: Users table (extends Supabase auth.users)**

```sql
-- supabase/migrations/001_create_users.sql

-- Profile table extending Supabase auth
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  email text not null,
  bio text,
  profession text,
  website text,
  global_role text not null default 'user'
    check (global_role in ('user', 'pending_sutradhar', 'sutradhar', 'admin')),
  language_preference text not null default 'en'
    check (language_preference in ('en', 'bn')),
  willing_to_pay_translation_costs text default 'no'
    check (willing_to_pay_translation_costs in ('yes', 'no', 'maybe')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', ''),
    new.email
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Auto-update updated_at
create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.update_updated_at();
```

- [ ] **Step 2: Lens types (seeded, immutable)**

```sql
-- supabase/migrations/002_create_lens_types.sql

create table public.lens_types (
  id integer primary key,
  name_en text not null,
  name_bn text not null,
  prompt_text_en text not null,
  prompt_text_bn text not null,
  description_en text not null,
  description_bn text not null,
  display_order integer not null
);

insert into public.lens_types (id, name_en, name_bn, prompt_text_en, prompt_text_bn, description_en, description_bn, display_order) values
(1, 'Agree', 'সম্মত', 'In some respects, I agree because...', 'কিছু ক্ষেত্রে, আমি সম্মত কারণ...', 'Supports the proposition from at least one valid angle', 'অন্তত একটি বৈধ দৃষ্টিকোণ থেকে প্রস্তাবনাকে সমর্থন করে', 1),
(2, 'Disagree', 'অসম্মত', 'In some respects, I disagree because...', 'কিছু ক্ষেত্রে, আমি অসম্মত কারণ...', 'Opposes the proposition from at least one valid angle', 'অন্তত একটি বৈধ দৃষ্টিকোণ থেকে প্রস্তাবনার বিরোধিতা করে', 2),
(3, 'Agree and disagree both', 'সম্মত ও অসম্মত উভয়', 'In some respects, I both agree and disagree because...', 'কিছু ক্ষেত্রে, আমি সম্মত ও অসম্মত উভয় কারণ...', 'Sees simultaneous benefit and harm depending on conditions', 'শর্তের উপর নির্ভর করে একই সাথে উপকার ও ক্ষতি দেখে', 3),
(4, 'Complex', 'জটিল', 'In some respects, this is complex because...', 'কিছু ক্ষেত্রে, এটি জটিল কারণ...', 'Believes the topic exceeds simple yes/no treatment', 'বিশ্বাস করে যে বিষয়টি সরল হ্যাঁ/না-এর বাইরে', 4),
(5, 'Agree and complex', 'সম্মত ও জটিল', 'I lean toward agreement, but it is complex because...', 'আমি সম্মতির দিকে ঝুঁকি, কিন্তু এটি জটিল কারণ...', 'Leans toward support but requires nuance', 'সমর্থনের দিকে ঝোঁক কিন্তু সূক্ষ্মতা প্রয়োজন', 5),
(6, 'Disagree and complex', 'অসম্মত ও জটিল', 'I lean toward disagreement, but it is complex because...', 'আমি অসম্মতির দিকে ঝুঁকি, কিন্তু এটি জটিল কারণ...', 'Leans toward disagreement but requires nuance', 'অসম্মতির দিকে ঝোঁক কিন্তু সূক্ষ্মতা প্রয়োজন', 6),
(7, 'Agree, disagree and complex', 'সম্মত, অসম্মত ও জটিল', 'I see agreement, disagreement, and irreducible complexity because...', 'আমি সম্মতি, অসম্মতি ও অপরিহার্য জটিলতা দেখি কারণ...', 'Sees support, opposition, and irreducible complexity together', 'সমর্থন, বিরোধিতা ও অপরিহার্য জটিলতা একসাথে দেখে', 7);
```

- [ ] **Step 3: Topics table**

```sql
-- supabase/migrations/003_create_topics.sql

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique not null,
  central_question text not null,
  framing_note text,
  status text not null default 'proposed'
    check (status in ('proposed', 'approved', 'active', 'mature', 'archived')),
  sutradhar_id uuid references public.profiles(id),
  proposed_by_user_id uuid references public.profiles(id) not null,
  start_date timestamptz,
  end_date timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger topics_updated_at
  before update on public.topics
  for each row execute procedure public.update_updated_at();

create index idx_topics_status on public.topics(status);
create index idx_topics_slug on public.topics(slug);
```

- [ ] **Step 4: Statements and versions tables**

```sql
-- supabase/migrations/004_create_statements.sql

create table public.statements (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid references public.topics(id) on delete cascade not null,
  lens_type_id integer references public.lens_types(id) not null,
  author_id uuid references public.profiles(id) not null,
  short_text text not null,
  source_language text not null default 'en'
    check (source_language in ('en', 'bn')),
  translated_text text,
  is_auto_translated boolean not null default false,
  is_translation_edited boolean not null default false,
  is_featured boolean not null default false,
  status text not null default 'visible'
    check (status in ('visible', 'hidden', 'deleted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- One lens per topic per Drashta
  unique(topic_id, author_id)
);

create trigger statements_updated_at
  before update on public.statements
  for each row execute procedure public.update_updated_at();

create index idx_statements_topic on public.statements(topic_id);
create index idx_statements_lens on public.statements(topic_id, lens_type_id);

-- Statement edit history (internal only)
create table public.statement_versions (
  id uuid primary key default gen_random_uuid(),
  statement_id uuid references public.statements(id) on delete cascade not null,
  short_text text not null,
  edited_by uuid references public.profiles(id) not null,
  created_at timestamptz not null default now()
);

create index idx_statement_versions on public.statement_versions(statement_id);
```

- [ ] **Step 5: Drashta writings table**

```sql
-- supabase/migrations/005_create_writings.sql

create table public.drashta_writings (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid references public.topics(id) on delete cascade not null,
  author_id uuid references public.profiles(id) not null,
  title text not null,
  content_format text not null default 'rich_text'
    check (content_format in ('rich_text', 'markdown', 'pdf')),
  body_text text,
  file_url text,
  language text not null default 'en'
    check (language in ('en', 'bn')),
  allow_publish boolean not null default false,
  allow_translate boolean not null default false,
  published_status text default 'none'
    check (published_status in ('none', 'open_to_inquiries', 'published')),
  translated_status text default 'none'
    check (translated_status in ('none', 'open_to_inquiries', 'available')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger writings_updated_at
  before update on public.drashta_writings
  for each row execute procedure public.update_updated_at();

-- Link statements to writings
create table public.statement_writing_links (
  id uuid primary key default gen_random_uuid(),
  statement_id uuid references public.statements(id) on delete cascade not null,
  writing_id uuid references public.drashta_writings(id) on delete cascade not null,
  unique(statement_id, writing_id)
);
```

- [ ] **Step 6: Applications tables**

```sql
-- supabase/migrations/006_create_applications.sql

create table public.sutradhar_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) not null,
  motivation text not null,
  expertise_note text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'revision_requested')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.topic_applications (
  id uuid primary key default gen_random_uuid(),
  proposed_by_user_id uuid references public.profiles(id) not null,
  requested_sutradhar_id uuid references public.profiles(id),
  title text not null,
  central_question text not null,
  rationale text not null,
  category text,
  wants_to_be_sutradhar boolean not null default false,
  sutradhar_motivation text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected', 'revision_requested')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Topic-level roles
create table public.topic_roles (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid references public.topics(id) on delete cascade not null,
  user_id uuid references public.profiles(id) not null,
  role text not null check (role in ('sutradhar', 'drashta')),
  created_at timestamptz not null default now(),
  unique(topic_id, user_id)
);

-- Sutradhar synthesis / topic summaries
create table public.topic_summaries (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid references public.topics(id) on delete cascade not null,
  content jsonb not null default '[]'::jsonb,
  content_format text not null default 'blocknote',
  is_published boolean not null default false,
  published_at timestamptz,
  created_by uuid references public.profiles(id) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger topic_summaries_updated_at
  before update on public.topic_summaries
  for each row execute procedure public.update_updated_at();
```

- [ ] **Step 7: Moderation and system settings**

```sql
-- supabase/migrations/007_create_moderation.sql

create table public.moderation_events (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid references public.topics(id) on delete cascade,
  target_type text not null
    check (target_type in ('statement', 'writing', 'topic', 'user')),
  target_id uuid not null,
  action text not null
    check (action in ('add', 'hide', 'unhide', 'delete', 'move_lens', 'feature', 'unfeature', 'request_revision', 'override')),
  reason text,
  performed_by uuid references public.profiles(id) not null,
  created_at timestamptz not null default now()
);

create index idx_moderation_topic on public.moderation_events(topic_id);
create index idx_moderation_performer on public.moderation_events(performed_by);

create table public.system_settings (
  id uuid primary key default gen_random_uuid(),
  key text unique not null,
  value jsonb not null,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);
```

- [ ] **Step 8: Run migrations**

```bash
npx supabase db push
```

- [ ] **Step 9: Commit**

```bash
git add supabase/
git commit -m "feat: create complete database schema — users, topics, lenses, statements, writings, moderation"
```

---

### Task 5: TypeScript Types

**Files:**
- Create: `src/lib/types/database.ts`
- Create: `src/lib/types/roles.ts`
- Create: `src/lib/types/lenses.ts`

- [ ] **Step 1: Generate Supabase types**

```bash
npx supabase gen types typescript --project-id your-project-id > src/lib/types/database.ts
```

- [ ] **Step 2: Create role definitions**

```typescript
// src/lib/types/roles.ts

export type GlobalRole = "user" | "pending_sutradhar" | "sutradhar" | "admin";
export type TopicRole = "sutradhar" | "drashta";
export type TopicStatus = "proposed" | "approved" | "active" | "mature" | "archived";

export function canContribute(topicStatus: TopicStatus): boolean {
  return topicStatus === "active";
}

export function canEditStatement(topicStatus: TopicStatus): boolean {
  return topicStatus === "active";
}

export function isAdmin(role: GlobalRole): boolean {
  return role === "admin";
}

export function isSutradhar(role: GlobalRole): boolean {
  return role === "sutradhar" || role === "admin";
}

export function canAccessAdminPanel(role: GlobalRole): boolean {
  return role === "admin";
}
```

- [ ] **Step 3: Create lens type definitions**

```typescript
// src/lib/types/lenses.ts

export interface LensType {
  id: number;
  name_en: string;
  name_bn: string;
  prompt_text_en: string;
  prompt_text_bn: string;
  description_en: string;
  description_bn: string;
  display_order: number;
}

export const LENS_COUNT = 7;

export function getLensName(lens: LensType, locale: "en" | "bn"): string {
  return locale === "bn" ? lens.name_bn : lens.name_en;
}

export function getLensPrompt(lens: LensType, locale: "en" | "bn"): string {
  return locale === "bn" ? lens.prompt_text_bn : lens.prompt_text_en;
}

export function getLensDescription(lens: LensType, locale: "en" | "bn"): string {
  return locale === "bn" ? lens.description_bn : lens.description_en;
}
```

- [ ] **Step 4: Commit**

```bash
git add src/lib/types/
git commit -m "feat: add TypeScript types for roles, lenses, and database schema"
```

---

### Task 6: Base UI Components

**Files:**
- Create: `src/components/ui/button.tsx`
- Create: `src/components/ui/input.tsx`
- Create: `src/components/ui/overline.tsx`
- Create: `src/components/ui/skeleton.tsx`

- [ ] **Step 1: Button component**

```tsx
// src/components/ui/button.tsx
import { type ButtonHTMLAttributes, forwardRef } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    "bg-charcoal text-alabaster hover:bg-teal transition-colors duration-500 cursor-pointer",
  secondary:
    "border border-charcoal text-charcoal hover:bg-charcoal hover:text-alabaster transition-colors duration-500 cursor-pointer",
  ghost:
    "text-teal hover:text-charcoal transition-colors duration-300 cursor-pointer",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", className = "", children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={`inline-flex items-center justify-center h-12 px-8 text-xs font-medium uppercase tracking-[0.2em] ${variantStyles[variant]} focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-teal disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
```

- [ ] **Step 2: Input component**

```tsx
// src/components/ui/input.tsx
import { type InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, className = "", id, ...props }, ref) => {
    const inputId = id || label.toLowerCase().replace(/\s+/g, "-");
    return (
      <div className="flex flex-col gap-1">
        <label
          htmlFor={inputId}
          className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey"
        >
          {label}
        </label>
        <input
          ref={ref}
          id={inputId}
          className={`h-12 border-b border-charcoal bg-transparent px-0 py-2 text-sm text-charcoal placeholder:text-warm-grey placeholder:italic focus-visible:border-teal focus-visible:outline-none ${className}`}
          {...props}
        />
      </div>
    );
  }
);

Input.displayName = "Input";
```

- [ ] **Step 3: Overline component (uppercase label)**

```tsx
// src/components/ui/overline.tsx

interface OverlineProps {
  children: React.ReactNode;
  className?: string;
}

export function Overline({ children, className = "" }: OverlineProps) {
  return (
    <span
      className={`text-xs font-medium uppercase tracking-[0.2em] text-warm-grey ${className}`}
    >
      {children}
    </span>
  );
}
```

- [ ] **Step 4: Skeleton component**

```tsx
// src/components/ui/skeleton.tsx

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className = "" }: SkeletonProps) {
  return (
    <div
      className={`animate-pulse bg-taupe ${className}`}
      aria-hidden="true"
    />
  );
}
```

- [ ] **Step 5: Commit**

```bash
git add src/components/ui/
git commit -m "feat: add base UI components — button, input, overline, skeleton"
```

---

### Task 7: Layout Shell (Navbar + Footer)

**Files:**
- Create: `src/components/layout/navbar.tsx`
- Create: `src/components/layout/footer.tsx`
- Modify: `src/app/layout.tsx`
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Navbar component**

```tsx
// src/components/layout/navbar.tsx
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export async function Navbar() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <nav className="border-b border-charcoal/10">
      <div className="mx-auto max-w-content px-6 md:px-8 lg:px-16">
        <div className="flex h-16 items-center justify-between">
          <Link
            href="/"
            className="font-serif text-xl font-semibold tracking-tight text-charcoal"
          >
            Anekanta
          </Link>

          <div className="hidden md:flex items-center gap-8">
            <Link
              href="/topics"
              className="text-sm text-warm-grey hover:text-charcoal transition-colors duration-300"
            >
              Topics
            </Link>
            <Link
              href="/topics/propose"
              className="text-sm text-warm-grey hover:text-charcoal transition-colors duration-300"
            >
              Propose a Topic
            </Link>
            {user ? (
              <Link
                href="/profile"
                className="text-sm text-teal hover:text-charcoal transition-colors duration-300"
              >
                Profile
              </Link>
            ) : (
              <Link
                href="/login"
                className="text-sm text-teal hover:text-charcoal transition-colors duration-300"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
```

- [ ] **Step 2: Footer component**

```tsx
// src/components/layout/footer.tsx
import Link from "next/link";

export function Footer() {
  return (
    <footer className="border-t border-charcoal/10 bg-charcoal text-alabaster">
      <div className="mx-auto max-w-content px-6 md:px-8 lg:px-16 py-16">
        <div className="flex flex-col md:flex-row justify-between gap-8">
          <div>
            <p className="font-serif text-lg">Anekanta</p>
            <p className="mt-2 text-sm text-alabaster/60 max-w-prose">
              A structured dialogue platform where questions are not flattened
              into two sides, but unfolded into seven conditions of thought.
            </p>
          </div>
          <div className="flex flex-col gap-2">
            <Link
              href="/topics"
              className="text-sm text-alabaster/60 hover:text-alabaster transition-colors duration-300"
            >
              Explore Topics
            </Link>
            <Link
              href="/topics/propose"
              className="text-sm text-alabaster/60 hover:text-alabaster transition-colors duration-300"
            >
              Propose a Topic
            </Link>
            <Link
              href="/profile/apply-sutradhar"
              className="text-sm text-alabaster/60 hover:text-alabaster transition-colors duration-300"
            >
              Become a Sutradhar
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
```

- [ ] **Step 3: Root layout**

```tsx
// src/app/layout.tsx
import type { Metadata } from "next";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Anekanta — Structured Dialogue Platform",
  description:
    "Explore topics through seven viewpoints. A bilingual platform for structured, multi-perspective inquiry.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-alabaster text-charcoal">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
```

- [ ] **Step 4: Placeholder homepage**

```tsx
// src/app/page.tsx

export default function HomePage() {
  return (
    <div className="mx-auto max-w-content px-6 md:px-8 lg:px-16">
      {/* Hero */}
      <section className="py-24 lg:py-32">
        <h1 className="font-serif text-4xl md:text-6xl font-bold tracking-tight leading-tight max-w-4xl">
          Every meaningful issue has multiple valid perspectives
        </h1>
        <p className="mt-6 text-lg text-warm-grey max-w-prose">
          Anekanta is a structured dialogue platform where topics are explored
          through seven lenses — not flattened into two sides.
        </p>
      </section>
    </div>
  );
}
```

- [ ] **Step 5: Verify layout renders**

```bash
npm run dev
```

Expected: Homepage with navbar (Anekanta logo, Topics, Propose, Sign In links), hero section, and dark footer.

- [ ] **Step 6: Commit**

```bash
git add src/components/layout/ src/app/layout.tsx src/app/page.tsx
git commit -m "feat: add layout shell — navbar, footer, homepage placeholder with editorial design"
```

---

### Task 8: Auth Pages (Login + Signup)

**Files:**
- Create: `src/app/(auth)/login/page.tsx`
- Create: `src/app/(auth)/signup/page.tsx`
- Create: `src/app/(auth)/callback/route.ts`
- Create: `src/lib/actions/auth.ts`

- [ ] **Step 1: Auth server actions**

```typescript
// src/lib/actions/auth.ts
"use server";

import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export async function signInWithEmail(formData: FormData) {
  const supabase = await createClient();
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    return { error: error.message };
  }

  redirect("/");
}

export async function signUpWithEmail(formData: FormData) {
  const supabase = await createClient();
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;
  const name = formData.get("name") as string;

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { name },
    },
  });

  if (error) {
    return { error: error.message };
  }

  redirect("/profile");
}

export async function signInWithGoogle() {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL}/callback`,
    },
  });

  if (error) {
    return { error: error.message };
  }

  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
```

- [ ] **Step 2: OAuth callback route**

```typescript
// src/app/(auth)/callback/route.ts
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    await supabase.auth.exchangeCodeForSession(code);
  }

  return NextResponse.redirect(`${origin}/profile`);
}
```

- [ ] **Step 3: Login page**

```tsx
// src/app/(auth)/login/page.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signInWithEmail, signInWithGoogle } from "@/lib/actions/auth";

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    const result = await signInWithEmail(formData);
    if (result?.error) {
      setError(result.error);
    }
  }

  return (
    <div className="mx-auto max-w-md px-6 py-24">
      <h1 className="font-serif text-3xl font-semibold">Sign in</h1>
      <p className="mt-2 text-sm text-warm-grey">
        Welcome back to Anekanta.
      </p>

      {error && (
        <p className="mt-4 text-sm text-red-600">{error}</p>
      )}

      <form action={handleSubmit} className="mt-8 flex flex-col gap-6">
        <Input label="Email" name="email" type="email" required />
        <Input label="Password" name="password" type="password" required />
        <Button type="submit">Sign In</Button>
      </form>

      <div className="mt-6 border-t border-charcoal/10 pt-6">
        <form action={signInWithGoogle}>
          <Button type="submit" variant="secondary" className="w-full">
            Continue with Google
          </Button>
        </form>
      </div>

      <p className="mt-8 text-sm text-warm-grey">
        No account?{" "}
        <Link href="/signup" className="text-teal hover:text-charcoal transition-colors duration-300">
          Sign up
        </Link>
      </p>
    </div>
  );
}
```

- [ ] **Step 4: Signup page**

```tsx
// src/app/(auth)/signup/page.tsx
"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signUpWithEmail, signInWithGoogle } from "@/lib/actions/auth";

export default function SignupPage() {
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    const result = await signUpWithEmail(formData);
    if (result?.error) {
      setError(result.error);
    }
  }

  return (
    <div className="mx-auto max-w-md px-6 py-24">
      <h1 className="font-serif text-3xl font-semibold">Create your account</h1>
      <p className="mt-2 text-sm text-warm-grey">
        Join the structured dialogue.
      </p>

      {error && (
        <p className="mt-4 text-sm text-red-600">{error}</p>
      )}

      <form action={handleSubmit} className="mt-8 flex flex-col gap-6">
        <Input label="Full Name" name="name" type="text" required />
        <Input label="Email" name="email" type="email" required />
        <Input label="Password" name="password" type="password" required minLength={8} />
        <Button type="submit">Create Account</Button>
      </form>

      <div className="mt-6 border-t border-charcoal/10 pt-6">
        <form action={signInWithGoogle}>
          <Button type="submit" variant="secondary" className="w-full">
            Continue with Google
          </Button>
        </form>
      </div>

      <p className="mt-8 text-sm text-warm-grey">
        Already have an account?{" "}
        <Link href="/login" className="text-teal hover:text-charcoal transition-colors duration-300">
          Sign in
        </Link>
      </p>
    </div>
  );
}
```

- [ ] **Step 5: Verify auth flow works**

```bash
npm run dev
```

Navigate to `/login` and `/signup`. Verify forms render with editorial design. Test email signup if Supabase project is configured.

- [ ] **Step 6: Commit**

```bash
git add src/app/\(auth\)/ src/lib/actions/auth.ts
git commit -m "feat: add auth pages — login, signup, Google OAuth callback"
```

---

### Task 9: i18n Setup (Bilingual Foundation)

**Files:**
- Create: `src/lib/i18n/en.json`
- Create: `src/lib/i18n/bn.json`
- Create: `src/lib/i18n/index.ts`

- [ ] **Step 1: English strings**

```json
{
  "nav": {
    "topics": "Topics",
    "propose": "Propose a Topic",
    "profile": "Profile",
    "signIn": "Sign In",
    "becomeSutradhar": "Become a Sutradhar"
  },
  "home": {
    "heroTitle": "Every meaningful issue has multiple valid perspectives",
    "heroSubtitle": "Anekanta is a structured dialogue platform where topics are explored through seven lenses — not flattened into two sides.",
    "exploreTopics": "Explore Topics",
    "proposeATopic": "Propose a Topic",
    "applyAsSutradhar": "Apply as Sutradhar",
    "howItWorks": "How It Works",
    "activeTopics": "Active Topics",
    "archive": "Archive"
  },
  "topic": {
    "active": "Active",
    "archived": "Archived",
    "timeRemaining": "Time remaining",
    "contributors": "Contributors",
    "comprehensiveDocument": "Comprehensive document available",
    "sutradharNote": "Sutradhar's Note",
    "synthesis": "Synthesis"
  },
  "auth": {
    "signIn": "Sign In",
    "signUp": "Create Account",
    "googleSignIn": "Continue with Google",
    "noAccount": "No account?",
    "hasAccount": "Already have an account?"
  }
}
```

- [ ] **Step 2: Bengali strings**

```json
{
  "nav": {
    "topics": "বিষয়সমূহ",
    "propose": "একটি বিষয় প্রস্তাব করুন",
    "profile": "প্রোফাইল",
    "signIn": "সাইন ইন",
    "becomeSutradhar": "সূত্রধর হন"
  },
  "home": {
    "heroTitle": "প্রতিটি অর্থবহ বিষয়ের একাধিক বৈধ দৃষ্টিভঙ্গি আছে",
    "heroSubtitle": "অনেকান্ত একটি কাঠামোবদ্ধ সংলাপ মঞ্চ যেখানে বিষয়গুলো সাতটি দৃষ্টিকোণ থেকে অন্বেষণ করা হয় — দুই পক্ষে চ্যাপ্টা করা হয় না।",
    "exploreTopics": "বিষয় অন্বেষণ করুন",
    "proposeATopic": "একটি বিষয় প্রস্তাব করুন",
    "applyAsSutradhar": "সূত্রধর হিসেবে আবেদন করুন",
    "howItWorks": "কীভাবে কাজ করে",
    "activeTopics": "সক্রিয় বিষয়",
    "archive": "আর্কাইভ"
  },
  "topic": {
    "active": "সক্রিয়",
    "archived": "সংরক্ষিত",
    "timeRemaining": "অবশিষ্ট সময়",
    "contributors": "অবদানকারী",
    "comprehensiveDocument": "বিস্তৃত দলিল উপলব্ধ",
    "sutradharNote": "সূত্রধরের নোট",
    "synthesis": "সংশ্লেষণ"
  },
  "auth": {
    "signIn": "সাইন ইন",
    "signUp": "অ্যাকাউন্ট তৈরি করুন",
    "googleSignIn": "গুগল দিয়ে চালিয়ে যান",
    "noAccount": "অ্যাকাউন্ট নেই?",
    "hasAccount": "ইতিমধ্যে অ্যাকাউন্ট আছে?"
  }
}
```

- [ ] **Step 3: Locale provider**

```typescript
// src/lib/i18n/index.ts
import en from "./en.json";
import bn from "./bn.json";

export type Locale = "en" | "bn";

const messages: Record<Locale, typeof en> = { en, bn };

export function t(locale: Locale, key: string): string {
  const keys = key.split(".");
  let result: unknown = messages[locale];

  for (const k of keys) {
    if (result && typeof result === "object" && k in result) {
      result = (result as Record<string, unknown>)[k];
    } else {
      return key; // Fallback to key if not found
    }
  }

  return typeof result === "string" ? result : key;
}

export function getLocale(preference?: string): Locale {
  return preference === "bn" ? "bn" : "en";
}
```

- [ ] **Step 4: Commit**

```bash
git add src/lib/i18n/
git commit -m "feat: add bilingual i18n system — English and Bengali UI strings"
```

---

### Task 10: Verify Phase 1 End-to-End

- [ ] **Step 1: Build check**

```bash
npm run build
```

Expected: Successful build with no errors.

- [ ] **Step 2: Lint check**

```bash
npm run lint
```

Expected: No lint errors.

- [ ] **Step 3: Manual verification**

Start dev server and verify:
- Homepage renders with editorial design (alabaster background, Playfair headlines, Inter body)
- Navbar shows Anekanta logo, Topics, Propose, Sign In
- Footer renders with dark background
- Login page renders with form
- Signup page renders with form
- All typography matches design system (no rounded corners, correct colors)

- [ ] **Step 4: Final commit**

```bash
git add -A
git commit -m "feat: complete Phase 1 — foundation scaffold with auth, schema, design tokens, layout"
```

---

# PHASE 2: Topic System (Summary)

**Goal:** Topic CRUD, lifecycle state machine, heptagon SVG component, topic page layout.

**Key tasks:**
1. Topic proposal form + server action
2. Topic listing page (active/archive split)
3. Heptagon SVG component (geometry, animation, interactivity)
4. Mini-heptagon for topic cards
5. Topic page layout (header, heptagon, lens sections, Sutradhar block, contributors)
6. Topic lifecycle state transitions (proposed → approved → active → mature → archived)
7. Status badge component
8. Topic slug generation

**Detailed plan:** To be written when Phase 1 is complete and reviewed.

---

# PHASE 3: Contributions (Summary)

**Goal:** Drashta statement submission, lens selection, long writing upload, auto-translation.

**Key tasks:**
1. Statement submission form (lens picker + text input)
2. Statement CRUD server actions with one-lens-per-topic enforcement
3. Statement card component
4. Statement version history (internal)
5. Google Translate API integration for short statements
6. Translation side panel component
7. Translation editing by author
8. Long writing upload (Supabase Storage)
9. Drashta repository page
10. Statement-writing link management

**Detailed plan:** To be written when Phase 2 is complete.

---

# PHASE 4: Sutradhar Tools (Summary)

**Goal:** Dashboard, curation actions, BlockNote synthesis editor, moderation audit trail.

**Key tasks:**
1. Sutradhar dashboard page (topics they manage)
2. Curation toolbar (feature, hide, delete, move lens)
3. BlockNote editor integration for synthesis
4. BlockNote read-only renderer for public view
5. Synthesis template scaffold
6. Moderation action server actions + audit logging
7. Framing note editor (topic setup)
8. Sutradhar block component (editorial display)

**Detailed plan:** To be written when Phase 3 is complete.

---

# PHASE 5: Admin Panel (Summary)

**Goal:** User/topic approvals, role management, moderation logs, system settings.

**Key tasks:**
1. Admin layout with sidebar navigation
2. User approvals queue (Sutradhar applications)
3. Topic approvals queue (topic proposals)
4. Sutradhar invitation flow
5. Role management (promote/demote users)
6. Moderation log viewer with filters
7. System settings page
8. RLS policies for admin-only access

**Detailed plan:** To be written when Phase 4 is complete.

---

# PHASE 6: Polish & Launch (Summary)

**Goal:** Archive experience, full bilingual chrome, mobile optimization, homepage completion, SEO.

**Key tasks:**
1. Archive page design (dark header, static heptagon, synthesis-first)
2. Complete homepage (hero, how it works, active topics grid, archive grid)
3. Full bilingual toggle in navbar
4. Bengali typography testing and spacing adjustments
5. Mobile hamburger menu
6. Mobile-optimized heptagon
7. SEO metadata for all pages
8. OpenGraph images
9. Performance audit (Core Web Vitals)
10. Accessibility audit (WCAG AA)

**Detailed plan:** To be written when Phase 5 is complete.

---

## Verification

After each phase, verify:
1. `npm run build` passes
2. `npm run lint` passes
3. All new pages render correctly
4. Auth works end-to-end
5. Database operations succeed
6. Design matches the design system spec
7. Mobile layout is functional
