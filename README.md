# TraceLens — Soroban Transaction Inspector

**TraceLens** is a browser-based, read-only Soroban transaction inspection and debugging utility for Stellar developers. Paste a 64-character hexadecimal Stellar transaction hash, choose **Mainnet** or **Testnet**, and inspect the actual historical payload returned by Soroban RPC—including transaction status, decoded XDR structures, diagnostic events (when provided), raw payloads, and evidence-grounded debugging guidance.

## Features

- **Read-only historical lookup** via server-side Next.js Route Handlers calling `@stellar/stellar-sdk` (`getTransaction`).
- **Strict network allowlist**:
  - Mainnet: `https://mainnet.sorobanrpc.com`
  - Testnet: `https://soroban-testnet.stellar.org`
- **Honest status & partial-data handling**: Explicitly distinguishes `SUCCESS`, `FAILED`, `NOT_FOUND`, `UNKNOWN`, and upstream RPC transport/rate-limit errors (`RPC_UNAVAILABLE`, `RPC_RATE_LIMITED`).
- **Diagnostic & Event Trace**: Renders `diagnosticEventsXdr` chronologically only when present, separates contract and transaction events from diagnostics, and preserves raw base64 XDR if decoding fails.
- **Raw Data & Standalone XDR Explorer**: Inspect sanitized RPC JSON and decode `TransactionResult`, `TransactionEnvelope`, `TransactionMeta`, `DiagnosticEvent`, or `ScVal` base64 payloads via `/xdr-explorer`.
- **Deterministic Error Intelligence & Reference**: Evidence-linked next steps alongside a curated Soroban Error Reference (`/error-reference`) with official Stellar documentation links.
- **Optional Evidence-Grounded AI**: Disabled by default; works completely without any API key. When configured via server-only environment variables (`AI_PROVIDER`, `AI_API_KEY`, `AI_MODEL`), opt-in AI summaries cite JSON evidence paths from the normalized server payload.
- **Session-only History**: Stores up to 20 recent lookup summaries (`network`, `hash`, `inspectedAt`, `status`, `label`) in browser `sessionStorage`. No database, cookies, wallet connection, or signing.

## Getting Started

### Prerequisites

- Node.js 20+
- npm

### Installation

```bash
npm install
```

### Optional Environment Variables

TraceLens works out of the box with **no environment variables**. To optionally enable AI explanations, copy `.env.example` to `.env.local` and configure server-only variables:

```bash
AI_PROVIDER=openai   # openai | anthropic | gemini
AI_API_KEY=your_key_here
AI_MODEL=            # optional model override
```

### Running Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Verification Commands

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Limitations

1. **RPC Ledger Retention Window**: Public Soroban RPC nodes retain a bounded window of recent ledgers (for example, `oldestLedger` through `latestLedger`). When `getTransaction` returns `NOT_FOUND`, it means the transaction was not returned by that RPC node—not definitive proof that the transaction never existed. It may be outside the node's retention window, submitted to the other network, or not yet finalized.
2. **Optional Diagnostic Data**: `diagnosticEventsXdr` and `resultMetaXdr` are optional fields in Soroban RPC responses depending on node configuration and transaction type. When absent, TraceLens explicitly reports `"Not provided by this RPC response"` and never synthesizes fake events or root causes.
3. **No Synthetic Simulation Substitution**: Historical lookup uses `getTransaction(hash)` only. `simulateTransaction` is a trial invocation against current ledger state and is never presented as the historical execution trace of a past transaction.
4. **XDR Version Sensitivity**: Decoding uses the installed `@stellar/stellar-sdk` XDR schemas. If an individual XDR structure cannot be decoded, TraceLens preserves the raw base64 XDR for copy/download and displays a decode warning.
