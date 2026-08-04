# Anekanta

A bilingual (English + Bengali) structured dialogue platform where any topic is explored through seven distinct viewpoints instead of being flattened into "for vs. against."

![Anekanta homepage](docs/screenshots/homepage.png)

## Overview

Public discourse tends to collapse every issue into two sides. Anekanta's premise is the opposite: **every meaningful issue has multiple valid, conditional perspectives**. The name comes from the Jain philosophical principle of *anekantavada* ("many-sidedness"), and the product visualizes that idea as a seven-sided **heptagon** — one side per viewpoint (lens) on a topic.

Instead of upvotes or debate scores, contributors ("Drashtas," meaning "seers/observers") pick exactly one of seven lenses — Agree, Disagree, Agree-and-disagree, Complex, and three blended variants — and write a short statement within it. A topic lead ("Sutradhar," meaning "thread-holder/narrator") curates the contributions and, after a fixed six-month lifecycle (Proposed → Approved/Framing → Active → Mature/Closing → Archived), writes a closing synthesis. The archived topic then stands as a permanent, structured record of how a question was actually thought about — not who "won."

This repository (`Anekanta_7`) is the current working implementation of that concept, built with Claude Code and tracked via planning docs under `docs/superpowers/`. It shares its product spec with the owner's other repo, `Anekanta` — this `_7` variant is the active iteration of the same idea.

## Key features

- **Seven-lens heptagon** — an interactive, animated SVG heptagon on every topic page; each side's visual weight reflects how many contributors chose that lens, and clicking a side scrolls to that lens's statements
- **Topic lifecycle** — topics move through Proposed, Approved/Framing, Active, Mature/Closing, and Archived phases, each with different permissions (e.g. statements lock once a topic reaches Mature/Closing)
- **Role-based access** — Anonymous Visitor, registered user (Drashta), Sutradhar, and Admin, each with a distinct permission set enforced in the app and via Supabase Row Level Security
- **Sutradhar curation tools** — dashboard to feature/hide/move/delete statements, write framing notes, midway reflections, and a final synthesis
- **Drashta contributions** — one lens, one short statement, and an optional long-form writing per topic, stored in a personal per-topic "repository"
- **Bilingual by design** — every piece of platform UI, and every user statement, exists in English and Bengali; short statements are auto-translated (author-editable), with a visible "auto-translated" indicator
- **Admin panel** — topic/user approvals, role management, moderation logs, and system settings
- **Light/dark theme, adjustable text size, and language toggle**, all persisted via a preferences provider
- **Google + email/password authentication** via Supabase Auth

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, Server Components/Actions) |
| Language | TypeScript |
| UI | React 19, Tailwind CSS v4, `lucide-react` icons |
| Generative visuals | p5.js (hero sketch), hand-built SVG (heptagon) |
| Backend / DB / Auth | Supabase (Postgres + Auth + `@supabase/ssr`) |
| Testing | Vitest, React Testing Library |
| Linting | ESLint (`eslint-config-next`) |
| Deployment | Vercel |

## Architecture

```mermaid
flowchart TD
    subgraph Client["Browser"]
        UI["Next.js App Router pages\n(src/app/**)"]
        Prefs["Preferences provider\n(language / theme / font size)"]
        Hept["Heptagon SVG component\n(7 lenses, animated)"]
    end

    subgraph Server["Next.js Server (Vercel)"]
        RSC["Server Components"]
        Actions["Server Actions\n(src/lib/actions/*.ts)\ntopics · statements · synthesis\nadmin · moderation · translation · auth"]
        Middleware["Supabase session middleware"]
    end

    subgraph Supabase["Supabase"]
        Auth["Auth\n(email/password + Google OAuth)"]
        DB[("Postgres\nprofiles, topics, lens_types,\nstatements, drashta_writings,\ntopic_applications, moderation_events, ...")]
        RLS["Row Level Security\n(role-based access)"]
    end

    Visitor(["Anonymous Visitor"]) -->|browse & read| UI
    Drashta(["Drashta (registered user)"]) -->|choose lens, submit statement,\nupload writing| UI
    Sutradhar(["Sutradhar (topic lead)"]) -->|curate, frame, synthesize| UI
    Admin(["Admin"]) -->|approve topics/users, moderate| UI

    UI --> Prefs
    UI --> Hept
    UI --> RSC
    RSC --> Actions
    UI --> Middleware
    Middleware --> Auth
    Actions --> Auth
    Actions --> DB
    DB --> RLS

    Actions -->|topic lifecycle| Lifecycle["Proposed → Approved/Framing →\nActive → Mature/Closing → Archived"]
```

## Setup & installation

**Prerequisites:** Node.js and npm, and a [Supabase](https://supabase.com) project (free tier is enough).

1. Clone and install dependencies:
   ```bash
   git clone https://github.com/srksourabh/Anekanta_7.git
   cd Anekanta_7
   npm install
   ```

2. Create a `.env.local` file in the project root with your Supabase project's values:
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=your-supabase-project-url
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   BREVO_SMTP_USER=your-brevo-smtp-login
   BREVO_SMTP_PASS=your-brevo-smtp-key
   EMAIL_FROM=Anekanta <noreply@anekanta.org>
   ```
   Transactional email uses Brevo SMTP (`smtp-relay.brevo.com:587`). Optional: `SMTP_HOST`, `SMTP_PORT`, or `SMTP_USER`/`SMTP_PASS` aliases. `EMAIL_FROM` falls back to `RESEND_FROM_EMAIL` if set.

3. Apply the database schema. The full schema (tables, roles, lifecycle statuses, RLS) lives in `supabase/migrations/20260418_initial_schema.sql`. Using the Supabase CLI (already a dev dependency):
   ```bash
   npx supabase link --project-ref your-project-ref
   npx supabase db push
   ```
   (Or paste the migration file's SQL directly into the Supabase SQL editor.)

4. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000). The homepage renders even without Supabase configured (it fails gracefully to an empty topic list), but sign-in, contributing, and the admin panel require it.

Other scripts: `npm run build` (production build), `npm start` (serve the production build), `npm run lint` (ESLint).

## Usage

- **Browse:** anyone can view active and archived topics, their heptagons, and all statements without an account.
- **Contribute:** sign up, open a topic, pick one of the seven lenses, and submit a short statement (optionally with a longer writing). Statements are auto-translated to the other language and can be edited while the topic is Active.
- **Propose a topic:** any signed-in user can submit a working title, central question, and rationale via `/topics/propose`, optionally nominating themselves as Sutradhar.
- **Become a Sutradhar:** apply via `/profile/apply-sutradhar`; an Admin reviews and approves.
- **Lead a topic (Sutradhar):** from the Sutradhar dashboard, write the framing note, curate incoming statements (feature/hide/move/delete), and write the closing synthesis when the topic reaches Mature/Closing.
- **Administer:** Admins use `/admin` to approve topics and Sutradhar applications, manage roles, review moderation logs, and adjust system settings.

A live deployment used for the screenshot above is running at `anekanta-7.vercel.app`.

## Project structure

```
src/app/            Next.js App Router pages (home, topics, admin, profile, sutradhar dashboard, auth)
src/components/      UI building blocks — heptagon, topic cards, layout, translation panel, home page sections
src/lib/actions/     Server Actions — topics, statements, synthesis, moderation, admin, translation, auth
src/lib/supabase/    Supabase client/server/middleware setup
src/lib/i18n/        English (en.json) and Bengali (bn.json) UI strings + translation helper
src/lib/types/       Shared TypeScript types — roles, lenses, lifecycle statuses
supabase/migrations/  Database schema (tables, RLS policies)
docs/superpowers/    Product spec, design system notes, and master implementation plan
```
