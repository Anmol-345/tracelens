import { rpc } from "@stellar/stellar-sdk";
import { getNetworkConfig } from "@/lib/stellar/networks";
import type { RawOrParsedTransactionInput } from "@/lib/stellar/normalize-transaction";
import type { ApiErrorCode, Network } from "@/types/transaction";

export interface SorobanRpcClient {
  getTransaction(
    hash: string
  ): Promise<rpc.Api.GetTransactionResponse | RawOrParsedTransactionInput>;
  _getTransaction?(
    hash: string
  ): Promise<rpc.Api.RawGetTransactionResponse>;
}

export class RpcClientError extends Error {
  readonly code: ApiErrorCode;
  readonly httpStatus: number;

  constructor(code: ApiErrorCode, message: string, httpStatus: number) {
    super(message);
    this.name = "RpcClientError";
    this.code = code;
    this.httpStatus = httpStatus;
  }
}

export type RpcServerFactory = (
  rpcUrl: string,
  opts?: rpc.Server.Options
) => SorobanRpcClient;

const defaultServerFactory: RpcServerFactory = (rpcUrl, opts) =>
  new rpc.Server(rpcUrl, opts);

const DEFAULT_RPC_TIMEOUT_MS = 12_000;

function extractHttpStatus(err: unknown): number | undefined {
  if (!err || typeof err !== "object") return undefined;
  const record = err as {
    status?: unknown;
    response?: { status?: unknown };
  };
  if (typeof record.status === "number") return record.status;
  if (typeof record.response?.status === "number") {
    return record.response.status;
  }
  return undefined;
}

export function mapRpcError(err: unknown, network: Network): RpcClientError {
  if (err instanceof RpcClientError) {
    return err;
  }

  const status = extractHttpStatus(err);
  const message =
    err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();

  if (
    status === 429 ||
    message.includes("429") ||
    message.includes("rate limit") ||
    message.includes("too many requests")
  ) {
    return new RpcClientError(
      "RPC_RATE_LIMITED",
      `The ${network} Soroban RPC endpoint is rate limiting requests. Please wait a moment and try again.`,
      429
    );
  }

  if (
    message.includes("invalid json") ||
    message.includes("json-rpc") ||
    message.includes("unexpected token") ||
    message.includes("malformed")
  ) {
    return new RpcClientError(
      "RPC_RESPONSE_INVALID",
      `The ${network} Soroban RPC endpoint returned an invalid or unexpected response.`,
      502
    );
  }

  if (
    message.includes("timeout") ||
    message.includes("aborted") ||
    message.includes("econnrefused") ||
    message.includes("enotfound") ||
    message.includes("network")
  ) {
    return new RpcClientError(
      "RPC_UNAVAILABLE",
      `The ${network} Soroban RPC endpoint timed out or could not be reached.`,
      503
    );
  }

  return new RpcClientError(
    "RPC_UNAVAILABLE",
    `Unable to retrieve transaction data from the ${network} Soroban RPC endpoint.`,
    502
  );
}

function shouldFallbackToRawGetTransaction(err: unknown): boolean {
  if (err instanceof RpcClientError) return false;
  if (extractHttpStatus(err) !== undefined) return false;
  const msg =
    err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  if (
    msg.includes("timeout") ||
    msg.includes("aborted") ||
    msg.includes("econnrefused") ||
    msg.includes("enotfound") ||
    msg.includes("network") ||
    msg.includes("rate limit") ||
    msg.includes("too many requests") ||
    msg.includes("429")
  ) {
    return false;
  }
  return true;
}

export async function fetchRawOrParsedTransaction(
  network: Network,
  hash: string,
  createServer: RpcServerFactory = defaultServerFactory
): Promise<rpc.Api.GetTransactionResponse | RawOrParsedTransactionInput> {
  const config = getNetworkConfig(network);
  if (!config) {
    throw new RpcClientError(
      "UNSUPPORTED_NETWORK",
      "Unsupported Stellar network requested.",
      400
    );
  }

  const server = createServer(config.rpcUrl, {
    timeout: DEFAULT_RPC_TIMEOUT_MS,
  });

  try {
    const response = await server.getTransaction(hash);
    if (!response || typeof response !== "object" || !("status" in response)) {
      throw new RpcClientError(
        "RPC_RESPONSE_INVALID",
        `The ${network} Soroban RPC endpoint returned an incomplete response.`,
        502
      );
    }
    return response;
  } catch (err) {
    // @stellar/stellar-sdk's getTransaction() unconditionally calls parseTransactionInfo()
    // which throws if an optional XDR field (such as resultMetaXdr) is absent or fails XDR
    // schema decoding. Only fall back to _getTransaction() for XDR/parse failures, never
    // for transport, timeout, or HTTP status errors.
    if (
      typeof server._getTransaction === "function" &&
      shouldFallbackToRawGetTransaction(err)
    ) {
      try {
        const raw = await server._getTransaction(hash);
        if (raw && typeof raw === "object" && "status" in raw) {
          return raw;
        }
      } catch (rawErr) {
        throw mapRpcError(rawErr, network);
      }
    }
    throw mapRpcError(err, network);
  }
}
