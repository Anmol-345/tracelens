import { isSupportedNetwork } from "@/lib/stellar/networks";
import { normalizeTransactionResponse } from "@/lib/stellar/normalize-transaction";
import {
  RpcClientError,
  fetchRawOrParsedTransaction,
  type RpcServerFactory,
} from "@/lib/stellar/rpc-client";
import { validateTransactionHash } from "@/lib/validation/transaction-hash";
import type { TransactionInspectResponse } from "@/types/transaction";

export interface InspectServiceResult {
  httpStatus: number;
  body: TransactionInspectResponse;
}

export async function inspectTransaction(
  input: { network?: unknown; hash?: unknown },
  createServer?: RpcServerFactory
): Promise<InspectServiceResult> {
  if (!isSupportedNetwork(input.network)) {
    return {
      httpStatus: 400,
      body: {
        ok: false,
        error: {
          code: "UNSUPPORTED_NETWORK",
          message: 'Network must be either "mainnet" or "testnet".',
        },
      },
    };
  }

  const hashCheck = validateTransactionHash(input.hash);
  if (!hashCheck.valid) {
    return {
      httpStatus: 400,
      body: {
        ok: false,
        error: {
          code: "INVALID_HASH",
          message: hashCheck.error,
        },
      },
    };
  }

  try {
    const rawOrParsed = await fetchRawOrParsedTransaction(
      input.network,
      hashCheck.hash,
      createServer
    );
    const normalized = normalizeTransactionResponse(
      input.network,
      hashCheck.hash,
      rawOrParsed
    );
    return {
      httpStatus: 200,
      body: normalized,
    };
  } catch (err) {
    if (err instanceof RpcClientError) {
      return {
        httpStatus: err.httpStatus,
        body: {
          ok: false,
          error: {
            code: err.code,
            message: err.message,
          },
        },
      };
    }

    return {
      httpStatus: 500,
      body: {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "An unexpected server error occurred while inspecting the transaction.",
        },
      },
    };
  }
}
