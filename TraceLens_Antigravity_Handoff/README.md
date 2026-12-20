# TraceLens — Antigravity Handoff

This folder contains the product and engineering brief for implementing TraceLens.

## Locked decisions

- Balanced feature scope
- Optional evidence-grounded AI
- Session-only history
- Dark-only UI
- Stellar Mainnet + Testnet
- No database, auth, wallet connection, signing, or transaction submission

## Files

| File | Purpose |
|---|---|
| `MASTER_PROMPT.md` | Primary instruction to Antigravity |
| `PRODUCT_SPEC.md` | Product scope, users, journey, features |
| `TECHNICAL_ARCHITECTURE.md` | Stack, RPC, routes, architecture, security |
| `DATA_CONTRACTS.md` | TypeScript and API contracts |
| `UX_AND_DESIGN_SPEC.md` | Stitch mapping, screens, interaction and visual rules |
| `AI_GROUNDING_POLICY.md` | AI constraints and evidence policy |
| `IMPLEMENTATION_PLAN.md` | Phased build sequence |
| `TEST_PLAN.md` | Unit, integration, UI and release tests |
| `ACCEPTANCE_CRITERIA.md` | Definition of done |

## How to use

1. Extract all these Markdown files into the project root.
2. Put the ZIP exported from Stitch in the same root directory.
3. Open the project root in Antigravity.
4. Paste the full contents of `MASTER_PROMPT.md` as the initial task.
5. Let Antigravity inspect the repository and Stitch archive before coding.

## Important product limitation

Soroban RPC historical transaction responses may not include diagnostic event XDR, and RPC operators retain bounded history. TraceLens must display only evidence actually returned. A missing transaction response is not definitive proof that the transaction never existed. `simulateTransaction` is a separate trial invocation and must not be presented as the historical trace for a transaction hash.

## Official technical references

- Soroban RPC method reference: https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods
- `getTransaction`: https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getTransaction
- `simulateTransaction`: https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/simulateTransaction
- Stellar JavaScript SDK: https://github.com/stellar/js-stellar-sdk
- Stellar debugging errors: https://developers.stellar.org/docs/learn/fundamentals/contract-development/errors-and-debugging/debugging-errors
- Diagnostic events: https://developers.stellar.org/docs/tools/quickstart/debugging/diagnostic-events

## Before release

Verify the configured Mainnet RPC endpoint is reachable and appropriate for public use. Confirm the installed SDK version and method signatures. Do not claim complete diagnostics for every failed transaction.
