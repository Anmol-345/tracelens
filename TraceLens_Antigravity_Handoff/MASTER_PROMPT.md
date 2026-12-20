# TraceLens — Antigravity Master Build Prompt

You are the lead product engineer implementing TraceLens. The project root contains this prompt, the product/technical documents listed below, and a ZIP archive exported from Stitch containing the approved UI design assets and styles.

## Mission

Build a working, polished, responsive, browser-based Soroban transaction inspection and debugging tool called **TraceLens**. The app must let a developer paste a Stellar transaction hash, choose Mainnet or Testnet, retrieve the historical transaction from the correct Soroban RPC endpoint, and inspect the available result, metadata, diagnostic events, operation/contract information, decoded XDR where safely supported, and evidence-grounded debugging guidance.

This is a read-only developer tool. Do not add wallet connection, signing, transaction submission, token transfers, account management, database persistence, or features not specified in the documents.

## Mandatory first steps — do not code before these

1. Read every root-level project document:
   - `PRODUCT_SPEC.md`
   - `TECHNICAL_ARCHITECTURE.md`
   - `DATA_CONTRACTS.md`
   - `UX_AND_DESIGN_SPEC.md`
   - `AI_GROUNDING_POLICY.md`
   - `IMPLEMENTATION_PLAN.md`
   - `TEST_PLAN.md`
   - `ACCEPTANCE_CRITERIA.md`
   - `README.md`
2. Locate the Stitch ZIP in the project root. Inspect its file listing before extracting. Identify HTML/CSS/JS, images, fonts, design tokens, screenshots, and per-screen exports. Extract it into a clearly named folder such as `design/stitch/`. Do not overwrite project documents.
3. Study the actual Stitch output and map its components and screen layouts to the product requirements. Treat the Stitch design as the visual source of truth. Reuse its actual styles/assets where practical; do not merely imitate screenshots if usable source styles exist.
4. Create a short `IMPLEMENTATION_NOTES.md` documenting:
   - Stitch archive name and extracted contents
   - screens found
   - reusable styles/assets found
   - any mismatch between the design and required product behavior
   - any missing assets or unresolved assumptions
5. Inspect the existing repository before changing it. Preserve existing working code, conventions, scripts, and configuration. If the root already contains an app, extend it rather than replacing it.

## Implementation rules

- Use the framework and package manager already present. If the repository is empty, use Next.js App Router + TypeScript.
- Use the Stellar JavaScript SDK (`@stellar/stellar-sdk`) and its Soroban RPC client for RPC/XDR operations. Confirm actual installed SDK exports and current method signatures from package typings/docs before coding. Do not invent SDK APIs.
- Keep RPC calls on the server side through Next.js route handlers. Browser UI calls our own API, not arbitrary public RPC URLs.
- Support only these networks:
  - Mainnet: `https://mainnet.sorobanrpc.com`
  - Testnet: `https://soroban-testnet.stellar.org`
  Keep endpoints in a central, typed configuration. Do not let user input supply an arbitrary RPC URL.
- Historical lookup uses `getTransaction(hash)`. Handle `SUCCESS`, `FAILED`, and `NOT_FOUND` explicitly. Do not treat `NOT_FOUND` as proof the transaction never existed; it may be outside the node's retention window or not yet available.
- `diagnosticEventsXdr` and `resultMetaXdr` are optional fields. Show a clear “Not provided by this RPC response” state when absent. Never fabricate traces, events, operation details, or error messages.
- Do not call `simulateTransaction` and label its output as the historical execution trace of the inspected transaction. Simulation is a separate, explicitly labeled optional action only if the documents and UI include it. The initial build does not require simulation.
- Decode only structures supported by the installed SDK. Preserve raw base64 XDR and offer copy/download when decoding is unsupported. Do not parse XDR with brittle string slicing or custom guessed binary layouts.
- AI is optional. The app must be fully useful without an AI key. Deterministic parsing and evidence-grounded guidance are the baseline. AI must never invent missing data or state a probable cause as certain.
- History is session-only. Use `sessionStorage`, not a database, localStorage, cookies, or server persistence. Store only the minimum needed (network, hash, timestamp, status/label); cap history at 20 entries and allow clear.
- Dark theme only. Use the Stitch visual language. Do not add a theme toggle.
- Make responsive layouts for desktop and mobile.
- Include loading, empty, not-found, RPC-error, unsupported-data, and partial-data states.
- Validate hashes before calling RPC. Normalize whitespace and accept a 64-character hexadecimal transaction hash. Do not silently mutate an invalid value into a different hash.
- Provide useful error messages without exposing server stack traces, secrets, or raw internal exceptions to the UI.
- Do not use fake statistics, fake sample transactions presented as live data, fabricated ratings, or placeholder content that looks real.
- No auth, analytics, tracking, or telemetry unless already present and explicitly approved.
- Add tests and run lint, typecheck, and tests. Fix failures before declaring completion.

## Required screens

Implement the screens and interactions described in `UX_AND_DESIGN_SPEC.md`, using the Stitch ZIP for exact appearance:
1. Dashboard / transaction search
2. Transaction analysis / overview
3. Execution trace / diagnostic events (only when provided)
4. Raw data / XDR explorer
5. Error reference / guidance
6. Session history (can be a dashboard panel or dedicated view, depending on Stitch structure)

## Required engineering workflow

Work in small, verifiable stages:
1. Repository and Stitch inspection
2. App shell and design system
3. Network configuration and typed RPC service
4. Transaction search + status handling
5. Overview and raw response display
6. Diagnostic event parsing and trace UI
7. Deterministic error intelligence
8. Optional AI adapter (feature-flagged and disabled gracefully when unconfigured)
9. Session history
10. Tests, accessibility, responsive polish, documentation

After each stage, run the relevant checks and keep the app runnable. Do not build all features in one giant unverified change.

## Required final deliverables

- Working application
- `.env.example` containing only documented optional variables; no real secrets
- Updated `README.md` with setup/run/test instructions
- `IMPLEMENTATION_NOTES.md`
- Clear limitations section explaining RPC retention and optional diagnostic data
- Unit/integration tests for validation, network selection, RPC response mapping, absent diagnostics, error mapping, and session history
- Final report listing implemented features, commands run, test results, known limitations, and any incomplete items

## Definition of done

The project is not done merely because the UI looks like Stitch. A user must be able to submit a valid transaction hash, select either network, receive a truthful result state, inspect actual available data, and understand when the RPC response does not contain more detail. No fake trace or fabricated debugging diagnosis is acceptable.

If a requirement cannot be implemented safely or the installed SDK does not expose the assumed API, stop and document the exact blocker and a safe alternative rather than guessing.
