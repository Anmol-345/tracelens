---
name: "TraceLens Design System"
description: "Dark-only, high-precision developer tool design system for Soroban transaction debugging on Stellar."
---

## Overview

TraceLens is a browser-based, read-only Soroban transaction debugging tool for Stellar developers. The interface is inspired by Linear, Vercel, Raycast, and Datadog: dark-only, clean, technical, information-dense, and restrained. Every visual decision prioritizes scan speed during debugging—crisp hairline borders, subtle tonal surface elevation, tabular numerals, and clear semantic status indicators without decorative gradients, glassmorphism, or visual noise.

## Colors

The palette is strictly dark-only, anchored on deep zinc-obsidian neutrals (`#09090B` canvas, `#0D0D10` sidebar, `#141419` cards, `#1A1A21` elevated panels) with `#27272A` hairline borders. Violet (`#8B5CF6`) serves as the primary interactive accent, while green (`#22C55E`), red (`#EF4444`), and amber (`#F59E0B`) are reserved strictly for transaction and execution status semantics.

```yaml
colors:
  primary: "#8B5CF6"
  on-primary: "#09090B"
  primary-container: "#231942"
  on-primary-container: "#DDD6FE"
  surface: "#09090B"
  on-surface: "#FAFAFA"
  surface-sidebar: "#0D0D10"
  surface-card: "#141419"
  surface-elevated: "#1A1A21"
  on-surface-secondary: "#A1A1AA"
  on-surface-muted: "#71717A"
  outline: "#27272A"
  success: "#22C55E"
  on-success: "#09090B"
  success-container: "#0F291A"
  on-success-container: "#4ADE80"
  error: "#EF4444"
  on-error: "#09090B"
  error-container: "#2D1215"
  on-error-container: "#FCA5A5"
  warning: "#F59E0B"
  on-warning: "#09090B"
  warning-container: "#2B1E0B"
  on-warning-container: "#FCD34D"
```

## Typography

TraceLens pairs **Geist** for UI labels, navigation, and explanations with **Geist Mono** for transaction hashes, contract addresses, ledger numbers, XDR payloads, JSON trees, and error codes. Numeric values use `tabular-nums` for vertical alignment in tables and summary cards. Icons use crisp 1.5px-stroke Lucide-style inline `<svg>` elements rather than icon fonts.

```yaml
typography:
  headline-lg:
    fontFamily: "Geist"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Geist"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.3px
  headline-sm:
    fontFamily: "Geist"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.2px
  body-md:
    fontFamily: "Geist"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Geist"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Geist"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Geist"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Geist"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "Geist Mono"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Geist Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  mono-xs:
    fontFamily: "Geist Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop-first application shell targeting `1440x1000` with a fixed `240px` left sidebar (`#0D0D10`) and a flexible main content area (`#09090B`) with a `56px` top header bar. On mobile viewports (`<768px`), the sidebar collapses into a slide-over drawer triggered from the top bar, multi-column summary grids stack to 1–2 columns, and code/JSON containers scroll horizontally without breaking viewport width.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 12px
  gutter-lg: 16px
  gutter-xl: 24px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Depth is communicated through tonal surface steps (`#09090B` → `#0D0D10` → `#141419` → `#1A1A21`) paired with crisp `1px` `#27272A` borders. Avoid heavy drop shadows, neon glows, large gradients, or backdrop blur glassmorphism. Interactive hover states subtly shift border opacity or background surface (`#141419` → `#1A1A21`).

## Shapes

Controlled, technical corner radii between `8px` and `12px` keep cards and panels crisp without looking overly rounded or bubbly. Badges and pills use `6px` or `9999px` only for compact status indicators.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 14px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are immediate and mechanical. Hover, focus, and tab switches settle in `120ms` with `ease-out`; collapsible trace events and JSON nodes expand cleanly without bounce or decorative looping animations.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Copy is direct, technical, and evidence-based. Use sentence case for headings, labels, and buttons ("Analyze transaction", "Back to overview", "Copy raw XDR"). Never overclaim when data is missing—state clearly when diagnostic events are unavailable or when a transaction may fall outside RPC retention. All sample transactions and hashes in mockups are illustrative.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`

## Do's and Don'ts

- **Do** use `Geist Mono` with `tabular-nums` for hashes, addresses, ledgers, fees, timestamps, XDR, and JSON.
- **Do** use inline 1.5px-stroke Lucide-style `<svg>` icons; do not load Material Symbols.
- **Don't** add user avatars, wallet connect buttons, billing/auth settings, fake analytics charts, or decorative hero illustrations.
- **Don't** use large gradients, glassmorphism (`backdrop-blur`), or neon glow effects.
