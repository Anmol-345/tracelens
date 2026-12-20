# Implementation Notes — TraceLens

## 1. Stitch Archive & Extracted Contents

- **Archive**: `Tracers_Stitch-Ui.zip`
- **Extracted location**: `design/stitch/` (specifically `design/stitch/stitch_tracelens_soroban_debugger/`)
- **Files extracted**:
  - `tracelens_design_system.md` — full color, typography, spacing, radius, motion, and voice specification
  - `dashboard/code.html` — Dashboard & Transaction Inspector search view
  - `transaction_analysis_overview/code.html` — Transaction Analysis Overview screen
  - `execution_trace/code.html` — Execution Trace / Diagnostic Events timeline screen
  - `raw_data_explorer/code.html` — Raw Data / JSON & XDR Explorer screen
  - `error_reference/code.html` — Curated Soroban Error Reference screen
  - `xdr_explorer/code.html` — Standalone Base64 XDR Explorer screen
  - `settings/code.html` — Settings & Network Configuration screen

## 2. Screens Mapped to Product Requirements

| Stitch Screen | App Route | Purpose |
|---|---|---|
| `dashboard` | `/` | Transaction hash input, Mainnet/Testnet selector, Session History ("Recent analyses"), onboarding overview |
| `transaction_analysis_overview` | `/transactions/[network]/[hash]` | Overview summary cards, metadata grid, deterministic error intelligence, diagnostic preview, optional AI summary |
| `execution_trace` | `/transactions/[network]/[hash]?tab=trace` (and accessible directly from Analysis tabs) | Chronological diagnostic/contract/transaction events with category filters, expandable decoded payloads, raw XDR copy, and explicit unavailable state |
| `raw_data_explorer` | `/transactions/[network]/[hash]?tab=raw` (and accessible directly from Analysis tabs) | Segmented raw JSON & raw XDR inspector with copy actions and decode error indicators |
| `error_reference` | `/error-reference` | Curated Soroban error reference with search, category filter, master-detail view, and official Stellar documentation links |
| `xdr_explorer` | `/xdr-explorer` | Standalone Stellar XDR decoder supporting `TransactionResult`, `TransactionEnvelope`, `TransactionMeta`, `DiagnosticEvent`, and `ScVal` |
| `settings` | `/settings` | Read-only allowlisted Mainnet/Testnet RPC configuration display, AI configuration status, session history clear control, and limitations/docs |

## 3. Reusable Styles & Assets Found

- **Color Palette (Dark-only)**:
  - `surface`: `#09090B`, `surface-sidebar`: `#0D0D10`, `surface-card`: `#141419`, `surface-elevated`: `#1A1A21`
  - `outline`: `#27272A`
  - `primary`: `#8B5CF6`, `primary-container`: `#231942`, `on-primary-container`: `#DDD6FE`
  - `on-surface`: `#FAFAFA`, `on-surface-secondary`: `#A1A1AA`, `on-surface-muted`: `#71717A`
  - Semantic containers: `success` (`#22C55E` / `#0F291A` / `#4ADE80`), `error` (`#EF4444` / `#2D1215` / `#FCA5A5`), `warning` (`#F59E0B` / `#2B1E0B` / `#FCD34D`)
- **Typography**: `Geist` (`--font-geist-sans`) and `Geist Mono` (`--font-geist-mono`) with `tabular-nums`, already configured in `app/layout.tsx` via `next/font/google`.
- **Icons**: Lucide 1.5px–1.75px stroke icons (`lucide-react`) plus the custom inline SVG brand mark from Stitch's sidebar header.
- **Layout & Tokens**: 240px (`w-60`) left sidebar (`#0D0D10`), 56px (`h-14`) top header bar, custom radii (`6px` / `10px` / `12px`), spacing tokens (`gutter-xs` through `section`), and `120ms ease-out` / `180ms cubic-bezier(0.2, 0, 0, 1)` transitions.

## 4. Mismatches Between Stitch Mockups & Required Product Behavior

1. **Illustrative sample data in Stitch**:
   - `dashboard/code.html` contains hardcoded "Illustrative examples" in the Recent Analyses table, a "Preview empty state" toggle button, and a "Load sample failed tx" button pointing to a static hash (`8f4a9c31b2...`).
   - **Resolution**: Replace static sample rows with real `sessionStorage` history (max 20 entries, deduplicated by `(network, hash)`), showing the empty state initially. Omit unverified sample hashes rather than presenting fake transactions as real data.
2. **Static transaction data in Overview, Execution Trace, and Raw Data**:
   - Stitch HTML uses hardcoded mock transaction data (`swap_exact_in`, `Error(Auth, ExistingValue)`, `104,820 stroops`, etc.).
   - **Resolution**: All analysis views will render live data returned from `POST /api/transactions/inspect` (backed by `@stellar/stellar-sdk` `getTransaction(hash)`). Optional fields (`ledger`, `createdAt`, `applicationOrder`, `fee`, `feeBump`, `resultXdr`, `resultMetaXdr`, `diagnosticEventsXdr`) will explicitly show `"Not returned"` / `"Not provided by this RPC response"` when absent.
3. **Settings AI toggle & network health badges**:
   - `settings/code.html` displays a hardcoded active AI toggle and static `"Healthy"` / `"Default"` badges on Mainnet/Testnet.
   - **Resolution**: Network endpoints are fixed and allowlisted on the server (`https://mainnet.sorobanrpc.com` and `https://soroban-testnet.stellar.org`). AI status reflects actual server environment configuration (`AI_PROVIDER` / `AI_API_KEY`); when unconfigured, AI explanation is cleanly disabled with an explanatory message, and no fake live "Healthy" indicator is shown without an actual check.
4. **Transaction Inspector sidebar link**:
   - When no transaction has been inspected yet in the current navigation, clicking "Transaction Inspector" in the sidebar should present a helpful empty/prompt state (or route to `/transactions` which asks the user to select or paste a hash, or show the latest session transaction if selected) rather than showing fake transaction data.
5. **XDR Explorer**:
   - Stitch includes a dedicated `xdr_explorer` screen marked "Client-side decoder" with a hardcoded example payload.
   - **Resolution**: Implement `/xdr-explorer` backed by `@stellar/stellar-sdk`'s real `xdr` decoders (via a server API endpoint `/api/xdr/decode` so SDK XDR parsing stays uniform and safe) with no misleading pre-decoded fake output.

## 5. Missing Assets & Unresolved Assumptions

- **Missing Assets**: `tracelens_design_system.md` references `@components/*.html` sticker sheet files, which were not included inside `Tracers_Stitch-Ui.zip`. However, all component styles and `data-component-*` markup are present directly inside the 7 exported `code.html` files, which provide complete coverage.
- **SDK Verification**: `@stellar/stellar-sdk` is not yet installed in `package.json`; we will install it and inspect its exact TypeScript typings (`rpc.Server`, `getTransaction`, `xdr.*`) before implementing the RPC and XDR modules.
- **Next.js 16 `cacheComponents`**: `next.config.ts` enables `cacheComponents: true` and `partialPrefetching: true`. Dynamic pages using `params` or `searchParams` will wrap dynamic regions in `<Suspense>` or perform client-side API calls to `/api/transactions/inspect` cleanly.
