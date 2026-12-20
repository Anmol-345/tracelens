import type {
  DeterministicGuidance,
  DiagnosticEventView,
  Network,
  RetentionWindowInfo,
  TransactionStatus,
  TransactionSummary,
} from "@/types/transaction";

const DOCS = {
  getTransaction: {
    label: "Soroban RPC getTransaction",
    url: "https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getTransaction",
  },
  debuggingErrors: {
    label: "Debugging Soroban Errors",
    url: "https://developers.stellar.org/docs/learn/fundamentals/contract-development/errors-and-debugging/debugging-errors",
  },
  diagnosticEvents: {
    label: "Diagnostic Events Guide",
    url: "https://developers.stellar.org/docs/tools/quickstart/debugging/diagnostic-events",
  },
  simulateTransaction: {
    label: "Soroban RPC simulateTransaction",
    url: "https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/simulateTransaction",
  },
};

function findErrorDetailInDiagnostics(events: DiagnosticEventView[]): {
  eventIndex: number;
  summaryText: string;
  matchedCode?: string;
  matchedReferenceId?: string;
} | null {
  for (let i = 0; i < events.length; i++) {
    const ev = events[i];
    if (!ev.decoded) continue;
    const combined = `${(ev.topics ?? []).join(" ")} ${ev.data ?? ""}`;

    if (
      (combined.includes("ExistingValue") || combined.includes("scecExistingValue")) &&
      (combined.includes("Auth") || combined.includes("sceAuth"))
    ) {
      return {
        eventIndex: i,
        summaryText: combined,
        matchedCode: "Error(Auth, ExistingValue)",
        matchedReferenceId: "auth-existing",
      };
    }
    if (
      (combined.includes("InvalidAction") || combined.includes("scecInvalidAction")) &&
      (combined.includes("Auth") || combined.includes("sceAuth"))
    ) {
      return {
        eventIndex: i,
        summaryText: combined,
        matchedCode: "Error(Auth, InvalidAction)",
        matchedReferenceId: "auth-invalid",
      };
    }
    if (
      (combined.includes("ExceededLimit") || combined.includes("scecExceededLimit")) &&
      (combined.includes("Budget") || combined.includes("sceBudget"))
    ) {
      return {
        eventIndex: i,
        summaryText: combined,
        matchedCode: "Error(Budget, ExceededLimit)",
        matchedReferenceId: "budget-exceeded",
      };
    }
    if (
      (combined.includes("Storage") || combined.includes("sceStorage")) &&
      (combined.includes("MissingValue") ||
        combined.includes("scecMissingValue") ||
        combined.includes("ExceededLimit") ||
        combined.includes("scecExceededLimit"))
    ) {
      const isLimit =
        combined.includes("ExceededLimit") ||
        combined.includes("scecExceededLimit");
      return {
        eventIndex: i,
        summaryText: combined,
        matchedCode: isLimit
          ? "Error(Storage, ExceededLimit)"
          : "Error(Storage, MissingValue)",
        matchedReferenceId: "storage-missing",
      };
    }
    if (combined.includes("WasmVm") || combined.includes("sceWasmVm")) {
      return {
        eventIndex: i,
        summaryText: combined,
        matchedCode: "Error(WasmVm, InvalidAction)",
        matchedReferenceId: "wasm-invalid",
      };
    }
    if (
      combined.includes('"type":"contract"') ||
      combined.includes("sceContract") ||
      ev.isErrorLike
    ) {
      return {
        eventIndex: i,
        summaryText: combined,
        matchedCode: combined.includes('"type":"contract"')
          ? "Error(Contract, ...)"
          : undefined,
        matchedReferenceId: combined.includes('"type":"contract"')
          ? "contract-custom"
          : undefined,
      };
    }
  }
  return null;
}

export function buildDeterministicGuidance(params: {
  network: Network;
  status: TransactionStatus;
  rawStatus?: string;
  summary: TransactionSummary;
  diagnosticsAvailable: boolean;
  diagnosticEvents: DiagnosticEventView[];
  notices: string[];
  retention?: RetentionWindowInfo;
}): DeterministicGuidance {
  const {
    network,
    status,
    rawStatus,
    summary,
    diagnosticsAvailable,
    diagnosticEvents,
    notices,
    retention,
  } = params;

  const decodeWarnings = notices.filter((n) =>
    n.toLowerCase().includes("decode")
  );

  if (status === "NOT_FOUND") {
    const retentionNote =
      retention?.oldestLedger !== undefined &&
      retention?.latestLedger !== undefined
        ? ` The ${network} RPC node reported retention window ledgers ${retention.oldestLedger}–${retention.latestLedger}.`
        : "";

    return {
      category: "TRANSACTION_NOT_FOUND",
      title: "Transaction not returned by this RPC node",
      confidence: "high",
      observedEvidence: [
        `RPC status is NOT_FOUND on ${network}.`,
        ...(retention?.oldestLedger !== undefined &&
        retention?.latestLedger !== undefined
          ? [
              `Node ledger retention window: ${retention.oldestLedger} to ${retention.latestLedger}.`,
            ]
          : []),
      ],
      evidencePaths: ["status", ...(retention ? ["retention"] : [])],
      interpretation: `getTransaction did not return a record for this hash on ${network}.${retentionNote} This is not proof the transaction never existed: it may be older than the RPC retention window, submitted to the other network, not yet finalized, or never accepted into a ledger.`,
      nextChecks: [
        {
          title: "Verify network selection",
          detail:
            network === "testnet"
              ? "Switch to Mainnet if the transaction was submitted to the public network."
              : "Switch to Testnet if the transaction was submitted to Stellar Testnet.",
        },
        {
          title: "Check RPC retention window",
          detail:
            "Soroban RPC nodes retain a bounded ledger history. Older transactions may require a Horizon or archival node query.",
        },
        {
          title: "Confirm hash and inclusion status",
          detail:
            "Verify the 64-character hash from submission output and ensure the transaction was not rejected prior to ledger inclusion.",
        },
      ],
      matchedErrorCode: "NOT_FOUND",
      matchedReferenceId: "rpc-not-found",
      docsLinks: [DOCS.getTransaction],
    };
  }

  if (status === "UNKNOWN") {
    return {
      category: "STATUS_UNKNOWN",
      title: "Unrecognized RPC transaction status",
      confidence: "low",
      observedEvidence: [
        `RPC returned status "${rawStatus ?? "unknown"}", which is outside SUCCESS, FAILED, and NOT_FOUND.`,
      ],
      evidencePaths: ["status"],
      interpretation:
        "The RPC endpoint returned a status value not explicitly mapped by TraceLens. Inspect the Raw Data tab to view the exact payload returned by the node.",
      nextChecks: [
        {
          title: "Inspect raw RPC response",
          detail:
            "Check the Raw Data tab to see the verbatim status and any returned XDR fields.",
        },
      ],
      docsLinks: [DOCS.getTransaction],
    };
  }

  if (status === "SUCCESS") {
    const observed: string[] = [`Transaction status is SUCCESS on ${network}.`];
    const evidencePaths = ["status"];

    if (summary.ledger !== undefined) {
      observed.push(`Included in ledger ${summary.ledger}.`);
      evidencePaths.push("summary.ledger");
    }
    if (summary.resultCode) {
      observed.push(`Result code: ${summary.resultCode}.`);
      evidencePaths.push("summary.resultCode");
    }
    if (summary.returnValue !== undefined) {
      observed.push(`Return value decoded: ${summary.returnValue}.`);
      evidencePaths.push("summary.returnValue");
    }
    if (!diagnosticsAvailable) {
      observed.push("No diagnostic events were returned in this RPC response.");
    }

    return {
      category: "TRANSACTION_SUCCEEDED",
      title: "Transaction succeeded on-chain",
      confidence: "high",
      observedEvidence: observed,
      evidencePaths,
      interpretation:
        decodeWarnings.length > 0
          ? `The transaction succeeded on-chain, though some XDR fields produced decode warnings: ${decodeWarnings.join(" ")}`
          : "The transaction executed and committed successfully according to the Soroban RPC response.",
      nextChecks: [
        {
          title: "Review decoded result and metadata",
          detail:
            "Inspect the Overview and Raw Data tabs to confirm fee charged, operation results, and any returned Soroban value.",
        },
        ...(diagnosticsAvailable
          ? [
              {
                title: "Inspect execution trace",
                detail:
                  "Diagnostic events were returned and can be reviewed in the Execution Trace tab.",
              },
            ]
          : []),
      ],
      docsLinks: [DOCS.getTransaction, DOCS.diagnosticEvents],
    };
  }

  // status === "FAILED"
  const observed: string[] = [`Transaction status is FAILED on ${network}.`];
  const evidencePaths: string[] = ["status"];

  if (summary.resultCode) {
    observed.push(`Transaction result code: ${summary.resultCode}.`);
    evidencePaths.push("summary.resultCode");
  }
  if (summary.operations?.some((o) => o.resultCode)) {
    const opCodes = summary.operations
      .filter((o) => o.resultCode)
      .map((o) => `#${o.index}: ${o.resultCode}`);
    observed.push(`Operation results: ${opCodes.join(", ")}.`);
    evidencePaths.push("summary.operations");
  }

  const diagMatch = diagnosticsAvailable
    ? findErrorDetailInDiagnostics(diagnosticEvents)
    : null;

  if (diagMatch) {
    observed.push(
      `Diagnostic event #${diagMatch.eventIndex} contains error evidence.`
    );
    evidencePaths.push(`diagnostics.events[${diagMatch.eventIndex}]`);

    return {
      category: "TRANSACTION_FAILED_WITH_EVIDENCE",
      title: diagMatch.matchedCode ?? "Contract or host error recorded in diagnostics",
      confidence: diagMatch.matchedCode ? "high" : "medium",
      observedEvidence: observed,
      evidencePaths,
      interpretation: `The transaction failed and the RPC response included diagnostic event #${diagMatch.eventIndex} referencing ${
        diagMatch.matchedCode ?? "an error event"
      }. Review the decoded topics and payload in Execution Trace before making changes.`,
      nextChecks: [
        {
          title: `Inspect diagnostic event #${diagMatch.eventIndex}`,
          detail:
            "Open the Execution Trace tab to verify the exact contract ID, topics, and payload values.",
        },
        {
          title: "Compare against Error Reference",
          detail:
            "Review common causes and verification steps for this error category in the Error Reference.",
        },
        {
          title: "Verify state via fresh simulation",
          detail:
            "When preparing a retry, run simulateTransaction against current ledger state rather than reusing stale auth or footprints.",
        },
      ],
      ...(diagMatch.matchedCode ? { matchedErrorCode: diagMatch.matchedCode } : {}),
      ...(diagMatch.matchedReferenceId
        ? { matchedReferenceId: diagMatch.matchedReferenceId }
        : {}),
      docsLinks: [DOCS.debuggingErrors, DOCS.diagnosticEvents],
    };
  }

  const opSummaryStr = summary.operations
    ?.map((o) => o.resultCode)
    .filter(Boolean)
    .join(", ");

  const hasTrappedOp =
    opSummaryStr?.includes("invokeHostFunctionTrapped") ?? false;
  const hasResourceExceeded =
    opSummaryStr?.includes("invokeHostFunctionResourceLimitExceeded") ?? false;
  const hasEntryArchived =
    opSummaryStr?.includes("invokeHostFunctionEntryArchived") ?? false;

  let interpretation =
    "The transaction failed on-chain, but this RPC response did not include diagnostic events identifying the exact contract-level cause.";
  let title = "Transaction failed; detailed diagnostic cause unavailable";
  let matchedErrorCode: string | undefined;
  let matchedReferenceId: string | undefined;

  if (hasResourceExceeded) {
    title = "Host function resource limit exceeded";
    matchedErrorCode = "invokeHostFunctionResourceLimitExceeded";
    matchedReferenceId = "budget-exceeded";
    interpretation =
      "resultXdr indicates INVOKE_HOST_FUNCTION_RESOURCE_LIMIT_EXCEEDED. No diagnostic events were returned in this response for finer instruction-level breakdown.";
  } else if (hasEntryArchived) {
    title = "Required ledger entry archived or expired";
    matchedErrorCode = "invokeHostFunctionEntryArchived";
    matchedReferenceId = "storage-missing";
    interpretation =
      "resultXdr indicates INVOKE_HOST_FUNCTION_ENTRY_ARCHIVED. One or more contract storage entries expired prior to execution and must be restored before retrying.";
  } else if (hasTrappedOp) {
    title = "Host function trapped; diagnostic events unavailable";
    matchedErrorCode = "INVOKE_HOST_FUNCTION_TRAPPED";
    matchedReferenceId = "host-invoke-trapped";
    interpretation =
      "resultXdr indicates INVOKE_HOST_FUNCTION_TRAPPED, meaning the Soroban host or contract trapped during execution. Because diagnostic events were not provided by this RPC response, the exact contract error code cannot be established from this payload alone.";
  } else if (decodeWarnings.length > 0) {
    interpretation = `The transaction failed and some XDR structures could not be decoded (${decodeWarnings.join(
      " "
    )}). Raw XDR remains available in the Raw Data tab.`;
  }

  return {
    category:
      decodeWarnings.length > 0 && !diagnosticsAvailable
        ? "XDR_DECODE_WARNING"
        : "TRANSACTION_FAILED_NO_DIAGNOSTICS",
    title,
    confidence: matchedErrorCode ? "medium" : "low",
    observedEvidence: [
      ...observed,
      ...(diagnosticsAvailable
        ? ["Diagnostic events were present, but no explicit Error(...) marker was matched."]
        : ["diagnosticEventsXdr was not provided by this RPC response."]),
    ],
    evidencePaths,
    interpretation,
    nextChecks: [
      {
        title: "Inspect raw resultXdr and envelopeXdr",
        detail:
          "Check the Raw Data tab for decoded operation result codes and invocation arguments.",
      },
      {
        title: "Reproduce locally or via simulateTransaction",
        detail:
          "Because historical RPC responses may omit diagnostic events, test the invocation with simulateTransaction or a local Soroban test harness to capture full host diagnostics.",
      },
    ],
    ...(matchedErrorCode ? { matchedErrorCode } : {}),
    ...(matchedReferenceId ? { matchedReferenceId } : {}),
    docsLinks: [DOCS.debuggingErrors, DOCS.simulateTransaction],
  };
}
