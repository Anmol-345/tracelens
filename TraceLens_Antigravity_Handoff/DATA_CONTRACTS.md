# TraceLens — Data Contracts

## 1. Shared types

```ts
export type Network = "mainnet" | "testnet";

export type TransactionStatus =
  | "SUCCESS"
  | "FAILED"
  | "NOT_FOUND"
  | "UNKNOWN";

export type ApiErrorCode =
  | "INVALID_REQUEST"
  | "INVALID_HASH"
  | "UNSUPPORTED_NETWORK"
  | "RPC_UNAVAILABLE"
  | "RPC_RATE_LIMITED"
  | "RPC_RESPONSE_INVALID"
  | "INTERNAL_ERROR";

export interface TransactionInspectRequest {
  network: Network;
  hash: string;
}

export interface TransactionSummary {
  ledger?: number;
  createdAt?: string;
  applicationOrder?: number;
  fee?: string;
  feeBump?: boolean;
}

export interface DiagnosticEventView {
  id: string;
  type?: "diagnostic" | "contract" | "system" | "unknown";
  ledger?: number;
  contractId?: string;
  topics?: string[];
  data?: string;
  rawXdr: string;
  decoded: boolean;
  decodeError?: string;
}

export interface TransactionInspectSuccess {
  ok: true;
  network: Network;
  hash: string;
  status: TransactionStatus;
  summary: TransactionSummary;
  diagnostics: {
    available: boolean;
    events: DiagnosticEventView[];
    rawXdr: string[];
  };
  raw: {
    resultXdr?: string;
    resultMetaXdr?: string;
    responseJson?: unknown;
  };
  notices: string[];
}

export interface TransactionInspectFailure {
  ok: false;
  error: {
    code: ApiErrorCode;
    message: string;
  };
}

export type TransactionInspectResponse =
  | TransactionInspectSuccess
  | TransactionInspectFailure;
```

These are app-level contracts, not a verbatim copy of SDK response types. Keep adapters between the SDK and these contracts.

## 2. Hash validation

- Trim leading/trailing whitespace.
- Require exactly 64 hexadecimal characters.
- Preserve original case or normalize consistently to uppercase/lowercase.
- Do not accept Stellar account IDs, contract IDs, public keys, or arbitrary base64 in the transaction-hash field.
- Validate both client-side and server-side.

## 3. Normalization rules

- Preserve the network chosen by the user.
- Preserve the requested hash.
- Map known RPC statuses explicitly.
- Treat unknown future status values as `UNKNOWN`, not as `FAILED`.
- Optional response fields remain absent/null when missing.
- Do not fabricate timestamps, fee, ledger, contract IDs, event counts, or error descriptions.
- For `NOT_FOUND`, return a valid success-shaped inspection result with status `NOT_FOUND`, not a generic server error.

## 4. Diagnostics rules

- `diagnostics.available` is true only when the RPC response includes one or more diagnostic event XDR values.
- An empty/absent diagnostics field means unavailable, not an empty successful trace.
- A decode failure must retain raw XDR and set `decoded: false`.
- Event ordering must follow the source order unless a reliable event ordering field is provided.
- Never synthesize a trace from transaction status or simulation output.

## 5. Session history contract

```ts
export interface HistoryEntry {
  network: Network;
  hash: string;
  inspectedAt: string;
  status: TransactionStatus;
  label: string;
}
```

Rules:
- Max 20 entries.
- Session storage only.
- Deduplicate by `(network, hash)`, moving most recent to top.
- Store no raw response, AI content, wallet/account data, or secrets.
- Handle malformed sessionStorage JSON defensively.
