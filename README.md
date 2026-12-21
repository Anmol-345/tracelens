<div align="center">
  <img src="public/icon.png" alt="TraceLens logo" width="84" height="84" />

  <h1>TraceLens</h1>

  <p><strong>Inspect. Decode. Understand.</strong></p>

  <p>
    A browser-based Stellar Soroban transaction debugger that helps developers inspect transaction execution, decode diagnostic events, explore XDR, and investigate failures.
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16.5.3-09090B?style=flat-square&logo=next.js&logoColor=white" alt="Next.js 16.5.3" />
    <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5" />
    <img src="https://img.shields.io/badge/Stellar-Soroban%20SDK%2017.5-7D00FF?style=flat-square" alt="Stellar Soroban SDK 17.5" />
    <img src="https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
    <img src="https://img.shields.io/badge/Architecture-Read--Only-22C55E?style=flat-square" alt="Read-Only Architecture" />
  </p>
</div>

---

## Live Demo

**Watch the TraceLens Demo:** [TraceLens Walkthrough Recording (Google Drive)](https://drive.google.com/file/d/18qxLzamE2fFxOZakppSsYdSd3qH4Aa0U/view?usp=sharing)

> Note: This link points to the recorded demo video walkthrough of TraceLens, not a live hosted deployment URL.

---

## Screenshots

All screenshots below were captured during end-to-end Playwright browser verification against live Mainnet and Testnet Soroban RPC data.

### Dashboard
<p>
  <img src="artifacts/browser-verification/desktop-dashboard.png" alt="TraceLens Desktop Dashboard" width="100%" />
</p>
<p><em>Desktop Overview (1440×900): quick inspection bar, allowlisted RPC network status, session summary, and recent analyses preview.</em></p>

### Successful Transaction Analysis
<p>
  <img src="artifacts/browser-verification/desktop-success-analysis.png" alt="TraceLens Successful Mainnet Transaction Analysis" width="100%" />
</p>
<p><em>Mainnet Soroban invocation inspection showing ledger metadata, fee breakdown, contract invocation details, and evidence tabs.</em></p>

### Failed Transaction Debugging
<table>
  <tr>
    <td width="50%" valign="top">
      <img src="artifacts/browser-verification/desktop-failed-analysis.png" alt="TraceLens Failed Transaction Analysis" width="100%" />
      <br />
      <em>Failure classification (<code>Error(Storage, ExceededLimit)</code>) with deterministic evidence references.</em>
    </td>
    <td width="50%" valign="top">
      <img src="artifacts/browser-verification/desktop-diagnostics.png" alt="TraceLens Execution Trace and Diagnostics" width="100%" />
      <br />
      <em>Execution trace panel filtering decoded diagnostic events and highlighting contract errors.</em>
    </td>
  </tr>
</table>

### XDR Explorer
<p>
  <img src="artifacts/browser-verification/desktop-xdr-explorer.png" alt="TraceLens Standalone XDR Explorer" width="100%" />
</p>
<p><em>Standalone decoder for base64 <code>TransactionResult</code>, <code>TransactionEnvelope</code>, <code>TransactionMeta</code>, <code>DiagnosticEvent</code>, and <code>ScVal</code> payloads.</em></p>

### Mobile Experience (`390×844`)
<table>
  <tr>
    <td width="25%" align="center" valign="top">
      <img src="artifacts/browser-verification/mobile-dashboard.png" alt="Mobile Dashboard" width="210" />
      <br />
      <sub>Mobile Dashboard</sub>
    </td>
    <td width="25%" align="center" valign="top">
      <img src="artifacts/browser-verification/mobile-success-analysis.png" alt="Mobile Success Analysis" width="210" />
      <br />
      <sub>Mainnet Success</sub>
    </td>
    <td width="25%" align="center" valign="top">
      <img src="artifacts/browser-verification/mobile-failed-analysis.png" alt="Mobile Failed Analysis" width="210" />
      <br />
      <sub>Testnet Failure</sub>
    </td>
    <td width="25%" align="center" valign="top">
      <img src="artifacts/browser-verification/mobile-settings.png" alt="Mobile Settings" width="210" />
      <br />
      <sub>Network &amp; Session Settings</sub>
    </td>
  </tr>
</table>

---

## What is TraceLens?

**The Problem:** When a Soroban smart contract transaction fails or behaves unexpectedly, developers often have to stitch together raw `getTransaction` JSON responses, base64-encoded XDR structures (`resultXdr`, `resultMetaXdr`, `envelopeXdr`), and nested diagnostic events by hand to understand what happened.

**The Solution:** TraceLens provides a single, read-only browser interface tailored specifically to Soroban transaction debugging. It retrieves historical RPC payloads through a server-side allowlist, decodes supported XDR structures and diagnostic events when available, surfaces raw XDR when decoding is partial or unsupported, and pairs observed evidence with deterministic debugging guidance.

**Not a General-Purpose Block Explorer:** Unlike general Stellar explorers (such as Stellar Expert) that focus on ledger browsing, account balances, asset markets, and network statistics, TraceLens is strictly a developer-oriented transaction inspection and failure-investigation workbench.

---

## Features

- **Stellar Mainnet & Testnet Support:** Dedicated inspection across Stellar Public Mainnet and Testnet using strict server-side endpoints.
- **Transaction Hash Validation:** Normalizes whitespace and rejects invalid inputs (such as empty strings, Stellar `G...`/`C...` strkeys, or malformed hex) before querying RPC.
- **Real Soroban RPC Inspection:** Server-side `getTransaction` lookup via `@stellar/stellar-sdk` with structured handling of `SUCCESS`, `FAILED`, `NOT_FOUND`, `UNKNOWN`, and upstream transport/rate-limit states (`RPC_UNAVAILABLE`, `RPC_RATE_LIMITED`).
- **Diagnostic Event Decoding:** Chronological inspection of `diagnosticEventsXdr` (when returned by RPC), with filters for errors/warnings and raw XDR preservation per event.
- **Execution Trace Inspection:** Structured breakdown of contract calls, functions, host/storage events, and transaction metadata.
- **Raw Data & Base64 XDR Visibility:** Preserves sanitized RPC response JSON alongside copyable raw base64 `envelopeXdr`, `resultXdr`, `resultMetaXdr`, and `diagnosticEventsXdr`.
- **Dedicated XDR Explorer (`/xdr-explorer`):** Standalone base64 decoder supporting `TransactionResult`, `TransactionEnvelope`, `TransactionMeta`, `DiagnosticEvent`, and `ScVal`.
- **Deterministic Evidence-Based Guidance:** Maps observed result codes and diagnostic events to actionable next steps citing exact evidence paths (for example, `diagnostics.events[3]`).
- **Built-in Soroban Error Reference (`/error-reference`):** Searchable catalog of Soroban host, storage, auth, and Wasm VM errors linked to official documentation.
- **Session-Only Recent Analyses (`/history`):** Stores up to 20 unique `(network, hash)` inspection summaries in browser `sessionStorage` with deduplication, copy actions, and clear support.
- **Responsive Desktop & Mobile UI:** Tested cleanly at `1440×900` (sticky sidebar workspace) and `390×844` (slide-over navigation drawer).
- **No Wallet Connection & Read-Only Architecture:** Zero wallet prompts, zero signing, zero transaction submission, and no database persistence.

> **AI-Powered Insights (Coming Soon):** AI-assisted transaction explanations are marked **Coming soon** in the MVP and are intentionally non-interactive. TraceLens's entire debugging workflow operates deterministically with zero external AI dependencies.

---

## How It Works

```mermaid
flowchart TD
    A["Developer enters 64-char hex transaction hash"] --> B["Selects Mainnet or Testnet"]
    B --> C["Client & server validate and normalize hash"]
    C --> D["Next.js Route Handler queries allowlisted Soroban RPC (getTransaction)"]
    D --> E["Server normalizes status, ledger, fee, and raw XDR fields"]
    E --> F["Available XDR & diagnostic events decoded via @stellar/stellar-sdk"]
    F --> G["Deterministic rules match errors & cite evidence paths"]
    G --> H["Developer inspects Overview, Execution Trace, Raw Data & Guidance"]
```

TraceLens relies exclusively on historical transaction retrieval (`getTransaction(hash)`). It **never** calls `simulateTransaction` or substitutes synthetic simulation output for the historical execution trace of a past transaction.

---

## Architecture & Tech Stack

### Tech Stack
- **Framework:** Next.js `16.5.3` (App Router, Turbopack, Cache Components)
- **Language & UI:** TypeScript `^5`, React `19.3.1`, Tailwind CSS `4.3.3`, `lucide-react` `^1.94.0`
- **Blockchain Integration:** `@stellar/stellar-sdk` `^17.5.0` (Soroban RPC client + XDR decoders)
- **Testing & Verification:** Vitest `^3.2.7` (`jsdom`), Playwright `^1.66.1`, ESLint `^10` (`eslint-config-next`)

### Overview
- **Frontend Pages & Components (`app/`, `components/`):** App Router screens for Overview (`/`), Transaction Inspector (`/transactions`), Transaction Analysis (`/transactions/[network]/[hash]`), Recent Analyses (`/history`), Error Reference (`/error-reference`), XDR Explorer (`/xdr-explorer`), and Settings (`/settings`).
- **Server-Side RPC Integration (`app/api/transactions/inspect/route.ts`, `lib/stellar/rpc-client.ts`):** All Soroban RPC traffic executes on the server against allowlisted endpoints so clients never supply arbitrary RPC URLs.
- **Normalization & XDR Decoding (`lib/stellar/normalize-transaction.ts`, `lib/stellar/xdr-decoders.ts`):** Safely decodes supported `@stellar/stellar-sdk` structures while preserving original base64 XDR whenever fields are absent or unsupported.
- **Deterministic Analysis (`lib/analysis/deterministic-analysis.ts`, `lib/analysis/error-catalog.ts`):** Produces evidence-grounded debugging findings directly from parsed status, result codes, and diagnostic events.
- **Session History (`lib/history/session-history.ts`):** Maintains up to 20 deduplicated `(network, hash)` summaries strictly in browser `sessionStorage` without persisting raw RPC or XDR payloads.

---

## Supported Networks

TraceLens enforces a strict, typed server-side allowlist in [`lib/stellar/networks.ts`](lib/stellar/networks.ts):

| Network | Allowlisted Soroban RPC Endpoint |
|---|---|
| **Mainnet** | `https://mainnet.sorobanrpc.com` |
| **Testnet** | `https://soroban-testnet.stellar.org` |

User input cannot override or supply arbitrary RPC URLs.

---

## Quick Start / Local Development

### Prerequisites
- **Node.js** `20+`
- **npm**

### Setup & Run

```bash
# 1. Clone the repository
git clone https://github.com/Anmol-345/tracelens.git
cd tracelens

# 2. Install dependencies
npm install

# 3. Optional environment file (TraceLens runs out of the box with no required env vars)
cp .env.example .env.local

# 4. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build & Start

```bash
npm run build
npm run start
```

### Additional Scripts

```bash
npm run lint       # ESLint check
npm run typecheck  # TypeScript check (tsc --noEmit)
npm test           # Vitest unit & integration suite
npm run test:e2e   # Playwright desktop & mobile E2E suite
```

---

## FAQ

### Does TraceLens require a smart contract?
No. TraceLens is an off-chain developer tool that inspects existing Stellar/Soroban transactions through RPC.

### Does TraceLens require wallet connection?
No. It is read-only and does not require a wallet.

### Does TraceLens submit or sign transactions?
No. It does not sign, submit, or modify transactions.

### Does TraceLens support both Mainnet and Testnet?
Yes. Both configured networks are supported.

### Can TraceLens inspect failed transactions?
Yes, provided the transaction is available from the selected RPC endpoint. Available failure information and diagnostics are decoded and presented.

### Why are diagnostic events sometimes unavailable?
Soroban RPC responses may omit optional diagnostic information, and historical transaction retention is bounded. TraceLens explicitly indicates when data is unavailable instead of fabricating diagnostic information.

### Does `NOT_FOUND` mean a transaction never existed?
No. It means the queried RPC endpoint did not return the transaction. Possible causes include wrong network, retention limits, or unavailable data.

### Does TraceLens use simulation to reconstruct historical transactions?
No. Historical inspection and simulation are separate operations.

### Does TraceLens store transaction history permanently?
No. Recent Analyses uses browser `sessionStorage`, with a maximum of 20 unique network/hash entries. History is session-only.

### Is AI currently available?
AI-powered insights are marked **Coming soon** in the MVP. The current core debugging workflow does not depend on an external AI provider.

### Is TraceLens a replacement for Stellar Expert?
No. Stellar Expert is a general blockchain explorer. TraceLens focuses on developer-oriented Soroban transaction diagnostics, XDR decoding, and debugging workflows.

---

## Verification & Testing

Verification results documented in [`SMOKE_TEST_REPORT.md`](SMOKE_TEST_REPORT.md):

| Check | Result | Details |
|---|---|---|
| `npm run typecheck` (`tsc --noEmit`) | **PASS** | `0` TypeScript errors |
| `npm run lint` (`eslint`) | **PASS** | `0` errors, `0` warnings |
| `npm test` (`vitest run`) | **PASS** | `6` test files, `33` unit & integration tests passed |
| `npm run build` (`next build`) | **PASS** | Production Turbopack build succeeded |
| `npm run test:e2e` (Desktop `1440×900`) | **PASS** | Dashboard, `/transactions`, `/history`, live RPCs, Error Reference, XDR Explorer, Settings (`0` unexpected console/page/HTTP errors) |
| `npm run test:e2e` (Mobile `390×844`) | **PASS** | Mobile drawer, Mainnet/Testnet flows, `/history`, `/settings`, `scrollWidth <= innerWidth` (`0` console/page/HTTP errors) |

**Documented Live Mainnet & Testnet Transactions Verified:**
- **Mainnet `SUCCESS` (`harvest`, `46` diagnostic events):** `688128339415b105e5959d0e05c9caa7a14cc837cb68002827cfa0692f37568f` (Ledger `66,102,652`)
- **Mainnet `FAILED` (`write_prices`, `24` diagnostic events):** `41121eb8232b4fd1ce5aec2f2837d161e4e8f036b8cae2d941b73da6fe706b3e` (Ledger `66,102,659`)
- **Mainnet `SUCCESS` (no `diagnosticEventsXdr`):** `835da701bc292e957b9064ee3bbaa0c77c63c3442a60ef2136ee3937d03a7148` (Ledger `66,102,778`)
- **Testnet `SUCCESS` (`trade`, `31` diagnostic events):** `bbbaf1fae5fc39ac69c914cca7012e8a0e5ff06ab872e3d8e7b71051bebadebc` (Ledger `6,356,323`)
- **Testnet `FAILED` (`update_price_feeds`, `26` diagnostic events):** `19d1e95fbbde9fac6e9731e784e3a17c89d704a97c99e0405967479e9af72694` (Ledger `6,354,483`)

---

## Limitations

- **Node Retention Window:** Historical RPC data availability depends on each public Soroban RPC node's ledger retention window. Transactions outside that window return `NOT_FOUND`.
- **Optional Diagnostic Payloads:** `diagnosticEventsXdr` and `resultMetaXdr` are optional fields in Soroban RPC responses and may not be present for every transaction.
- **Evidence Scope:** Some transaction failures (such as classic operations or transactions without diagnostic events) may not expose enough evidence for a contract-level root-cause explanation.
- **AI MVP Status:** AI-powered insights are labelled **Coming soon** and are not active in the MVP.
- **Ephemeral Session History:** Recent Analyses live strictly in browser `sessionStorage` and do not persist across tabs, browser restarts, or devices.

---

## Project Structure

```text
tracelens/
├── app/                         # Next.js App Router pages and server API routes
│   ├── api/                     # Server-side endpoints (/api/transactions/inspect, /api/xdr/decode, /api/config/status)
│   ├── error-reference/         # Soroban Error Reference page
│   ├── history/                 # Dedicated Recent Analyses page (/history)
│   ├── settings/                # Read-only network & session settings page
│   ├── transactions/            # Focused Transaction Inspector (/transactions) & analysis views
│   ├── xdr-explorer/            # Standalone base64 XDR decoder page
│   ├── layout.tsx               # Root layout, metadata, OpenGraph & font configuration
│   └── page.tsx                 # Dashboard Overview route (/)
├── components/                  # UI and feature client components
│   ├── app-shell/               # Responsive sidebar & header shell (AppShell.tsx)
│   ├── dashboard/               # Dashboard Overview client view
│   ├── diagnostics/             # Chronological execution trace & event viewer
│   ├── history/                 # Recent Analyses table & session controls
│   ├── inspector/               # Focused Transaction Inspector workspace
│   ├── raw-data/                # Raw RPC JSON & base64 XDR tabs
│   ├── reference/               # Searchable Soroban error reference UI
│   ├── settings/                # Network allowlist & session controls UI
│   ├── transaction/             # Analysis tabs, guidance panel & shared search form
│   ├── ui/                      # Shared badges and copy buttons
│   └── xdr/                     # Standalone XDR Explorer client
├── lib/                         # Core domain, RPC, XDR, and storage logic
│   ├── analysis/                # Deterministic error matching, catalog & optional AI adapter
│   ├── history/                 # Session-only sessionStorage history manager
│   ├── stellar/                 # Network allowlist, RPC client, normalizer & XDR decoders
│   └── validation/              # 64-char hex transaction hash validation
├── tests/                       # Automated test suites
│   ├── unit/                    # Vitest unit tests (hash, networks, analysis, XDR, history)
│   ├── integration/             # API route handler tests
│   └── e2e/                     # Playwright desktop & mobile browser tests
├── artifacts/
│   └── browser-verification/    # Captured Playwright desktop & mobile verification screenshots
├── public/                      # Static brand logo, OpenGraph image & favicons
├── SMOKE_TEST_REPORT.md         # Live RPC, desktop & mobile Playwright verification report
├── IMPLEMENTATION_NOTES.md      # Design & implementation notes
└── package.json                 # Project scripts and dependencies
```

---

## Contributing

1. Fork the repository.
2. Create a feature branch (`git checkout -b feat/my-improvement`).
3. Make your changes cleanly without breaking read-only boundaries.
4. Run the verification suite:
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npm run build
   ```
5. Open a pull request describing your changes and verification results.

---

## License

No license file (`LICENSE`) has been specified in this repository yet. All rights remain with the repository authors unless a license is added later.
