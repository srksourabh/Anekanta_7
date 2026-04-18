# Anekanta — UI/UX Design System

**Date:** 2026-04-18
**Status:** Approved during brainstorming
**Style:** Editorial Knowledge (adapted from Luxury/Editorial)

---

## 1. Design Philosophy

**Core approach:** Typography and whitespace do the work. Color is secondary and sparing. The heptagon is the only visual flourish. Everything else serves readability and structured perception.

**The platform should feel:** Thoughtful, Serious, Calm, Trustworthy, Reflective. Like a curated knowledge library — not a website.

**Inspiration:** Kinfolk magazine meets a university press archive. Not pure luxury/fashion. Restrained editorial.

---

## 2. Anti-Patterns — What Anekanta Must Never Do

1. No gradient blobs or neon accents — flat or subtle texture only
2. No "3 equal cards with icons in circles" on homepage — the story is enough
3. No classic forum patterns (thread lists, avatar + timestamp + reply chains)
4. No rounded corners — everything rectangular, 0px border radius
5. No pure black (#000000) or pure white (#FFFFFF) — use charcoal and alabaster
6. No fast/bouncy animations — slow and deliberate only
7. No decorative emojis — use Lucide SVG icons sparingly if needed
8. No prominent social signals (like counts, share buttons, engagement metrics)
9. No generic stock photo backgrounds
10. No crowded layouts — when in doubt, add more whitespace

---

## 3. Color Palette

Restrained, editorial. Color is sparing — accent teal used only for interactive elements and the heptagon.

| Token | Hex | Usage |
|-------|-----|-------|
| Background | `#F9F8F6` (Warm Alabaster) | Page background — not pure white, feels like quality paper |
| Foreground | `#1A1A1A` (Rich Charcoal) | Primary text — not pure black, softer and warmer |
| Muted Background | `#EBE5DE` (Pale Taupe) | Alternate sections, card backgrounds, hover states |
| Muted Foreground | `#6C6863` (Warm Grey) | Secondary text, metadata, captions |
| Accent | `#2B6B5E` (Deep Teal) | Sparingly — active states, heptagon lens, featured markers, links |
| Accent Light | `#E8F0EE` (Teal Tint) | Subtle highlights, selected lens background |
| Border | `#1A1A1A` at 10-20% opacity | Dividers, card borders (single-line, not boxes) |
| Dark Section | `#1A1A1A` bg | Inverted sections (archive header, footer) with `#F9F8F6` text |

**Rules:**
- Never use pure black or pure white
- Accent teal only for interactive elements and heptagon — never decorative
- Dark sections used sparingly (1-2 per page max) for rhythm

---

## 4. Typography

### 4.1 Font Pairing (Bilingual)

| Role | English | Bengali | Fallback |
|------|---------|---------|----------|
| Headlines | Playfair Display (serif) | Noto Serif Bengali | Georgia, serif |
| Body / UI | Inter (sans-serif) | Noto Sans Bengali | system-ui, sans-serif |

**Why:** Playfair + Noto Serif Bengali are both high-contrast serifs with editorial weight. Inter + Noto Sans Bengali are both clean, legible sans-serifs. Noto family has the best Bengali coverage on Google Fonts.

### 4.2 Type Scale

| Element | Desktop | Mobile | Weight | Tracking |
|---------|---------|--------|--------|----------|
| Hero headline | text-6xl (3.75rem) | text-4xl (2.25rem) | 700 | -0.02em |
| Section headline | text-4xl (2.25rem) | text-2xl (1.5rem) | 600 | -0.01em |
| Topic title | text-3xl (1.875rem) | text-xl (1.25rem) | 600 | default |
| Lens name | text-lg (1.125rem) | text-base (1rem) | 500 | 0.05em uppercase |
| Body text | text-base (1rem) | text-base (1rem) | 400 | default |
| Statement text | text-base (1rem) | text-base (1rem) | 400 | default |
| Overline/label | text-xs (0.75rem) | text-xs (0.75rem) | 500 | 0.2em uppercase |
| Metadata | text-sm (0.875rem) | text-sm (0.875rem) | 400 | default |

### 4.3 Bengali-Specific Adjustments
- Bengali text gets ~10% more line-height than English (leading-relaxed → leading-loose)
- Bengali body text minimum 1rem (16px) — never smaller
- Side-by-side translation panel: Bengali gets slightly more vertical space
- Line length: max 65ch for body text (both languages)

### 4.4 Line Height
- Headlines: leading-tight (1.25)
- Body text: leading-relaxed (1.625)
- Bengali body: leading-loose (2.0)

---

## 5. Spacing and Layout

### 5.1 Grid
- 12-column on desktop, single-column on mobile
- Max content width: 1280px
- Centered with mx-auto

### 5.2 Vertical Spacing

| Element | Desktop | Mobile |
|---------|---------|--------|
| Section gap | py-24 (6rem) | py-16 (4rem) |
| Component gap | gap-12 (3rem) | gap-8 (2rem) |
| Card internal padding | p-8 (2rem) | p-6 (1.5rem) |
| Between statements | gap-6 (1.5rem) | gap-4 (1rem) |

### 5.3 Horizontal Padding
- Mobile: px-6
- Tablet: px-8
- Desktop: px-16

### 5.4 Section Rhythm
- Alternate between alabaster and taupe backgrounds
- Use single border-t lines for separation — never full boxes
- 0px border radius everywhere — architectural precision

---

## 6. Component Patterns

### 6.1 The Heptagon
- SVG-based seven-sided polygon, centered on topic page
- Subtle border in charcoal at low opacity for all sides
- Populated lenses: accent teal with opacity proportional to contributor count
- Featured/anchor: small dot markers on the lens side
- Click: scrolls to and filters that lens section
- Empty lenses: dashed lines
- Mobile: scales down, remains interactive
- Load animation: sides fill sequentially, 700ms per side, staggered
- Archive state: static, no hover — a final map

### 6.2 Topic Cards (Homepage)
- No box borders — defined by border-t (top line only)
- Content: Topic title (Playfair, large), Sutradhar name (Inter, muted), time remaining
- Mini heptagon inline (~48px)
- Contributor count as quiet number
- Hover: subtle background to taupe, title to teal, duration-500
- No icons, no avatars in circles, no badges

### 6.3 Lens Sections (Topic Page)
- Horizontal block separated by border-t
- Lens name as uppercase overline with wide tracking
- One-line explanatory copy in muted foreground
- Drashta statement cards stacked below

### 6.4 Drashta Statement Cards
- Minimal: name (Inter, medium) + statement text (Inter, regular) + language indicator
- No avatar photo, no prominent timestamps
- "Read long writing" / "Open repository" as quiet teal text links
- Featured by Sutradhar: left border accent in teal (border-l-2)
- Hover: very subtle background shift

### 6.5 Sutradhar Editorial Block
- Full-width reading area with generous padding
- Playfair Display for headings, Inter for body
- BlockNote editor for writing, clean rendered content for readers
- Background: taupe (#EBE5DE) at 30% opacity
- Label: "Sutradhar's Note" or "Synthesis" as uppercase overline

### 6.6 Translation Side Panel
- Desktop: slides in from right
- Mobile: bottom sheet
- Original language on left, translation on right (stacked on mobile)
- "Auto-translated" label in muted text
- "Edit translation" for author only
- Clean divider between languages

### 6.7 Archive Identity
- Dark header band (#1A1A1A bg, #F9F8F6 text)
- "ARCHIVED" label: uppercase, wide tracking, muted
- Synthesis floats to top as primary content
- Heptagon: final state, static, no hover
- Feel: a completed book, not a dead thread

---

## 7. Mobile-Responsive Approach

Equal priority — not an afterthought.

| Element | Desktop | Mobile |
|---------|---------|--------|
| Heptagon | Large, centered, interactive | Smaller, still interactive |
| Lens sections | Side-by-side possible | Stacked vertically |
| Translation panel | Right slide-in | Bottom sheet |
| Topic cards | Grid (2-3 columns) | Single column |
| Sutradhar block | Wide reading column | Full width with padding |
| Statement cards | ~65ch max width | Full width |
| Navigation | Horizontal nav bar | Hamburger menu |
| BlockNote editor | Full editor | Simplified mobile toolbar |

Touch targets: minimum 44x44px for all interactive elements.

---

## 8. Interaction Patterns

| Interaction | Behavior | Duration |
|-------------|----------|----------|
| Hover on topic card | Background to taupe, title to teal | 500ms |
| Hover on statement card | Very subtle background shift | 300ms |
| Click heptagon side | Scrolls to lens section, highlights | 500ms ease-out |
| Heptagon load | Sides fill sequentially | 700ms staggered |
| Page transitions | Fade in | 300ms |
| Translation panel open | Slide right (desktop) / rise bottom (mobile) | 400ms ease-out |
| Focus states | Thin teal outline, focus-visible only | Instant |

**Rules:**
- No bouncing, shaking, pulsing (except loading skeleton)
- Respect prefers-reduced-motion
- Loading: skeleton screens matching card shape, animate-pulse
- Never use scale transforms on cards (causes layout shift)

---

## 9. Accessibility

- Color contrast: Charcoal on Alabaster = 12.6:1 (AAA)
- Warm Grey on Alabaster = 4.8:1 (AA for secondary text)
- Focus indicators: thin teal outline via focus-visible
- All images: descriptive alt text
- Form inputs: proper label elements
- Keyboard navigation: tab order matches visual order
- prefers-reduced-motion respected
- Minimum 16px body text
- Touch targets: 44x44px minimum

---

## 10. Technical Implementation Notes

- **CSS Framework:** Tailwind CSS
- **Fonts:** Google Fonts — Playfair Display, Inter, Noto Serif Bengali, Noto Sans Bengali
- **Icons:** Lucide (sparingly, thin strokes)
- **Editor:** BlockNote for Sutradhar writing blocks
- **Heptagon:** Custom SVG component
- **Responsive breakpoints:** 375px, 768px, 1024px, 1440px
- **Font loading:** font-display: swap to prevent FOIT
