import { describe, expect, it } from "vitest";
import { xdr } from "@stellar/stellar-sdk";
import { inspectTransaction } from "@/lib/stellar/transaction-service";
import type { RpcServerFactory } from "@/lib/stellar/rpc-client";
import { POST as decodeXdrPost } from "@/app/api/xdr/decode/route";
import { POST as inspectPost } from "@/app/api/transactions/inspect/route";

const SAMPLE_HASH = "d".repeat(64);

describe("transaction inspection service & API integration", () => {
  it("inspects Mainnet and Testnet using allowlisted RPC URLs and mocked client", async () => {
    const observedUrls: string[] = [];
    const mockFactory: RpcServerFactory = (rpcUrl) => {
      observedUrls.push(rpcUrl);
      return {
        async getTransaction(hash) {
          return {
            status: "SUCCESS",
            txHash: hash,
            ledger: 55000000,
            createdAt: 1700000000,
            feeBump: false,
          };
        },
      };
    };

    const mainnetRes = await inspectTransaction(
      { network: "mainnet", hash: SAMPLE_HASH },
      mockFactory
    );
    expect(mainnetRes.httpStatus).toBe(200);
    expect(mainnetRes.body.ok).toBe(true);

    const testnetRes = await inspectTransaction(
      { network: "testnet", hash: SAMPLE_HASH },
      mockFactory
    );
    expect(testnetRes.httpStatus).toBe(200);
    expect(testnetRes.body.ok).toBe(true);

    expect(observedUrls).toEqual([
      "https://mainnet.sorobanrpc.com",
      "https://soroban-testnet.stellar.org",
    ]);
  });

  it("returns 200 with NOT_FOUND payload when RPC returns NOT_FOUND", async () => {
    const mockFactory: RpcServerFactory = () => ({
      async getTransaction(hash) {
        return {
          status: "NOT_FOUND",
          txHash: hash,
          oldestLedger: 100,
          latestLedger: 200,
        };
      },
    });

    const res = await inspectTransaction(
      { network: "testnet", hash: SAMPLE_HASH },
      mockFactory
    );
    expect(res.httpStatus).toBe(200);
    expect(res.body.ok).toBe(true);
    if (res.body.ok) {
      expect(res.body.status).toBe("NOT_FOUND");
    }
  });

  it("maps upstream timeout to 503 RPC_UNAVAILABLE without retrying _getTransaction", async () => {
    let rawCalls = 0;
    const mockFactory: RpcServerFactory = () => ({
      async getTransaction() {
        throw new Error("timeout of 12000ms exceeded");
      },
      async _getTransaction() {
        rawCalls += 1;
        return {
          status: "NOT_FOUND" as never,
          txHash: SAMPLE_HASH,
          latestLedger: 1,
          latestLedgerCloseTime: 1,
          oldestLedger: 1,
          oldestLedgerCloseTime: 1,
        };
      },
    });

    const res = await inspectTransaction(
      { network: "mainnet", hash: SAMPLE_HASH },
      mockFactory
    );
    expect(res.httpStatus).toBe(503);
    expect(res.body.ok).toBe(false);
    expect(rawCalls).toBe(0);
    if (!res.body.ok) {
      expect(res.body.error.code).toBe("RPC_UNAVAILABLE");
    }
  });

  it("falls back to _getTransaction only when getTransaction fails XDR parsing", async () => {
    let rawCalls = 0;
    const mockFactory: RpcServerFactory = () => ({
      async getTransaction() {
        throw new Error("XdrError: missing resultMetaXdr");
      },
      async _getTransaction(hash) {
        rawCalls += 1;
        return {
          status: "FAILED" as never,
          txHash: hash,
          latestLedger: 200,
          latestLedgerCloseTime: 1700000000,
          oldestLedger: 100,
          oldestLedgerCloseTime: 1699990000,
        };
      },
    });

    const res = await inspectTransaction(
      { network: "testnet", hash: SAMPLE_HASH },
      mockFactory
    );
    expect(rawCalls).toBe(1);
    expect(res.httpStatus).toBe(200);
    expect(res.body.ok).toBe(true);
    if (res.body.ok) {
      expect(res.body.status).toBe("FAILED");
    }
  });

  it("maps upstream 429 rate limit to 429 RPC_RATE_LIMITED", async () => {
    const mockFactory: RpcServerFactory = () => ({
      async getTransaction() {
        const err = new Error("Request failed with status code 429") as Error & {
          response?: { status: number };
        };
        err.response = { status: 429 };
        throw err;
      },
    });

    const res = await inspectTransaction(
      { network: "testnet", hash: SAMPLE_HASH },
      mockFactory
    );
    expect(res.httpStatus).toBe(429);
    expect(res.body.ok).toBe(false);
    if (!res.body.ok) {
      expect(res.body.error.code).toBe("RPC_RATE_LIMITED");
    }
  });

  it("rejects invalid requests at the POST /api/transactions/inspect route handler", async () => {
    const badJsonRes = await inspectPost(
      new Request("http://localhost/api/transactions/inspect", {
        method: "POST",
        body: "{invalid",
      })
    );
    expect(badJsonRes.status).toBe(400);

    const badHashRes = await inspectPost(
      new Request("http://localhost/api/transactions/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ network: "testnet", hash: "not-a-hash" }),
      })
    );
    expect(badHashRes.status).toBe(400);
    const badHashBody = await badHashRes.json();
    expect(badHashBody.error.code).toBe("INVALID_HASH");

    const badNetworkRes = await inspectPost(
      new Request("http://localhost/api/transactions/inspect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ network: "custom", hash: SAMPLE_HASH }),
      })
    );
    expect(badNetworkRes.status).toBe(400);
    const badNetBody = await badNetworkRes.json();
    expect(badNetBody.error.code).toBe("UNSUPPORTED_NETWORK");
  });

  it("decodes valid ScVal XDR and rejects invalid XDR via POST /api/xdr/decode", async () => {
    const validScVal = xdr.ScVal.scvSymbol("hello_soroban").toXdr("base64");
    const okRes = await decodeXdrPost(
      new Request("http://localhost/api/xdr/decode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "ScVal", xdr: validScVal }),
      })
    );
    expect(okRes.status).toBe(200);
    const okBody = await okRes.json();
    expect(okBody.ok).toBe(true);
    expect(okBody.decoded.native).toBe("hello_soroban");

    const badRes = await decodeXdrPost(
      new Request("http://localhost/api/xdr/decode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "ScVal", xdr: "not-valid-base64!!!" }),
      })
    );
    expect(badRes.status).toBe(422);
  });
});
