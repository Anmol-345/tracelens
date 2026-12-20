import { NextResponse } from "next/server";
import { inspectTransaction } from "@/lib/stellar/transaction-service";

export async function POST(request: Request) {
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
          message: "Request body must be a JSON object with network and hash.",
        },
      },
      { status: 400 }
    );
  }

  const { network, hash } = payload as { network?: unknown; hash?: unknown };
  const result = await inspectTransaction({ network, hash });

  return NextResponse.json(result.body, { status: result.httpStatus });
}
