import { NextResponse } from "next/server";
import {
  buildAiEvidenceBundle,
  generateAiExplanation,
  getAiConfigStatus,
} from "@/lib/analysis/ai-provider";
import { inspectTransaction } from "@/lib/stellar/transaction-service";

export async function POST(request: Request) {
  const config = getAiConfigStatus();
  if (!config.enabled) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "AI_NOT_CONFIGURED",
          message:
            config.reason ??
            "AI explanations are disabled because no provider key is configured.",
        },
      },
      { status: 503 }
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INVALID_REQUEST",
          message: "Request body must be valid JSON.",
        },
      },
      { status: 400 }
    );
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INVALID_REQUEST",
          message: "Request body must include network and hash.",
        },
      },
      { status: 400 }
    );
  }

  const { network, hash } = payload as { network?: unknown; hash?: unknown };
  const inspected = await inspectTransaction({ network, hash });

  if (!inspected.body.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "INVALID_REQUEST",
          message: inspected.body.error.message,
        },
      },
      { status: inspected.httpStatus }
    );
  }

  try {
    const evidence = buildAiEvidenceBundle(inspected.body);
    const result = await generateAiExplanation(evidence);
    return NextResponse.json({
      ok: true,
      provider: result.provider,
      model: result.model,
      explanation: result.explanation,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: {
          code: "AI_PROVIDER_ERROR",
          message:
            err instanceof Error
              ? err.message
              : "The configured AI provider failed to generate an explanation.",
        },
      },
      { status: 502 }
    );
  }
}
