# TraceLens — Technical Architecture

## 1. Recommended stack

Use the repository's existing stack if present. For a new repository:
- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui primitives where useful
- Geist font if included in Stitch assets
- Lucide icons
- `@stellar/stellar-sdk` for Soroban RPC and XDR handling
- Vitest or the existing test runner

Do not introduce a database, auth framework, state-management framework, or AI SDK unless genuinely required.

## 2. High-level architecture

Browser UI → Next.js route handler → typed network configuration → Soroban RPC client → response normalization → UI view models.

The browser must not accept arbitrary RPC URLs. Network selection maps to a fixed allowlisted endpoint.

## 3. Network configuration

Centralize in one typed module. Initial endpoints:

| Network | RPC endpoint |
|---|---|
| Mainnet | `https://mainnet.sorobanrpc.com` |
| Testnet | `https://soroban-testnet.stellar.org` |

Verify endpoint availability before release. Do not silently fall back from Mainnet to Testnet or vice versa. A network mismatch must be visible.

## 4. Historical transaction lookup

Use Soroban RPC `getTransaction(hash)` through the SDK's RPC `Server` client. Confirm the exact import path and method signature from the installed SDK version.

Expected high-level outcomes:
- `SUCCESS`
- `FAILED`
- `NOT_FOUND`

The response may contain optional fields including:
- `ledger`
- `createdAt`
- `applicationOrder`
- `feeBump`
- `fee`
- `resultXdr`
- `resultMetaXdr`
- `diagnosticEventsXdr`

Do not assume every optional field is populated. Normalize SDK response values into app-owned types rather than passing SDK class instances directly into client components.

`NOT_FOUND` should be explained as “not returned by this RPC node”; possible reasons include retention limits, wrong network, an incorrect hash, or the transaction not being available yet. Do not claim it definitively never existed.

## 5. Simulation boundary

`simulateTransaction` is a trial invocation endpoint. It does not fetch the historical execution trace for a previously submitted transaction hash. Do not use it as a substitute for missing historical diagnostics.

Simulation is excluded from the initial scope. If added later, it must be a separate user-triggered workflow, clearly labeled “Simulation”, and must never be merged into historical transaction evidence.

## 6. API routes

Suggested route:

### `POST /api/transactions/inspect`

Request:
```json
{
  "network": "mainnet",
  "hash": "64-character-hex-hash"
}
```

Response (app-owned normalized shape):
```json
{
  "ok": true,
  "network": "mainnet",
  "hash": "…",
  "status": "SUCCESS",
  "summary": {
    "ledger": 123,
    "createdAt": "2026-01-01T00:00:00.000Z",
    "fee": "…",
    "feeBump": false
  },
  "diagnostics": {
    "available": false,
    "events": [],
    "rawXdr": []
  },
  "raw": {
    "resultXdr": "…",
    "resultMetaXdr": null
  },
  "notices": []
}
```

The example values are illustrative only. Omit or null unavailable fields; never fill them with fabricated values.

Error response:
```json
{
  "ok": false,
  "error": {
    "code": "RPC_UNAVAILABLE",
    "message": "The selected network RPC could not be reached."
  }
}
```

Use appropriate HTTP status codes:
- 200 for a valid RPC response including NOT_FOUND
- 400 for malformed request/hash/network
- 429 for rate limiting where detectable
- 502/503 for upstream RPC errors/unavailability
- 500 only for unexpected server faults

Do not leak stack traces.

## 7. Suggested source layout

Adapt to existing conventions; do not force this exact tree if the repo already has a clear structure.

```text
src/
  app/
    page.tsx
    transactions/[network]/[hash]/page.tsx
    api/transactions/inspect/route.ts
  components/
    app-shell/
    dashboard/
    transaction/
    diagnostics/
    raw-data/
    history/
    reference/
    ui/
  lib/
    stellar/
      networks.ts
      rpc-client.ts
      transaction-service.ts
      normalize-transaction.ts
      xdr-decoders.ts
    analysis/
      deterministic-analysis.ts
      error-catalog.ts
      ai-provider.ts
    validation/
      transaction-hash.ts
    history/
      session-history.ts
  types/
    transaction.ts
```

## 8. Security and reliability

- Allowlist network values; reject all others.
- Never accept endpoint URLs from client input.
- Validate hash format server-side even if client validation exists.
- Add reasonable request timeout and graceful upstream error mapping.
- Avoid logging full raw transaction payloads by default.
- Do not put secrets in client-side environment variables.
- Escape/render raw values safely; never inject decoded payload as HTML.
- Apply basic rate limiting if an existing platform mechanism is available; do not invent a fragile in-memory distributed limiter.
- Keep payload sizes bounded for UI rendering.

## 9. SDK/XDR handling

- Inspect installed SDK typings and official docs before using decoders.
- Decode known XDR types through SDK-provided XDR constructors/parsers.
- Do not guess XDR schemas or binary offsets.
- Preserve raw base64 XDR if decode fails.
- Handle SDK version differences with small adapter functions and tests.
- Avoid serializing BigInt or SDK-specific objects directly; normalize to strings/numbers safely.

## 10. Optional AI integration

Implement an interface/adapter boundary. The app must compile and run without a provider key. Keep provider choice configurable via server-only environment variables if AI is implemented.

The AI route must accept a normalized evidence bundle from the server, not arbitrary client-written claims. It must return a constrained response shape with explanation, evidence references, uncertainty, and suggested checks.

If no provider is configured, hide or disable the AI action with an explanatory label. Do not make a mock AI response appear real.

## 11. Environment variables

Only add variables that are actually used. Suggested optional names:
- `AI_PROVIDER`
- `AI_API_KEY`
- `AI_MODEL`

Never commit secrets. Provide `.env.example` with placeholders and explain that AI is optional.
