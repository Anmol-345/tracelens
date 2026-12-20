export interface ErrorReferenceEntry {
  id: string;
  code: string;
  category:
    | "Authorization"
    | "Contract"
    | "Wasm VM"
    | "Storage"
    | "Resource and budget"
    | "Host errors"
    | "RPC & Lifecycle";
  severity: "Trap" | "Resource" | "Panic" | "Lifecycle";
  summary: string;
  explanation: string;
  commonCauses: string[];
  suggestedSteps: string[];
  docsUrl: string;
  docsLabel: string;
}

export const ERROR_REFERENCE_CATALOG: readonly ErrorReferenceEntry[] = [
  {
    id: "auth-existing",
    code: "Error(Auth, ExistingValue)",
    category: "Authorization",
    severity: "Trap",
    summary: "Authorization nonce already consumed or duplicated",
    explanation:
      "The Soroban host attempted to record an authorization nonce that already exists in temporary ledger storage, indicating a replayed or duplicated authorization entry.",
    commonCauses: [
      "Re-submitting a previously simulated transaction envelope after a retry.",
      "Reusing a 64-bit nonce across concurrent invocations for the same address.",
    ],
    suggestedSteps: [
      "Generate a fresh random nonce for every SorobanAuthorizationEntry.",
      "Re-run simulateTransaction before assembling and signing a retry.",
    ],
    docsUrl:
      "https://developers.stellar.org/docs/learn/fundamentals/contract-development/errors-and-debugging/debugging-errors",
    docsLabel: "Stellar Debugging Errors Guide",
  },
  {
    id: "auth-invalid",
    code: "Error(Auth, InvalidAction)",
    category: "Authorization",
    severity: "Trap",
    summary: "Missing, expired, or mismatched signer authorization",
    explanation:
      "A contract invoked require_auth() or require_auth_for_args() for an address whose signature or authorization tree did not match the executed sub-invocations.",
    commonCauses: [
      "Sub-invocation arguments changed after the authorization payload was signed.",
      "signatureExpirationLedger passed before inclusion.",
      "Required account or contract signature was omitted.",
    ],
    suggestedSteps: [
      "Compare signed SorobanAuthorizationEntry invocations against the call tree.",
      "Verify signatureExpirationLedger is comfortably above the target ledger.",
    ],
    docsUrl:
      "https://developers.stellar.org/docs/learn/fundamentals/contract-development/authorization",
    docsLabel: "Soroban Authorization Docs",
  },
  {
    id: "budget-exceeded",
    code: "Error(Budget, ExceededLimit)",
    category: "Resource and budget",
    severity: "Resource",
    summary: "CPU instructions or memory budget exhausted",
    explanation:
      "Contract execution exceeded the allocated CPU instruction limit or linear memory budget configured in the transaction's SorobanTransactionData.",
    commonCauses: [
      "Unbounded loop or large deserialization over contract storage.",
      "Stale resource limits from an outdated simulation.",
    ],
    suggestedSteps: [
      "Re-simulate with current ledger state to inspect updated resource fees.",
      "Check diagnostic events and contract logic for unbounded iterations.",
    ],
    docsUrl:
      "https://developers.stellar.org/docs/learn/fundamentals/fees-resource-limits-metering/resource-limits",
    docsLabel: "Soroban Resource Limits Docs",
  },
  {
    id: "storage-missing",
    code: "Error(Storage, MissingValue)",
    category: "Storage",
    severity: "Trap",
    summary: "Ledger key missing, expired, or absent from footprint",
    explanation:
      "The contract attempted to read a ledger key that does not exist, was archived after TTL expiration, or was omitted from the declared transaction footprint.",
    commonCauses: [
      "Temporary or persistent storage entry TTL expired.",
      "Persistent entry needs restoration via RestoreFootprintOp before invocation.",
      "Transaction readOnly/readWrite footprint did not include the accessed key.",
    ],
    suggestedSteps: [
      "Run simulateTransaction to see if a restorePreamble is returned.",
      "Verify the key exists and is included in the assembled footprint.",
    ],
    docsUrl:
      "https://developers.stellar.org/docs/learn/fundamentals/contract-development/storage/state-archival",
    docsLabel: "Soroban State Archival Docs",
  },
  {
    id: "wasm-invalid",
    code: "Error(WasmVm, InvalidAction)",
    category: "Wasm VM",
    severity: "Panic",
    summary: "Contract panicked or executed unreachable instruction",
    explanation:
      "The WebAssembly VM trapped due to an explicit panic!(), unwrap() on None/Err, assertion failure, or integer overflow in the compiled contract.",
    commonCauses: [
      "Unhandled Option::unwrap() or Result::unwrap() inside Rust contract code.",
      "Checked arithmetic overflow or out-of-bounds slice access.",
    ],
    suggestedSteps: [
      "Inspect diagnostic events immediately preceding the trap for fn_call context.",
      "Replace panicking unwraps with #[contracterror] variants for clearer on-chain codes.",
    ],
    docsUrl:
      "https://developers.stellar.org/docs/tools/quickstart/debugging/diagnostic-events",
    docsLabel: "Soroban Diagnostic Events Docs",
  },
  {
    id: "contract-custom",
    code: "Error(Contract, #<code>)",
    category: "Contract",
    severity: "Trap",
    summary: "Custom #[contracterror] code returned by contract",
    explanation:
      "The contract explicitly returned or panicked with a user-defined #[contracterror] numeric variant. The numeric code maps to the contract's Rust enum definition.",
    commonCauses: [
      "Contract business-logic check failed (e.g., insufficient balance, slippage, unauthorized caller).",
    ],
    suggestedSteps: [
      "Check the contract's #[contracterror] enum or spec for the numeric code in the diagnostic event.",
      "Inspect the function name and arguments in the decoded invocation.",
    ],
    docsUrl:
      "https://developers.stellar.org/docs/learn/fundamentals/contract-development/errors-and-debugging/errors",
    docsLabel: "Soroban Custom Errors Docs",
  },
  {
    id: "host-invoke-trapped",
    code: "INVOKE_HOST_FUNCTION_TRAPPED",
    category: "Host errors",
    severity: "Trap",
    summary: "Host function invocation trapped during execution",
    explanation:
      "The InvokeHostFunction operation failed because the Soroban host or contract trapped. Result XDR alone records the operation code; diagnostic events (when returned) provide the inner host or contract error.",
    commonCauses: [
      "Contract panic, custom #[contracterror], auth failure, storage missing, or budget trap.",
    ],
    suggestedSteps: [
      "Check Execution Trace for diagnostic events containing Error(...) topics.",
      "If diagnostic events are absent from historical RPC, reproduce via simulateTransaction on current state.",
    ],
    docsUrl:
      "https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getTransaction",
    docsLabel: "Soroban RPC getTransaction Reference",
  },
  {
    id: "rpc-not-found",
    code: "NOT_FOUND (getTransaction)",
    category: "RPC & Lifecycle",
    severity: "Lifecycle",
    summary: "Transaction not returned by this RPC node",
    explanation:
      "getTransaction returned NOT_FOUND. This is not definitive proof the transaction never existed: Soroban RPC nodes only retain a bounded ledger window, or the hash may belong to the other network.",
    commonCauses: [
      "The transaction is older than the RPC node's ledger retention window.",
      "Mainnet vs Testnet mismatch.",
      "The transaction was just submitted and has not closed in a ledger yet, or was rejected before inclusion.",
    ],
    suggestedSteps: [
      "Verify Mainnet vs Testnet selection matches where the transaction was submitted.",
      "Check the RPC retention window (oldestLedger..latestLedger) if returned.",
    ],
    docsUrl:
      "https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getTransaction",
    docsLabel: "Soroban RPC getTransaction Reference",
  },
] as const;
