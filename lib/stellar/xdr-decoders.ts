import {
  StrKey,
  TransactionBuilder,
  humanizeEvents,
  inspectTransaction,
  scValToNative,
  xdr,
} from "@stellar/stellar-sdk";
import type {
  DiagnosticEventView,
  OperationSummaryView,
  TransactionSummary,
} from "@/types/transaction";

export type SupportedStandaloneXdrType =
  | "TransactionResult"
  | "TransactionEnvelope"
  | "TransactionMeta"
  | "DiagnosticEvent"
  | "ScVal";

export function toJsonSafe(value: unknown): unknown {
  if (value === null || value === undefined) return value;
  if (typeof value === "bigint") return value.toString();
  if (value instanceof Uint8Array) {
    return Array.from(value, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  if (Array.isArray(value)) {
    return value.map((item) => toJsonSafe(item));
  }
  if (typeof value === "object") {
    const maybeXdr = value as { toJson?: () => unknown };
    if (typeof maybeXdr.toJson === "function") {
      return toJsonSafe(maybeXdr.toJson());
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = toJsonSafe(v);
      }
    }
    return out;
  }
  return value;
}

export function formatReadableValue(value: unknown): string {
  if (value === undefined) return "undefined";
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(toJsonSafe(value));
  } catch {
    return String(value);
  }
}

export interface DecodedEnvelopeResult {
  decodedJson?: unknown;
  sourceAccount?: string;
  sequence?: string;
  operationCount?: number;
  operations?: OperationSummaryView[];
  contractId?: string;
  functionName?: string;
  warning?: string;
}

export function decodeEnvelopeXdr(
  envelopeXdrBase64: string,
  networkPassphrase: string
): DecodedEnvelopeResult {
  try {
    const envelope = xdr.TransactionEnvelope.fromXdr(
      envelopeXdrBase64,
      "base64"
    );
    const decodedJson = toJsonSafe(envelope.toJson());

    const tx = TransactionBuilder.fromXdr(envelope, networkPassphrase);
    const inspected = inspectTransaction(tx);
    const body = "inner" in inspected ? inspected.inner : inspected;

    const operations: OperationSummaryView[] = body.operations.map((op) => {
      let contractId: string | undefined;
      let functionName: string | undefined;

      if (
        op.invocation &&
        op.invocation.type === "execute" &&
        "source" in op.invocation.args
      ) {
        contractId = op.invocation.args.source;
        functionName = op.invocation.args.function;
      }

      return {
        index: op.index,
        type: String(op.type),
        source: op.source,
        ...(contractId ? { contractId } : {}),
        ...(functionName ? { functionName } : {}),
      };
    });

    const firstContractOp = operations.find(
      (op) => op.contractId || op.functionName
    );

    return {
      decodedJson,
      sourceAccount: "inner" in inspected ? inspected.feeSource : body.source,
      sequence: body.sequence,
      operationCount: operations.length,
      operations,
      ...(firstContractOp?.contractId
        ? { contractId: firstContractOp.contractId }
        : {}),
      ...(firstContractOp?.functionName
        ? { functionName: firstContractOp.functionName }
        : {}),
    };
  } catch (err) {
    return {
      warning: `Failed to decode envelopeXdr: ${
        err instanceof Error ? err.message : "Unsupported or malformed XDR"
      }`,
    };
  }
}

export interface DecodedResultSummary {
  decodedJson?: unknown;
  feeCharged?: string;
  resultCode?: string;
  innerResultCode?: string;
  operationResultCodes?: string[];
  warning?: string;
}

function extractOperationResultCode(opResult: xdr.OperationResult): string {
  if (opResult.type !== "opInner") {
    return opResult.type;
  }
  const tr = opResult.tr;
  const inner = tr.value;
  if (
    inner &&
    typeof inner === "object" &&
    "type" in inner &&
    typeof inner.type === "string"
  ) {
    return `${tr.type}:${inner.type}`;
  }
  return tr.type;
}

export function decodeResultXdr(resultXdrBase64: string): DecodedResultSummary {
  try {
    const res = xdr.TransactionResult.fromXdr(resultXdrBase64, "base64");
    const decodedJson = toJsonSafe(res.toJson());
    const feeCharged = res.feeCharged.toString();
    const resultCode = res.result.type;
    let innerResultCode: string | undefined;
    let operationResultCodes: string[] | undefined;

    if (
      res.result.type === "txSuccess" ||
      res.result.type === "txFailed"
    ) {
      operationResultCodes = res.result.results.map(extractOperationResultCode);
    } else if (
      res.result.type === "txFeeBumpInnerSuccess" ||
      res.result.type === "txFeeBumpInnerFailed"
    ) {
      const innerResult = res.result.innerResultPair.result.result;
      innerResultCode = innerResult.type;
      if (
        innerResult.type === "txSuccess" ||
        innerResult.type === "txFailed"
      ) {
        operationResultCodes = innerResult.results.map(
          extractOperationResultCode
        );
      }
    }

    return {
      decodedJson,
      feeCharged,
      resultCode,
      ...(innerResultCode ? { innerResultCode } : {}),
      ...(operationResultCodes ? { operationResultCodes } : {}),
    };
  } catch (err) {
    return {
      warning: `Failed to decode resultXdr: ${
        err instanceof Error ? err.message : "Unsupported or malformed XDR"
      }`,
    };
  }
}

export interface DecodedMetaSummary {
  decodedJson?: unknown;
  returnValue?: string;
  warning?: string;
}

export function decodeResultMetaXdr(metaXdrBase64: string): DecodedMetaSummary {
  try {
    const meta = xdr.TransactionMeta.fromXdr(metaXdrBase64, "base64");
    const decodedJson = toJsonSafe(meta.toJson());
    let returnValue: string | undefined;

    if (meta.type === "v3" || meta.type === "v4") {
      const sorobanMeta = meta.value.sorobanMeta;
      if (sorobanMeta && sorobanMeta.returnValue) {
        try {
          returnValue = formatReadableValue(
            scValToNative(sorobanMeta.returnValue)
          );
        } catch {
          returnValue = formatReadableValue(sorobanMeta.returnValue.toJson());
        }
      }
    }

    return {
      decodedJson,
      ...(returnValue !== undefined ? { returnValue } : {}),
    };
  } catch (err) {
    return {
      warning: `Failed to decode resultMetaXdr: ${
        err instanceof Error ? err.message : "Unsupported or malformed XDR"
      }`,
    };
  }
}

function isErrorTopicList(
  topics: string[] | undefined,
  data?: string
): boolean {
  if (!topics || topics.length === 0) return false;
  const hasErrorTopic = topics.some((topic) => {
    const lower = topic.toLowerCase();
    return (
      lower === "error" ||
      lower === "host_fn_failed" ||
      lower.includes('"type":"system"') ||
      lower.includes('"type":"contract"') ||
      lower.includes('"errortype":"sce') ||
      lower.includes("error(")
    );
  });
  if (hasErrorTopic) return true;
  if (
    topics[0]?.toLowerCase() === "log" &&
    data &&
    (data.toLowerCase().includes("trapped") ||
      data.toLowerCase().includes('"errortype":"sce'))
  ) {
    return true;
  }
  return false;
}

function mapEventType(
  rawType: string | undefined
): "diagnostic" | "contract" | "system" | "unknown" {
  if (rawType === "diagnostic" || rawType === "contract" || rawType === "system") {
    return rawType;
  }
  return "unknown";
}

export function decodeDiagnosticEventXdr(
  rawXdr: string,
  index: number,
  ledger?: number
): DiagnosticEventView {
  try {
    const parsed = xdr.DiagnosticEvent.fromXdr(rawXdr, "base64");
    const [human] = humanizeEvents([parsed]);
    const topics = human.topics.map((t) => formatReadableValue(t));
    const data = formatReadableValue(human.data);

    return {
      id: `diag-${index}`,
      index,
      type: mapEventType(human.type),
      sourceKind: "diagnostic",
      inSuccessfulContractCall: parsed.inSuccessfulContractCall,
      ...(ledger !== undefined ? { ledger } : {}),
      ...(human.contractId ? { contractId: human.contractId } : {}),
      topics,
      data,
      rawXdr,
      decoded: true,
      isErrorLike: isErrorTopicList(topics, data),
    };
  } catch (err) {
    return {
      id: `diag-${index}`,
      index,
      type: "unknown",
      sourceKind: "diagnostic",
      ...(ledger !== undefined ? { ledger } : {}),
      rawXdr,
      decoded: false,
      decodeError:
        err instanceof Error ? err.message : "Failed to decode DiagnosticEvent",
    };
  }
}

export function decodeContractEventXdr(
  rawXdr: string,
  index: number,
  ledger?: number
): DiagnosticEventView {
  try {
    const parsed = xdr.ContractEvent.fromXdr(rawXdr, "base64");
    const [human] = humanizeEvents([parsed]);
    const topics = human.topics.map((t) => formatReadableValue(t));
    const data = formatReadableValue(human.data);

    return {
      id: `contract-${index}`,
      index,
      type: mapEventType(human.type),
      sourceKind: "contract",
      ...(ledger !== undefined ? { ledger } : {}),
      ...(human.contractId ? { contractId: human.contractId } : {}),
      topics,
      data,
      rawXdr,
      decoded: true,
      isErrorLike: isErrorTopicList(topics),
    };
  } catch (err) {
    return {
      id: `contract-${index}`,
      index,
      type: "unknown",
      sourceKind: "contract",
      ...(ledger !== undefined ? { ledger } : {}),
      rawXdr,
      decoded: false,
      decodeError:
        err instanceof Error ? err.message : "Failed to decode ContractEvent",
    };
  }
}

export function decodeTransactionEventXdr(
  rawXdr: string,
  index: number,
  ledger?: number
): DiagnosticEventView {
  try {
    const parsed = xdr.TransactionEvent.fromXdr(rawXdr, "base64");
    const [human] = humanizeEvents([parsed.event]);
    const contractId = parsed.event.contractId
      ? StrKey.encodeContract(parsed.event.contractId.toBytes())
      : human.contractId;
    const topics = [
      `stage:${parsed.stage.name}`,
      ...human.topics.map((t) => formatReadableValue(t)),
    ];
    const data = formatReadableValue(human.data);

    return {
      id: `tx-event-${index}`,
      index,
      type: mapEventType(human.type),
      sourceKind: "transaction",
      ...(ledger !== undefined ? { ledger } : {}),
      ...(contractId ? { contractId } : {}),
      topics,
      data,
      rawXdr,
      decoded: true,
      isErrorLike: false,
    };
  } catch (err) {
    return {
      id: `tx-event-${index}`,
      index,
      type: "unknown",
      sourceKind: "transaction",
      ...(ledger !== undefined ? { ledger } : {}),
      rawXdr,
      decoded: false,
      decodeError:
        err instanceof Error ? err.message : "Failed to decode TransactionEvent",
    };
  }
}

export function mergeOperationResultsIntoSummary(
  summary: TransactionSummary,
  operationResultCodes?: string[]
): TransactionSummary {
  if (!summary.operations || !operationResultCodes) {
    return summary;
  }
  return {
    ...summary,
    operations: summary.operations.map((op, idx) => ({
      ...op,
      ...(operationResultCodes[idx]
        ? { resultCode: operationResultCodes[idx] }
        : {}),
    })),
  };
}

export function decodeStandaloneXdr(
  xdrType: SupportedStandaloneXdrType,
  base64Payload: string
): { ok: true; decoded: unknown } | { ok: false; error: string } {
  const trimmed = base64Payload.trim();
  if (!trimmed) {
    return { ok: false, error: "Enter a base64-encoded XDR payload." };
  }

  try {
    switch (xdrType) {
      case "TransactionResult": {
        const parsed = xdr.TransactionResult.fromXdr(trimmed, "base64");
        return { ok: true, decoded: toJsonSafe(parsed.toJson()) };
      }
      case "TransactionEnvelope": {
        const parsed = xdr.TransactionEnvelope.fromXdr(trimmed, "base64");
        return { ok: true, decoded: toJsonSafe(parsed.toJson()) };
      }
      case "TransactionMeta": {
        const parsed = xdr.TransactionMeta.fromXdr(trimmed, "base64");
        return { ok: true, decoded: toJsonSafe(parsed.toJson()) };
      }
      case "DiagnosticEvent": {
        const parsed = xdr.DiagnosticEvent.fromXdr(trimmed, "base64");
        return {
          ok: true,
          decoded: {
            inSuccessfulContractCall: parsed.inSuccessfulContractCall,
            humanized: toJsonSafe(humanizeEvents([parsed])[0]),
            rawStruct: toJsonSafe(parsed.toJson()),
          },
        };
      }
      case "ScVal": {
        const parsed = xdr.ScVal.fromXdr(trimmed, "base64");
        let native: unknown;
        try {
          native = toJsonSafe(scValToNative(parsed));
        } catch {
          native = undefined;
        }
        return {
          ok: true,
          decoded: {
            ...(native !== undefined ? { native } : {}),
            rawStruct: toJsonSafe(parsed.toJson()),
          },
        };
      }
      default:
        return { ok: false, error: `Unsupported XDR type: ${xdrType}` };
    }
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Invalid or unsupported XDR payload for selected type.",
    };
  }
}
