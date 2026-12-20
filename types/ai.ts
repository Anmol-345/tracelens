import type { ConfidenceLevel, Network, TransactionStatus } from "./transaction";

export interface AiEvidenceBundle {
  network: Network;
  hash: string;
  status: TransactionStatus;
  availableSummaryFields: Record<string, string | number | boolean>;
  unavailableFields: string[];
  decodedOperations: Array<{
    index: number;
    type: string;
    contractId?: string;
    functionName?: string;
    resultCode?: string;
  }>;
  diagnosticEvents: Array<{
    index: number;
    type?: string;
    contractId?: string;
    topics?: string[];
    data?: string;
    decoded: boolean;
    decodeError?: string;
    inSuccessfulContractCall?: boolean;
  }>;
  decodeWarnings: string[];
  deterministicCategory: string;
}

export interface AiObservation {
  statement: string;
  evidencePaths: string[];
}

export interface AiPossibleCause {
  hypothesis: string;
  confidence: ConfidenceLevel;
  evidencePaths: string[];
}

export interface AiExplanationResult {
  summary: string;
  observations: AiObservation[];
  possibleCauses: AiPossibleCause[];
  nextChecks: string[];
  limitations: string[];
}

export interface AiExplainConfigStatus {
  enabled: boolean;
  provider?: string;
  model?: string;
  reason?: string;
}

export type AiExplainResponse =
  | {
      ok: true;
      provider: string;
      model: string;
      explanation: AiExplanationResult;
    }
  | {
      ok: false;
      error: {
        code: "AI_NOT_CONFIGURED" | "INVALID_REQUEST" | "AI_PROVIDER_ERROR";
        message: string;
      };
    };
