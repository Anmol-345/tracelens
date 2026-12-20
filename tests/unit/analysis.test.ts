import { describe, expect, it } from "vitest";
import { buildDeterministicGuidance } from "@/lib/analysis/deterministic-analysis";
import {
  buildAiEvidenceBundle,
  generateAiExplanation,
  getAiConfigStatus,
  validateAiExplanationResult,
} from "@/lib/analysis/ai-provider";
import { normalizeTransactionResponse } from "@/lib/stellar/normalize-transaction";

describe("deterministic error intelligence", () => {
  it("does not assert a specific root cause when FAILED has no diagnostics", () => {
    const guidance = buildDeterministicGuidance({
      network: "testnet",
      status: "FAILED",
      summary: {},
      diagnosticsAvailable: false,
      diagnosticEvents: [],
      notices: [],
    });

    expect(guidance.category).toBe("TRANSACTION_FAILED_NO_DIAGNOSTICS");
    expect(guidance.confidence).toBe("low");
    expect(guidance.interpretation.toLowerCase()).toContain(
      "did not include diagnostic events"
    );
  });

  it("surfaces evidence-supported error details when diagnostic event matches", () => {
    const guidance = buildDeterministicGuidance({
      network: "mainnet",
      status: "FAILED",
      summary: {},
      diagnosticsAvailable: true,
      diagnosticEvents: [
        {
          id: "diag-0",
          index: 0,
          type: "diagnostic",
          sourceKind: "diagnostic",
          topics: ["error", '{"type":"Auth","code":"ExistingValue"}'],
          data: "nonce already consumed",
          rawXdr: "AAAA",
          decoded: true,
          isErrorLike: true,
        },
      ],
      notices: [],
    });

    expect(guidance.category).toBe("TRANSACTION_FAILED_WITH_EVIDENCE");
    expect(guidance.matchedErrorCode).toBe("Error(Auth, ExistingValue)");
    expect(guidance.evidencePaths).toContain("diagnostics.events[0]");
  });

  it("skips fn_call and matches sceStorage error event when all failed events have inSuccessfulContractCall=false", () => {
    const guidance = buildDeterministicGuidance({
      network: "testnet",
      status: "FAILED",
      summary: { resultCode: "txFailed" },
      diagnosticsAvailable: true,
      diagnosticEvents: [
        {
          id: "diag-0",
          index: 0,
          type: "diagnostic",
          sourceKind: "diagnostic",
          inSuccessfulContractCall: false,
          topics: ["fn_call", "update_price_feeds"],
          data: "args",
          rawXdr: "AAAA",
          decoded: true,
          isErrorLike: false,
        },
        {
          id: "diag-1",
          index: 1,
          type: "diagnostic",
          sourceKind: "diagnostic",
          inSuccessfulContractCall: false,
          topics: [
            "error",
            '{"type":"system","errorType":"sceStorage","code":5,"value":"scecExceededLimit"}',
          ],
          data: '["trying to access contract data key outside of the footprint"]',
          rawXdr: "BBBB",
          decoded: true,
          isErrorLike: true,
        },
      ],
      notices: [],
    });

    expect(guidance.category).toBe("TRANSACTION_FAILED_WITH_EVIDENCE");
    expect(guidance.matchedErrorCode).toBe("Error(Storage, ExceededLimit)");
    expect(guidance.evidencePaths).toContain("diagnostics.events[1]");
    expect(guidance.evidencePaths).not.toContain("diagnostics.events[0]");
  });

  it("treats NOT_FOUND as lookup uncertainty rather than definitive nonexistence", () => {
    const guidance = buildDeterministicGuidance({
      network: "mainnet",
      status: "NOT_FOUND",
      summary: {},
      diagnosticsAvailable: false,
      diagnosticEvents: [],
      notices: [],
      retention: { oldestLedger: 500, latestLedger: 900 },
    });

    expect(guidance.category).toBe("TRANSACTION_NOT_FOUND");
    expect(guidance.interpretation).toContain("not proof the transaction never existed");
    expect(guidance.interpretation).toContain("500–900");
  });
});

describe("optional AI grounding adapter", () => {
  it("disables AI cleanly when no provider or key is configured", () => {
    const status = getAiConfigStatus({});
    expect(status.enabled).toBe(false);
    expect(status.reason).toBeTruthy();
  });

  it("builds a minimal evidence bundle listing unavailable fields", () => {
    const tx = normalizeTransactionResponse("testnet", "b".repeat(64), {
      status: "FAILED",
    });
    const bundle = buildAiEvidenceBundle(tx);
    expect(bundle.status).toBe("FAILED");
    expect(bundle.unavailableFields).toContain("diagnostics.events");
    expect(bundle.unavailableFields).toContain("raw.resultMetaXdr");
  });

  it("validates structured AI responses and rejects malformed payloads", () => {
    expect(validateAiExplanationResult(null)).toBeNull();
    expect(validateAiExplanationResult({ summary: "" })).toBeNull();

    const valid = validateAiExplanationResult({
      summary: "Transaction failed with no diagnostics.",
      observations: [
        { statement: "Status is FAILED", evidencePaths: ["status"] },
      ],
      possibleCauses: [
        {
          hypothesis: "Insufficient evidence to pinpoint contract error",
          confidence: "low",
          evidencePaths: ["unavailableFields"],
        },
      ],
      nextChecks: ["Reproduce with simulateTransaction"],
      limitations: ["diagnosticEventsXdr was absent"],
    });

    expect(valid).not.toBeNull();
    expect(valid?.observations[0].evidencePaths).toEqual(["status"]);
  });

  it("sends normalized evidence bundle to configured AI provider and validates grounded response", async () => {
    const tx = normalizeTransactionResponse("testnet", "e".repeat(64), {
      status: "FAILED",
    });
    const bundle = buildAiEvidenceBundle(tx);
    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  summary:
                    "Transaction failed on testnet without diagnostic events.",
                  observations: [
                    {
                      statement: "RPC returned status FAILED.",
                      evidencePaths: ["status"],
                    },
                  ],
                  possibleCauses: [
                    {
                      hypothesis:
                        "Cannot determine exact contract error without diagnostics.",
                      confidence: "low",
                      evidencePaths: ["unavailableFields"],
                    },
                  ],
                  nextChecks: ["Reproduce via simulateTransaction"],
                  limitations: ["diagnostics.events unavailable"],
                }),
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );

    const res = await generateAiExplanation(
      bundle,
      { AI_PROVIDER: "openai", AI_API_KEY: "test-only-key" },
      mockFetch
    );
    expect(res.provider).toBe("openai");
    expect(res.explanation.observations[0].evidencePaths).toEqual(["status"]);
  });
});
