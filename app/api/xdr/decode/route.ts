import { NextResponse } from "next/server";
import {
  decodeStandaloneXdr,
  type SupportedStandaloneXdrType,
} from "@/lib/stellar/xdr-decoders";

const ALLOWED_TYPES: ReadonlySet<SupportedStandaloneXdrType> = new Set([
  "TransactionResult",
  "TransactionEnvelope",
  "TransactionMeta",
  "DiagnosticEvent",
  "ScVal",
]);

export async function POST(request: Request) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json(
      { ok: false, error: "Request body must be a JSON object." },
      { status: 400 }
    );
  }

  const { type, xdr } = payload as { type?: unknown; xdr?: unknown };
  if (
    typeof type !== "string" ||
    !ALLOWED_TYPES.has(type as SupportedStandaloneXdrType)
  ) {
    return NextResponse.json(
      { ok: false, error: "Unsupported XDR type selected." },
      { status: 400 }
    );
  }

  if (typeof xdr !== "string" || xdr.trim().length === 0) {
    return NextResponse.json(
      { ok: false, error: "Provide a base64-encoded XDR string." },
      { status: 400 }
    );
  }

  const result = decodeStandaloneXdr(type as SupportedStandaloneXdrType, xdr);
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 422 });
  }

  return NextResponse.json({ ok: true, decoded: result.decoded });
}
