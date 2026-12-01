---
name: LoveLounge Nocturne Editorial Salon v2
colors:
  surface: '#0c0b0a'
  surface-dim: '#0a0908'
  surface-bright: '#1c1916'
  surface-container-lowest: '#0c0b0a'
  surface-container-low: '#141210'
  surface-container: '#141210'
  surface-container-high: '#1c1916'
  surface-container-highest: '#25211d'
  on-surface: '#f4ede3'
  on-surface-variant: '#b3a89a'
  inverse-surface: '#f4ede3'
  inverse-on-surface: '#120f0c'
  outline: '#7a7066'
  outline-variant: '#27231e'
  surface-tint: '#d8b27c'
  primary: '#d8b27c'
  on-primary: '#120f0c'
  primary-container: '#1c1916'
  on-primary-container: '#d8b27c'
  inverse-primary: '#b59260'
  secondary: '#c95d74'
  on-secondary: '#ffffff'
  secondary-container: '#33171e'
  on-secondary-container: '#f4c7d1'
  tertiary: '#8f8272'
  on-tertiary: '#120f0c'
  tertiary-container: '#25211d'
  on-tertiary-container: '#d9cfc2'
  error: '#cf6666'
  on-error: '#1c0909'
  error-container: '#3d1616'
  on-error-container: '#ffd6d6'
  background: '#0c0b0a'
  on-background: '#f4ede3'
  surface-variant: '#1c1916'
typography:
  display-lg:
    fontFamily: Playfair Display, Noto Serif SC
    fontSize: 54px
    fontWeight: '600'
    lineHeight: 64px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Playfair Display, Noto Serif SC
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.01em
  body-base:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 26px
    letterSpacing: '0'
  body-bold:
    fontFamily: Plus Jakarta Sans
    fontSize: 15px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: '0'
  label-caps:
    fontFamily: JetBrains Mono
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.16em
  stat-lg:
    fontFamily: JetBrains Mono
    fontSize: 30px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.02em
rounded:
  sm: 0.375rem
  DEFAULT: 0.5rem
  md: 0.625rem
  lg: 0.75rem
  xl: 1rem
  full: 9999px
spacing:
  unit: 8px
  xs: 8px
  sm: 12px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  gutter: 24px
  margin-mobile: 16px
  margin-desktop: 32px
---

# Design System: LoveLounge — Nocturne Editorial Salon v2
**Project ID:** `projects/14597485173075473565`
**Design System Asset:** `assets/3075525229735557818` (evolved from extracted baseline `assets/17870243374970761253`)

## 1. Visual Theme & Atmosphere

LoveLounge evolves from a purple-tinted dark gallery into an intimate, museum-grade **Nocturne Editorial Salon** inspired by candlelit Kyoto listening bars, fine cotton letterpress stationery, and architectural print publications. Every surface in both the public Client Salon (`apps/web`) and the Starlit Atelier Admin Console (`apps/admin`) shares a calibrated warm-noir tonal hierarchy grounded in Espresso Obsidian (`#0c0b0a`), Smoked Charcoal (`#141210`), and Burnished Velvet (`#1c1916`).

Visual authority comes from disciplined restraint: razor-crisp `1px` warm borders (`#27231e` and translucent champagne gold hairlines), solid Brushed Champagne Gold primary calls-to-action with dark espresso ink (`#120f0c`), tabular `JetBrains Mono` catalog numbers and telemetry, and Velvet Bordeaux Rose reserved strictly for romantic emotional signals (wax seals, heart likes, paired-letter indicators).

## 2. Color Palette & Roles

### Primary Foundation (Warm-Noir Obsidian)
- **Espresso Obsidian** (`#0c0b0a`) — Root viewport canvas across client salon and admin console.
- **Smoked Charcoal** (`#141210`) — Primary stationery cards, cocktail tasting cards, KPI cards, and fixed admin sidebar.
- **Burnished Velvet** (`#1c1916`) — Elevated modals, dropdowns, active sidebar item fill, and secondary containers.
- **Warm Umber Border** (`#27231e`) — Crisp `1px` architectural hairline border across cards, inputs, and section dividers.

### Accent & Interactive
- **Brushed Champagne Gold** (`#d8b27c`, hover `#e4c28f`) — Singular primary metallic accent for solid primary CTAs (paired with `#120f0c` espresso text), active nav underline/bar, section eyebrows, and chart primary series.
- **Velvet Bordeaux Rose** (`#c95d74`) — Restrained romantic accent exclusively for wax seals, heart resonance counters, companion-letter badges, and pending-moderation alerts.
- **Aged Bronze** (`#8f8272`) — Muted architectural tertiary accent for neutral metadata and subtle accents.
- **Chart Secondary / Tertiary**: Warm Amber Copper (`#e88a58`) for cocktail pours & Steel Slate (`#6aa6c8`) for audit operations in the 7-day Pulse chart.

### Typography & Text Hierarchy
- **Alabaster Parchment** (`#f4ede3`) — High-contrast primary headings, letter quotes, and numeric metrics.
- **Aged Linen** (`#b3a89a`) — Secondary body descriptions, bartender tasting notes, and inactive links.
- **Smoked Taupe** (`#7a7066`) — Tertiary captions, catalog metadata, timestamps, and unit suffixes.

### Functional States
- **Sage Emerald** (`#34d399`) — Live Cloudflare Edge telemetry and published indicators.
- **Warm Amber** (`#d8a45c`) — Cautionary notices and warm highlights.
- **Muted Crimson** (`#cf6666`) — Destructive confirmations and error messages.

## 3. Typography Rules

- **Editorial Serif (`Playfair Display` + `Noto Serif SC`)** — Hero headlines (`clamp(34px, 4.4vw, 54px)`), section titles, poetic letter excerpts, and cocktail titles. Clean solid parchment + italic champagne emphasis; zero rainbow gradient text.
- **UI Sans (`Plus Jakarta Sans`)** — Body descriptions, buttons, form controls, and admin navigation.
- **Catalog & Telemetry Mono (`JetBrains Mono`)** — Uppercase tracking eyebrows (`11px`, `0.22em`), letter archive indices (`NO. 01`, `WAX · L-07`), ABV meters, recipe ml ledgers, and all dashboard KPI counters with `tabular-nums`.

## 4. Component Stylings

- **Primary CTA**: Tailored `6px–10px` radius, solid Brushed Champagne Gold (`#d8b27c`) with dark Espresso (`#120f0c`) ink and subtle warm hover (`#e4c28f`). No multi-stop rainbow gradients or neon blurs.
- **Secondary / Outline CTA**: Transparent surface with `1px` `rgba(216, 178, 124, 0.4)` border transitioning to `rgba(216, 178, 124, 0.08)` wash on hover.
- **Asymmetric Love Letter Stationery**: Lead featured letter spans 2 columns on desktop as an open correspondence spread with double hairline framing, rose wax-seal monogram, and italic serif body; subsequent letters sit in crisp charcoal stationery cards with monospaced catalog indices (`NO. 02`), rose wax dot, and heart counter.
- **Horizontal Speakeasy Tasting Cards**: 2-column desktop grid where each card splits 40% left (framed glassware art + `POUR NO.` + crisp `ABV` badge + companion letter bookmark) and 60% right (serif title, tasting note, hairline proportion ledger, and tasting/like footer).
- **Architectural Cellar Spirits Ledger**: Clean 2-column ledger separated by thin horizontal `#27231e` hairlines (no heavy box grid), featuring 2-digit index (`01`–`06`), circular spirit color medallion, bilingual title, horizontal ABV intensity gauge, sensory profile, and cocktail link.
- **Admin Atelier Dashboard**: Fixed `248px` Smoked Charcoal sidebar with `2px` left champagne active border, frosted Espresso top breadcrumb bar, 4-column flat KPI ledger with `2px` top champagne gradient hairline, 58/42 Pulse & Spirits analytics row, and framed Love Galaxy observatory workspace.

## 5. Layout Principles

- Client portal max-width `1280px` (`max-w-7xl`) with alternating editorial rhythms across sections (Asymmetric 7/5 Hero → Cinematic 3D Observatory → 2-Col Featured + Masonry Letter Wall → 2-Col Horizontal Tasting Menu → 2-Col Hairline Spirits Ledger).
- Admin console uses clean `1440px` stage with crisp `10px` card radii, `1px` `#27231e` borders, and unified dark typography without garish multi-color SaaS tags.
