# TraceLens — Implementation Plan

## Phase 0 — Inspect before building

- Inspect repository, package manager, scripts, framework, and existing tests.
- Inspect Stitch ZIP without overwriting files.
- Extract to `design/stitch/`.
- Write `IMPLEMENTATION_NOTES.md`.
- Identify screens and reusable assets.

Exit condition: repository and design assets understood; no implementation assumptions left undocumented.

## Phase 1 — App shell and Stitch fidelity

- Build responsive shell and navigation.
- Import Stitch fonts/assets/styles.
- Recreate dashboard and analysis page using actual design.
- Add empty/loading/error states.

Exit condition: static UI matches Stitch at desktop and mobile sizes.

## Phase 2 — RPC service

- Add typed network allowlist.
- Add transaction hash validation.
- Add server-side RPC client wrapper.
- Add normalized response mapper.
- Handle SUCCESS / FAILED / NOT_FOUND / unknown / upstream errors.

Exit condition: API returns app-owned response contract and unit tests pass.

## Phase 3 — Core inspection UI

- Connect dashboard form to API.
- Render overview metadata.
- Add raw response JSON and raw XDR panels.
- Add copy actions.

Exit condition: end-to-end inspection works for both networks.

## Phase 4 — Diagnostics and deterministic guidance

- Decode diagnostic event XDR using SDK-supported APIs.
- Preserve raw XDR when decode unsupported.
- Render trace only when real diagnostic events exist.
- Add deterministic status/error interpretation and official docs links.

Exit condition: no synthetic diagnostics; missing data is clearly represented.

## Phase 5 — Session history

- Add sessionStorage adapter.
- Add deduplication and 20-entry cap.
- Add reopen and clear actions.
- Test malformed storage handling.

Exit condition: session history works and does not persist across browser sessions.

## Phase 6 — Optional AI

- Add provider adapter only if a supported provider can be configured safely.
- Keep key server-only.
- Add opt-in call.
- Validate structured output and evidence paths.
- Graceful disabled state without configuration.

Exit condition: core app remains fully usable without AI.

## Phase 7 — Hardening

- Responsive checks.
- Keyboard and accessibility checks.
- Loading/empty/error states.
- Timeout/rate-limit behavior.
- Run lint, typecheck, unit tests, and production build.
- Update README and known limitations.

## Scope control

For a time-boxed build, prioritize phases 0–4. Session history and AI are enhancements after the core lookup and truthful rendering are stable. Never sacrifice data correctness for a superficial feature count.
