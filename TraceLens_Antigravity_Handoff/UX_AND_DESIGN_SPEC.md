# TraceLens — UX and Design Specification

## 1. Visual source of truth

The Stitch ZIP in the project root is the approved visual source. Inspect and reuse the actual exported design files, styles, fonts, images, and component markup where possible. Do not replace the Stitch design with a generic dashboard template.

If Stitch contains multiple variants, use the most consistent variant and document the choice in `IMPLEMENTATION_NOTES.md`.

## 2. Product visual direction

- Dark-only developer-tool interface.
- Clean, dense, precise, technical.
- Visual references: Linear, Vercel, Raycast, Datadog trace views.
- Suggested palette only if Stitch does not define one:
  - App background: `#09090B`
  - Sidebar: `#0D0D10`
  - Surface: `#141419`
  - Border: `#27272A`
  - Primary accent: `#8B5CF6`
  - Success: `#22C55E`
  - Failure: `#EF4444`
  - Warning: `#F59E0B`
- Geist or Stitch-provided font.
- Compact typography and generous spacing hierarchy.
- Subtle borders, restrained shadows, rounded corners.
- Avoid excessive gradients, glassmorphism, decorative charts, or fake metrics.

If Stitch's actual colors, fonts, spacing, and radii differ, prefer Stitch.

## 3. Required information architecture

### Dashboard
- App name/logo and primary navigation.
- Network selector.
- Transaction hash input.
- Inspect action.
- Recent session analyses.
- Short explanation of what TraceLens inspects.
- No fake counts or fabricated “network health” widgets.

### Transaction analysis
- Breadcrumb/back navigation.
- Hash and network context.
- Status indicator.
- Overview metrics/metadata only when present.
- Tabs or navigation for Overview, Diagnostics/Trace, Raw Data, and Guidance.
- Missing-data callouts must be visually clear and not look like loading errors.

### Diagnostics / trace
- Chronological event list/tree only when diagnostic data is available.
- Expand/collapse event details.
- Raw XDR accessible.
- Filter controls only if they operate on actual event fields.
- Empty state clearly says the RPC response did not include diagnostic events.

### Raw data / XDR
- Readable JSON panel.
- Raw XDR fields with copy actions.
- Decode status and errors.
- Long strings wrap or scroll without breaking layout.

### Error reference
- Curated list of concepts/errors with short explanations.
- Link to official docs.
- Keep separate from transaction-specific diagnosis.

### Session history
- Recent inspected hashes, network, status, time.
- Reopen an item.
- Clear history.
- Session-only label visible in UI.

## 4. Interaction requirements

- Search can be submitted by button or Enter.
- Network selection persists during current tab session if useful, but no cross-session persistence.
- Loading state on lookup.
- Disable repeated submission while loading.
- Errors are actionable and non-technical where possible, with optional details for developers.
- Copy actions show success/failure feedback.
- Tabs and accordions are keyboard accessible.
- Focus indicators must be visible.
- Status must not be communicated by color alone; include text.
- Mobile: sidebar collapses to a menu or compact nav; hash input and result cards stack vertically.

## 5. Component behavior

- Status badge: SUCCESS / FAILED / NOT FOUND / UNKNOWN.
- Metadata card: hide unavailable value or show explicit “Not returned”.
- Diagnostic event item: show type, contract ID, decoded summary, and expandable raw payload only if present.
- Raw JSON: copy button and scroll container.
- History row: click opens exact `(network, hash)` analysis.
- AI action: show only when configured; label as optional explanation.

## 6. Accessibility and polish

- Semantic headings and buttons.
- Input has visible label and helper text.
- Color contrast suitable for dark UI.
- Keyboard navigation.
- Responsive at narrow mobile widths.
- Respect reduced-motion preferences.
- Avoid tiny muted text for critical errors.
