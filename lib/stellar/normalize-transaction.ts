import type { rpc } from "@stellar/stellar-sdk";
import { buildDeterministicGuidance } from "@/lib/analysis/deterministic-analysis";
import { getNetworkConfig } from "@/lib/stellar/networks";
import {
  decodeContractEventXdr,
  decodeDiagnosticEventXdr,
  decodeEnvelopeXdr,
  decodeResultMetaXdr,
  decodeResultXdr,
  decodeTransactionEventXdr,
  mergeOperationResultsIntoSummary,
  toJsonSafe,
} from "@/lib/stellar/xdr-decoders";
import type {
  DiagnosticEventView,
  Network,
  RetentionWindowInfo,
  TransactionInspectSuccess,
  TransactionStatus,
  TransactionSummary,
} from "@/types/transaction";

export interface RawOrParsedTransactionInput {
  status: string;
  txHash?: string;
  latestLedger?: number;
  latestLedgerCloseTime?: number | string;
  oldestLedger?: number;
  oldestLedgerCloseTime?: number | string;
  ledger?: number;
  createdAt?: number | string;
  applicationOrder?: number;
  feeBump?: boolean;
  envelopeXdr?: unknown;
  resultXdr?: unknown;
  resultMetaXdr?: unknown;
  diagnosticEventsXdr?: unknown[];
  events?: {
    transactionEventsXdr?: unknown[];
    contractEventsXdr?: unknown[][];
  };
  returnValue?: unknown;
}

function asBase64String(value: unknown): string | undefined {
  if (typeof value === "string") {
    return value.length > 0 ? value : undefined;
  }
  if (value && typeof value === "object") {
    const maybeXdr = value as {
      toXdr?: (format: "base64") => string;
      toXDR?: (format: "base64") => string;
    };
    if (typeof maybeXdr.toXdr === "function") {
      return maybeXdr.toXdr("base64");
    }
    if (typeof maybeXdr.toXDR === "function") {
      return maybeXdr.toXDR("base64");
    }
  }
  return undefined;
}

function normalizeStatus(rawStatus: unknown): {
  status: TransactionStatus;
  rawStatus?: string;
} {
  if (rawStatus === "SUCCESS") return { status: "SUCCESS" };
  if (rawStatus === "FAILED") return { status: "FAILED" };
  if (rawStatus === "NOT_FOUND") return { status: "NOT_FOUND" };
  return {
    status: "UNKNOWN",
    rawStatus: typeof rawStatus === "string" ? rawStatus : String(rawStatus),
  };
}

function normalizeTimestamp(createdAt: unknown): string | undefined {
  if (createdAt === undefined || createdAt === null) return undefined;
  const num =
    typeof createdAt === "number"
      ? createdAt
      : typeof createdAt === "string" && /^\d+$/.test(createdAt.trim())
        ? Number(createdAt.trim())
        : NaN;
  if (!Number.isFinite(num) || num <= 0) {
    return undefined;
  }
  const ms = num > 1e12 ? num : num * 1000;
  const date = new Date(ms);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function normalizeRetention(
  raw: RawOrParsedTransactionInput
): RetentionWindowInfo | undefined {
  const latestLedger =
    typeof raw.latestLedger === "number" ? raw.latestLedger : undefined;
  const oldestLedger =
    typeof raw.oldestLedger === "number" ? raw.oldestLedger : undefined;
  if (latestLedger === undefined && oldestLedger === undefined) {
    return undefined;
  }
  return {
    ...(latestLedger !== undefined ? { latestLedger } : {}),
    ...(oldestLedger !== undefined ? { oldestLedger } : {}),
  };
}

export function normalizeTransactionResponse(
  network: Network,
  hash: string,
  raw: RawOrParsedTransactionInput | rpc.Api.GetTransactionResponse | rpc.Api.RawGetTransactionResponse
): TransactionInspectSuccess {
  const input = raw as RawOrParsedTransactionInput;
  const networkConfig = getNetworkConfig(network);
  const { status, rawStatus } = normalizeStatus(input.status);
  const notices: string[] = [];
  const retention = normalizeRetention(input);

  const ledger = typeof input.ledger === "number" ? input.ledger : undefined;
  const createdAt = normalizeTimestamp(input.createdAt);
  const applicationOrder =
    typeof input.applicationOrder === "number"
      ? input.applicationOrder
      : undefined;
  const feeBump =
    typeof input.feeBump === "boolean" ? input.feeBump : undefined;

  let summary: TransactionSummary = {
    ...(ledger !== undefined ? { ledger } : {}),
    ...(createdAt !== undefined ? { createdAt } : {}),
    ...(applicationOrder !== undefined ? { applicationOrder } : {}),
    ...(feeBump !== undefined ? { feeBump } : {}),
  };

  const envelopeBase64 = asBase64String(input.envelopeXdr);
  const resultBase64 = asBase64String(input.resultXdr);
  const resultMetaBase64 = asBase64String(input.resultMetaXdr);

  let decodedEnvelopeJson: unknown;
  let decodedResultJson: unknown;
  let decodedMetaJson: unknown;

  if (envelopeBase64 && networkConfig) {
    const env = decodeEnvelopeXdr(envelopeBase64, networkConfig.passphrase);
    if (env.warning) {
      notices.push(env.warning);
    } else {
      decodedEnvelopeJson = env.decodedJson;
      summary = {
        ...summary,
        ...(env.sourceAccount ? { sourceAccount: env.sourceAccount } : {}),
        ...(env.sequence ? { sequence: env.sequence } : {}),
        ...(env.operationCount !== undefined
          ? { operationCount: env.operationCount }
          : {}),
        ...(env.operations ? { operations: env.operations } : {}),
        ...(env.contractId ? { contractId: env.contractId } : {}),
        ...(env.functionName ? { functionName: env.functionName } : {}),
      };
    }
  }

  if (resultBase64) {
    const res = decodeResultXdr(resultBase64);
    if (res.warning) {
      notices.push(res.warning);
    } else {
      decodedResultJson = res.decodedJson;
      summary = mergeOperationResultsIntoSummary(
        {
          ...summary,
          ...(res.feeCharged !== undefined ? { fee: res.feeCharged } : {}),
          ...(res.resultCode ? { resultCode: res.resultCode } : {}),
          ...(res.innerResultCode
            ? { innerResultCode: res.innerResultCode }
            : {}),
        },
        res.operationResultCodes
      );
    }
  }

  if (resultMetaBase64) {
    const meta = decodeResultMetaXdr(resultMetaBase64);
    if (meta.warning) {
      notices.push(meta.warning);
    } else {
      decodedMetaJson = meta.decodedJson;
      if (meta.returnValue !== undefined) {
        summary = {
          ...summary,
          returnValue: meta.returnValue,
        };
      }
    }
  } else if (status === "SUCCESS" || status === "FAILED") {
    notices.push("resultMetaXdr was not provided by this RPC response.");
  }

  // Diagnostic events: strictly from diagnosticEventsXdr
  const rawDiagnosticXdr: string[] = Array.isArray(input.diagnosticEventsXdr)
    ? input.diagnosticEventsXdr
        .map(asBase64String)
        .filter((s): s is string => typeof s === "string")
    : [];

  const diagnosticEvents: DiagnosticEventView[] = rawDiagnosticXdr.map(
    (xdrStr, idx) => decodeDiagnosticEventXdr(xdrStr, idx, ledger)
  );

  const diagDecodeFailures = diagnosticEvents.filter((e) => !e.decoded).length;
  if (diagDecodeFailures > 0) {
    notices.push(
      `${diagDecodeFailures} diagnostic event(s) could not be decoded; raw XDR is preserved.`
    );
  }

  const diagnosticsAvailable = rawDiagnosticXdr.length > 0;
  if (!diagnosticsAvailable && (status === "SUCCESS" || status === "FAILED")) {
    notices.push("diagnosticEventsXdr was not provided by this RPC response.");
  }

  // Transaction & contract events (kept separate from diagnosticEventsXdr)
  const rawTxEvents = Array.isArray(input.events?.transactionEventsXdr)
    ? input.events.transactionEventsXdr
        .map(asBase64String)
        .filter((s): s is string => typeof s === "string")
    : [];
  const transactionEvents = rawTxEvents.map((xdrStr, idx) =>
    decodeTransactionEventXdr(xdrStr, idx, ledger)
  );

  const rawContractEventGroups = Array.isArray(input.events?.contractEventsXdr)
    ? input.events.contractEventsXdr
    : [];
  const flatContractXdr: string[] = [];
  for (const group of rawContractEventGroups) {
    if (Array.isArray(group)) {
      for (const item of group) {
        const s = asBase64String(item);
        if (s) flatContractXdr.push(s);
      }
    }
  }
  const contractEvents = flatContractXdr.map((xdrStr, idx) =>
    decodeContractEventXdr(xdrStr, idx, ledger)
  );

  const sanitizedResponseJson = toJsonSafe({
    status: input.status,
    txHash: input.txHash ?? hash,
    ...(retention ? retention : {}),
    ...(ledger !== undefined ? { ledger } : {}),
    ...(input.createdAt !== undefined ? { createdAt: input.createdAt } : {}),
    ...(applicationOrder !== undefined ? { applicationOrder } : {}),
    ...(feeBump !== undefined ? { feeBump } : {}),
    ...(envelopeBase64 ? { envelopeXdr: envelopeBase64 } : {}),
    ...(resultBase64 ? { resultXdr: resultBase64 } : {}),
    ...(resultMetaBase64 ? { resultMetaXdr: resultMetaBase64 } : {}),
    ...(rawDiagnosticXdr.length > 0
      ? { diagnosticEventsXdr: rawDiagnosticXdr }
      : {}),
    ...(rawTxEvents.length > 0 || flatContractXdr.length > 0
      ? {
          events: {
            ...(rawTxEvents.length > 0
              ? { transactionEventsXdr: rawTxEvents }
              : {}),
            ...(rawContractEventGroups.length > 0
              ? {
                  contractEventsXdr: rawContractEventGroups.map((g) =>
                    Array.isArray(g)
                      ? g.map(asBase64String).filter(Boolean)
                      : []
                  ),
                }
              : {}),
          },
        }
      : {}),
  });

  const guidance = buildDeterministicGuidance({
    network,
    status,
    rawStatus,
    summary,
    diagnosticsAvailable,
    diagnosticEvents,
    notices,
    retention,
  });

  return {
    ok: true,
    network,
    hash,
    status,
    ...(rawStatus ? { rawStatus } : {}),
    summary,
    diagnostics: {
      available: diagnosticsAvailable,
      events: diagnosticEvents,
      rawXdr: rawDiagnosticXdr,
    },
    transactionEvents,
    contractEvents,
    raw: {
      ...(envelopeBase64 ? { envelopeXdr: envelopeBase64 } : {}),
      ...(resultBase64 ? { resultXdr: resultBase64 } : {}),
      ...(resultMetaBase64 ? { resultMetaXdr: resultMetaBase64 } : {}),
      ...(decodedEnvelopeJson !== undefined ? { decodedEnvelopeJson } : {}),
      ...(decodedResultJson !== undefined ? { decodedResultJson } : {}),
      ...(decodedMetaJson !== undefined ? { decodedMetaJson } : {}),
      responseJson: sanitizedResponseJson,
    },
    guidance,
    ...(retention ? { retention } : {}),
    notices,
  };
}
