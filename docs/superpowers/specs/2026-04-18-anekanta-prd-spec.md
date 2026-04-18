# Anekanta — Product Requirements Specification

**Date:** 2026-04-18
**Status:** Brainstorming complete, ready for PRD drafting
**Author:** Sourabh Bhaumik (CEO) + Claude Code

---

## 1. Problem Statement

Public discourse is broken. Every issue gets flattened into two sides — for or against. Social media, debate platforms, and comment threads reward polarization, speed, and outrage. There is no structured space where a question can be explored from multiple valid angles simultaneously, curated by a thoughtful guide, and preserved as lasting knowledge.

**Perspective blindness** — the inability or unwillingness to see beyond one's own point of view — is the core problem Anekanta addresses.

---

## 2. Product Vision

Anekanta is a bilingual (English + Bengali) structured dialogue platform where any topic is explored through seven distinct viewpoints, visualized as a heptagon. Contributors don't argue — they place their thinking within a chosen lens so readers can perceive the full terrain of an issue.

The experience should make visitors feel: *"I am seeing how multiple intelligent people think about the same reality from different angles."*

**Core thesis:** Every meaningful issue has multiple valid conditional perspectives.

**What Anekanta is NOT:**
- Not a debate site
- Not a social media comment thread
- Not a pro/con forum
- Not a voting/scoring platform

---

## 3. The Seven Lenses

The platform uses seven viewpoint lenses, visualized as a heptagon. No Sanskrit labels in the UI — plain English only.

| # | Lens Name | Meaning |
|---|-----------|---------|
| 1 | Agree | Supports the proposition from at least one valid angle |
| 2 | Disagree | Opposes the proposition from at least one valid angle |
| 3 | Agree and disagree both | Sees simultaneous benefit and harm depending on conditions |
| 4 | Complex | Believes the topic exceeds simple yes/no treatment |
| 5 | Agree and complex | Leans toward support but requires nuance |
| 6 | Disagree and complex | Leans toward disagreement but requires nuance |
| 7 | Agree, disagree and complex | Sees support, opposition, and irreducible complexity together |

**Writing prompts shown in UI:**
- "In some respects, I agree because..."
- "In some respects, I disagree because..."
- "In some respects, this is complex because..."

---

## 4. User Roles and Permissions

### 4.1 Anonymous Visitor
**Can:** Browse, read all topics (active + archived), read statements, read Sutradhar writing, open Drashta repositories
**Cannot:** Contribute, propose topics, apply

### 4.2 Registered User (Drashta)
**Can:** All visitor actions + create profile, propose a topic, apply to be Sutradhar, contribute as Drashta (choose 1 lens, submit 1 statement per topic, upload long writing)
**Cannot:** Curate topics, access admin panel

### 4.3 Approved Sutradhar
**Can:** All registered actions + lead assigned topics, curate (add/hide/delete/move/feature statements), write framing/reflections/synthesis. Can be Drashta on OTHER topics but NOT on own topic.
**Cannot:** Override other Sutradhars, access admin panel

### 4.4 Admin Sutradhar
**Can:** All Sutradhar actions + override any Sutradhar, approve/reject users and topics, reassign topics, access admin panel, system settings, moderation logs, analytics
**Cannot:** Nothing restricted

### 4.5 Sutradhar Onboarding Paths
- **Application path:** User signs up → completes profile → applies → admin reviews → approved/rejected
- **Invitation path:** Admin sends invite → invitee signs up → completes profile + brief acceptance note → auto-approved

### 4.6 Drashta Access
Open. Any registered user can contribute to any active topic. Sutradhar moderates post-fact.

---

## 5. Topic Lifecycle

Every topic has a fixed lifecycle of **six months**.

### 5.1 Phases

```
Proposed → Approved/Framing → Open/Active → Mature/Closing → Archived
```

| Phase | Who Acts | What Happens | Duration |
|-------|----------|--------------|----------|
| Proposed | User submits, Admin reviews | Topic awaits approval. User may propose themselves as Sutradhar. | Until admin acts |
| Approved/Framing | Sutradhar | Refines wording, writes framing note, sets opening context. No public contributions yet. | Days to weeks |
| Open/Active | Drashtas + Sutradhar | 6-month clock begins. Drashtas choose a lens, submit statements, upload long writing. Statements editable. Sutradhar curates. | Bulk of 6 months |
| Mature/Closing | Sutradhar | All statements lock (no more edits). Sutradhar organizes, curates, prepares synthesis. | Final weeks |
| Archived | Read-only | Topic closes. Synthesis published. Heptagon becomes final map. Permanent archive. | Forever |

### 5.2 Statement Rules
- One lens per topic per Drashta
- One statement per lens
- Editable during Active phase, locked at Mature/Closing
- Edit history preserved internally for Sutradhar/admin review (not public)

---

## 6. Contribution Model

### 6.1 Drashta Participation (per topic)
- Choose exactly **one lens** from the seven
- Submit exactly **one short statement** under that lens
- Short statement is auto-translated to the other language (EN↔BN)
- Author can edit the auto-translation
- Optionally upload **long-form writing** in their chosen language
- Long writing is NOT auto-translated — human translation at author's cost

### 6.2 Drashta Repository (per topic)
- Topic-specific, author-owned
- Only the author's own writings for that topic
- Contents: long article/essay, extended explanation, published version, translated version
- Not allowed: random third-party links, unrelated resources, generic supporting material

### 6.3 Translation and Publication Preferences
Captured at signup: "Are you willing to bear translation/publication costs?" → Yes / No / Maybe

Per-writing controls:
- Open to publication inquiries
- Open to translation inquiries
- Translation available
- Published externally

### 6.4 Sutradhar Writing (on their own topic)
- Framing note (at start)
- Midway reflections (during Active)
- Final synthesis (at Closing/Archive)
- Written in BlockNote editor

### 6.5 Synthesis Template (suggested, optional)
1. Framing — What was the inquiry and why it mattered
2. The Landscape — Overview of how contributors distributed across lenses
3. Lens-by-Lens Reflections — Key insights from each occupied lens
4. Tensions and Resonances — Where viewpoints clashed or unexpectedly aligned
5. What Emerged — Patterns, surprises, or new questions
6. Closing Reflection — Sutradhar's editorial perspective

---

## 7. The Heptagon

Seven-sided visual map of each topic. The signature visual element of the platform.

- SVG-based polygon, centered on topic page
- Each side represents one lens
- Visual weight reflects **contributor count** (how many Drashtas chose that lens)
- Sutradhar curation markers (featured/anchor) add editorial emphasis as small dots
- Clicking a side scrolls to and filters that lens section
- Empty lenses show as dashed lines
- Populated lenses drawn in accent teal with opacity proportional to density
- On archive: static, no hover interaction — a final map
- Animation: sides fill sequentially on page load (700ms per side, staggered)

---

## 8. Content Moderation

### 8.1 Sutradhar-Level (own topic)
- Add, hide, delete statements
- Move statements between lenses
- Feature/anchor strong contributions
- Request revision from contributor
- Full autonomy — no per-action admin approval

### 8.2 Admin-Level (global)
- Override any Sutradhar action
- Edit or remove content globally
- Review moderation logs periodically

### 8.3 Audit Trail (mandatory)
Every moderation action logged with: who, what, when, why.

---

## 9. Information Architecture

### 9.1 Pages

| Page | Purpose |
|------|---------|
| Homepage | Hero + value prop, How It Works, Active Topics grid, Archive grid, CTAs |
| Topic Page (Active) | Header, Heptagon, Lens sections with Drashta cards, Sutradhar block, Contributors area |
| Topic Page (Archived) | Same layout, read-only. Synthesis at top. Final heptagon. |
| Propose a Topic | Form: title, question, rationale, category, Sutradhar interest |
| Apply as Sutradhar | Profile + motivation + expertise |
| User Profile | Name, bio, profession, website, language pref, translation cost preference |
| Drashta Repository | Per-topic writing space |
| Sutradhar Dashboard | Topic management, curation tools, synthesis editor |
| Admin Panel | User/topic approvals, role management, moderation logs, system settings, analytics |

### 9.2 Homepage Blocks
1. **Hero** — What Anekanta is, value proposition, 3 CTAs (Explore topics, Propose a topic, Apply as Sutradhar)
2. **How It Works** — One topic → Seven lenses → Many contributors → One Sutradhar → Archive after six months
3. **Active Topics** — Cards: title, Sutradhar name, time remaining, mini-heptagon, contributor count
4. **Archive** — Cards: title, Sutradhar name, closed date, "Comprehensive document available" label

### 9.3 Topic Page Layout
- A. **Topic Header** — Title, refined question, Sutradhar, timeline, status badge
- B. **Heptagon View** — Interactive 7-sided map, clickable sides
- C. **Lens Sections** — Lens name, explanatory copy, Drashta cards
- D. **Sutradhar Block** — Editorial writing (framing, reflections, or synthesis)
- E. **Contributors Area** — All Drashtas, clickable to filter

---

## 10. Bilingual System

### 10.1 Languages
English + Bengali from day one.

### 10.2 Translation Model
- **Platform chrome** (UI labels, navigation, lens names, prompts) — pre-translated, stored as JSON locale columns
- **Short statements** — auto-translated via translation API, author-editable
- **Long writings** — author's language only, human translation at author's cost
- **Sutradhar synthesis** — author's language, same auto-translation model as statements

### 10.3 Translation UI
- Side panel: slides from right (desktop), bottom sheet (mobile)
- Shows original + translation
- "Auto-translated" label on machine translations
- "Edit translation" button for author only

### 10.4 Storage
JSON locale columns for platform content. User content stores: original text, source language, translated text, is_auto_translated flag, is_edited flag.

---

## 11. Sutradhar Onboarding and Topic Proposal

### 11.1 Sign-up Flow
1. Visitor lands on website
2. Clicks: Sign up / Become a Sutradhar / Propose a topic
3. Signs up: Email/password or Google sign-in
4. Completes profile: Name, bio, profession, website, language preference, translation cost willingness

### 11.2 Topic Proposal Form
- Working title
- Central question
- Why this topic matters
- Suggested domain/category
- "I want to be the Sutradhar for this topic" checkbox
- Why they feel suited
- Profile information

### 11.3 Admin Queue Actions
- Approve topic + Sutradhar
- Approve topic, assign different Sutradhar
- Reject / request revision

### 11.4 Sutradhar Approval
- Start with profile-based curatorial judgment
- Formalize criteria as community grows
- Invitation flow for admin-recruited Sutradhars (lighter form, auto-approved)

---

## 12. Admin Panel

### 12.1 Areas
- User approvals
- Topic approvals
- System settings
- Moderation logs
- Role management
- Analytics
- Technical controls

### 12.2 RBAC
Formal role-based access control — not informal permissions.

---

## 13. Data Model Direction

### Core Entities

**users:** id, name, email, auth_provider, google_id, bio, profession, website, global_role (pending_sutradhar / sutradhar / admin), language_preference, willing_to_pay_publication_or_translation_costs, created_at, updated_at

**topics:** id, title, slug, central_question, framing_note, status (proposed / approved / active / mature / archived), sutradhar_id, proposed_by_user_id, start_date, end_date, created_at, updated_at

**lens_types:** id (1-7), name, prompt_text, display_order

**topic_lenses:** id, topic_id, lens_type_id, custom_name, custom_description, is_active

**statements:** id, topic_id, lens_type_id, author_id, short_text, short_text_translation (JSON: {original, translated, source_lang, is_auto, is_edited}), is_featured, status, created_at, updated_at

**drashta_writings:** id, topic_id, author_id, title, content_format, body_text, file_url, language, allow_publish, allow_translate, published_status, translated_status, created_at, updated_at

**statement_writing_links:** id, statement_id, writing_id

**topic_applications:** id, proposed_by_user_id, requested_sutradhar_id, title, central_question, rationale, status, admin_note, created_at, updated_at

**sutradhar_applications:** id, user_id, motivation, expertise_note, status, admin_note, created_at, updated_at

**topic_roles:** id, topic_id, user_id, role (sutradhar / drashta)

**topic_summaries:** id, topic_id, content, content_format, is_published, published_at, created_by

**moderation_events:** id, topic_id, target_type, target_id, action, reason, performed_by, created_at

**statement_versions:** id, statement_id, short_text, edited_by, created_at

**system_settings:** id, key, value, updated_by, updated_at

---

## 14. Technical Decisions

| Decision | Choice |
|----------|--------|
| Rich text editor | BlockNote (block-based, Notion-like) |
| Platform | Web-first, mobile-responsive as equal priority |
| Bilingual storage | JSON locale columns |
| Auto-translation | Translation API for short statements only |
| Revenue model | Free at launch |
| PDF export | Deferred to later phase |
| Voice input | Not planned |
| Third language | Deferred |

---

## 15. Deferred to Later Phases

- PDF export of archived topics
- Voice input for statements
- Third language support
- Formal Sutradhar approval criteria/rubric
- Revenue model / institutional tier
- Publication/translation as a formal marketplace service

---

## 16. Success Criteria

The platform is working if:
- Topics attract contributors across multiple lenses (not just Agree/Disagree)
- Archive becomes a destination — people return to read closed topics
- Sutradhars produce high-quality synthesis documents
- The heptagon becomes recognizable as Anekanta's identity
- Bengali and English contributors participate equally
- The tone stays calm, reflective, and intellectually serious

---

## 17. Final Framing

Anekanta should become a place where a question is not flattened into two sides, but unfolded into seven meaningful conditions of thought. Its power will not come from speed, virality, or outrage. It will come from structure, curation, authorship, and synthesis.

If executed well, the platform will not just host discussions. It will create a new kind of public intellectual archive.
