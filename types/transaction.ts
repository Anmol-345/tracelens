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

export interface OperationSummaryView {
  index: number;
  type: string;
  source?: string;
  contractId?: string;
  functionName?: string;
  resultCode?: string;
}

export interface TransactionSummary {
  ledger?: number;
  createdAt?: string;
  applicationOrder?: number;
  fee?: string;
  feeBump?: boolean;
  sourceAccount?: string;
  sequence?: string;
  operationCount?: number;
  operations?: OperationSummaryView[];
  contractId?: string;
  functionName?: string;
  resultCode?: string;
  innerResultCode?: string;
  returnValue?: string;
}

export interface DiagnosticEventView {
  id: string;
  index: number;
  type?: "diagnostic" | "contract" | "system" | "unknown";
  sourceKind: "diagnostic" | "contract" | "transaction";
  inSuccessfulContractCall?: boolean;
  ledger?: number;
  contractId?: string;
  topics?: string[];
  data?: string;
  rawXdr: string;
  decoded: boolean;
  decodeError?: string;
  isErrorLike?: boolean;
}

export type ConfidenceLevel = "low" | "medium" | "high";

export type GuidanceCategory =
  | "TRANSACTION_SUCCEEDED"
  | "TRANSACTION_NOT_FOUND"
  | "TRANSACTION_FAILED_NO_DIAGNOSTICS"
  | "TRANSACTION_FAILED_WITH_EVIDENCE"
  | "XDR_DECODE_WARNING"
  | "STATUS_UNKNOWN";

export interface DeterministicGuidance {
  category: GuidanceCategory;
  title: string;
  confidence: ConfidenceLevel;
  observedEvidence: string[];
  evidencePaths: string[];
  interpretation: string;
  nextChecks: {
    title: string;
    detail: string;
  }[];
  matchedErrorCode?: string;
  matchedReferenceId?: string;
  docsLinks: {
    label: string;
    url: string;
  }[];
}

export interface RetentionWindowInfo {
  latestLedger?: number;
  oldestLedger?: number;
}

export interface TransactionInspectSuccess {
  ok: true;
  network: Network;
  hash: string;
  status: TransactionStatus;
  rawStatus?: string;
  summary: TransactionSummary;
  diagnostics: {
    available: boolean;
    events: DiagnosticEventView[];
    rawXdr: string[];
  };
  transactionEvents: DiagnosticEventView[];
  contractEvents: DiagnosticEventView[];
  raw: {
    envelopeXdr?: string;
    resultXdr?: string;
    resultMetaXdr?: string;
    decodedEnvelopeJson?: unknown;
    decodedResultJson?: unknown;
    decodedMetaJson?: unknown;
    responseJson?: unknown;
  };
  guidance: DeterministicGuidance;
  retention?: RetentionWindowInfo;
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

export interface HistoryEntry {
  network: Network;
  hash: string;
  inspectedAt: string;
  status: TransactionStatus;
  label: string;
}
