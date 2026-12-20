# TraceLens — Product Specification

## 1. Product summary

**TraceLens** is a browser-based Soroban transaction inspector for developers. It turns a transaction hash into a structured, evidence-led view of the transaction outcome and the diagnostic information actually returned by a Soroban RPC node.

**One-line value proposition:** Understand what a Soroban transaction response contains—and what it does not—without manually inspecting raw RPC payloads.

TraceLens is a developer utility, not a wallet, explorer replacement, transaction simulator, or guarantee that every failed transaction can be diagnosed from historical RPC data.

## 2. Problem

Soroban developers often need to inspect transaction outcomes, operation results, diagnostic events, and XDR. Relevant data may be present in RPC responses but is distributed across structured fields and encoded payloads. Developers can waste time switching between RPC tools, XDR decoders, and documentation.

The product reduces that friction with a single workflow and clear presentation.

## 3. Target users

- Soroban smart-contract developers
- Stellar dApp developers
- Wallet and contract integrators
- Hackathon builders debugging Mainnet/Testnet integrations

Primary persona: a developer who already has a transaction hash and wants to understand the result quickly.

## 4. Product principles

1. **Evidence before explanation.** Show the raw source fields behind every conclusion.
2. **No fabricated diagnostics.** Missing diagnostic events remain missing.
3. **Separate fact from inference.** Label deterministic interpretation, heuristic guidance, and AI-generated explanation separately.
4. **Fast path first.** Hash → network → inspect.
5. **Read-only by design.** No signing, sending, or wallet connection.
6. **Useful without AI.** AI is an optional enhancement, never a dependency.

## 5. Locked product decisions

| Decision | Locked choice |
|---|---|
| Feature scope | Balanced |
| AI | Optional; evidence-grounded |
| History | Session-only |
| Theme | Dark only |
| Networks | Stellar Mainnet + Testnet |
| Persistence | No database |
| Wallet | No wallet connection |
| Transaction actions | Read-only |

## 6. Core user journey

1. User opens dashboard.
2. User chooses Mainnet or Testnet.
3. User pastes a transaction hash.
4. Client validates basic hash shape.
5. Server queries the configured Soroban RPC endpoint.
6. UI renders one of: successful, failed, not found/unknown, or RPC error.
7. User inspects overview, diagnostic events if present, and raw data.
8. TraceLens provides evidence-linked deterministic next steps.
9. User may optionally request an AI explanation if configured.
10. The lookup is added to session history; user can reopen or clear it.

## 7. Feature requirements

### 7.1 Dashboard and transaction search — P0

- Hash input with paste-friendly interaction.
- Network selector with Mainnet and Testnet.
- Search/inspect action.
- Input validation for a 64-character hexadecimal hash.
- Enter key submits.
- Loading state prevents duplicate submissions.
- Helpful inline validation and RPC failure messages.
- Sample hash affordance only if the sample is a known, verified example and clearly marked as an example. Otherwise omit.

### 7.2 Transaction overview — P0

Display only fields actually present in the response:
- Transaction hash
- Selected network
- Status: SUCCESS / FAILED / NOT_FOUND / UNKNOWN
- Ledger sequence
- Created-at timestamp
- Fee charged, when supplied
- Fee-bump indicator, when supplied
- Operation/result summary, when supported by the response and SDK
- Contract identifiers or invocation information only when reliably decoded

Show explicit “Unavailable in this response” states rather than empty-looking blanks.

### 7.3 Execution trace / diagnostics — P0

- Render diagnostic events only when `diagnosticEventsXdr` is present and successfully decoded.
- Show event count and chronological list if ordering is reliably available.
- Each event can expand to show decoded fields and raw XDR.
- Distinguish diagnostic events from contract events and system events.
- If diagnostics are absent, explain that the RPC response did not include them. Do not infer a trace from status alone.
- If decoding fails, show the raw XDR and a decode warning.

### 7.4 Raw data explorer — P0

- Show sanitized structured RPC response.
- Show raw XDR fields (`resultMetaXdr`, `diagnosticEventsXdr`) where present.
- Copy individual values and copy JSON.
- Use syntax-highlighted JSON if the existing UI stack supports it.
- Avoid exposing internal server details or environment variables.

### 7.5 Error intelligence — P1

- Map known status/error patterns to a deterministic category.
- Display: observed evidence, interpretation, confidence level, and suggested next checks.
- Link to official Stellar documentation.
- If no error detail exists, say so.
- Do not present a generic explanation as the specific cause of this transaction's failure.

Initial categories may include:
- Transaction not found / retention or lookup uncertainty
- Transaction failed, detailed cause unavailable
- Diagnostic event indicates a contract-level failure (only if the decoded event supports it)
- RPC unavailable / rate limited / malformed response
- XDR decode unsupported or failed

### 7.6 Optional AI explanation — P1

- AI is opt-in per analysis, not automatically invoked.
- AI only receives a minimal evidence bundle from the current lookup.
- AI must cite evidence field paths (e.g. `status`, `diagnosticEventsXdr[0]`) in its explanation.
- AI must explicitly say when evidence is insufficient.
- The app remains fully functional if no provider key is configured or the provider fails.
- No AI-generated diagnosis may override raw RPC facts.

### 7.7 Session history — P1

- Store at most 20 recent lookup summaries in `sessionStorage`.
- Store network, hash, lookup timestamp, status, and short label only.
- Do not persist raw transaction response or AI prompt/response.
- Allow reopening a history item and clearing all history.
- History is cleared when the browser tab/session ends.

### 7.8 Error reference — P2

- Compact reference of common Soroban transaction/RPC concepts and official docs links.
- This is educational reference material, not a claim that a particular code explains a specific transaction.
- Keep the initial list curated and small.

## 8. Out of scope

- Wallet connect or account login
- Signing or submitting transactions
- Token transfers, payments, swaps, or account balances
- Local transaction replay
- Full smart-contract source-level debugger
- Persisted accounts, projects, or user profiles
- Database-backed history or shareable reports
- AI-first analysis
- Custom RPC endpoints
- Live chain explorer / address explorer
- Guaranteed historical diagnostics for every transaction

## 9. Success criteria

- A user can inspect a valid transaction on either supported network.
- A missing transaction is not confused with an RPC failure.
- Optional fields are rendered honestly.
- A failed transaction with no diagnostics is clearly labeled as such.
- All major screens are usable on mobile and desktop.
- Core workflow works with AI disabled and without credentials.
- No transaction submission or wallet permission is requested.

## 10. Product risks

- RPC history retention is bounded and operator-configurable.
- Diagnostic events may be absent from a response.
- Mainnet and Testnet endpoints may differ in availability/rate limits.
- XDR decoding can be version-sensitive; raw XDR must remain accessible.
- AI may overstate conclusions unless tightly constrained.
