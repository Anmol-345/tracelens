import { describe, expect, it } from "vitest";
import {
  Account,
  Asset,
  Keypair,
  Networks,
  Operation,
  TransactionBuilder,
  xdr,
} from "@stellar/stellar-sdk";
import { normalizeTransactionResponse } from "@/lib/stellar/normalize-transaction";

const VALID_HASH = "a".repeat(64);

function buildSampleEnvelopeBase64(): string {
  const kp = Keypair.random();
  const source = new Account(kp.publicKey(), "100");
  const tx = new TransactionBuilder(source, {
    fee: "1000",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(
      Operation.payment({
        destination: kp.publicKey(),
        asset: Asset.native(),
        amount: "10",
      })
    )
    .setTimeout(30)
    .build();
  return tx.toEnvelope().toXdr("base64");
}

function buildSampleResultBase64(success: boolean): string {
  const res = new xdr.TransactionResult({
    feeCharged: BigInt(4500),
    result: success
      ? xdr.TransactionResultResult.txSuccess([])
      : xdr.TransactionResultResult.txFailed([]),
    ext: xdr.TransactionResultExt.fromXdrObject({ v: 0 }),
  });
  return res.toXdr("base64");
}

function buildDiagnosticEventBase64(
  topicSymbol: string,
  dataStr: string,
  inSuccessfulCall = true
): string {
  const ev = new xdr.DiagnosticEvent({
    inSuccessfulContractCall: inSuccessfulCall,
    event: new xdr.ContractEvent({
      ext: xdr.ExtensionPoint.fromXdrObject({ v: 0 }),
      contractId: null,
      type: xdr.ContractEventType.diagnostic,
      body: xdr.ContractEventBody.fromXdrObject({
        v: 0,
        v0: {
          topics: [xdr.ScVal.scvSymbol(topicSymbol).toXdrObject()],
          data: xdr.ScVal.scvString(dataStr).toXdrObject(),
        },
      }),
    }),
  });
  return ev.toXdr("base64");
}

function buildContractEventBase64(topicSymbol: string): string {
  const ev = new xdr.ContractEvent({
    ext: xdr.ExtensionPoint.fromXdrObject({ v: 0 }),
    contractId: null,
    type: xdr.ContractEventType.contract,
    body: xdr.ContractEventBody.fromXdrObject({
      v: 0,
      v0: {
        topics: [xdr.ScVal.scvSymbol(topicSymbol).toXdrObject()],
        data: xdr.ScVal.scvU32(42).toXdrObject(),
      },
    }),
  });
  return ev.toXdr("base64");
}

describe("normalizeTransactionResponse", () => {
  it("maps SUCCESS response and decodes real envelope & result XDR", () => {
    const normalized = normalizeTransactionResponse("testnet", VALID_HASH, {
      status: "SUCCESS",
      txHash: VALID_HASH,
      ledger: 1402911,
      createdAt: 1700000000,
      applicationOrder: 3,
      feeBump: false,
      envelopeXdr: buildSampleEnvelopeBase64(),
      resultXdr: buildSampleResultBase64(true),
    });

    expect(normalized.ok).toBe(true);
    expect(normalized.status).toBe("SUCCESS");
    expect(normalized.network).toBe("testnet");
    expect(normalized.summary.ledger).toBe(1402911);
    expect(normalized.summary.createdAt).toBe("2023-11-14T22:13:20.000Z");
    expect(normalized.summary.applicationOrder).toBe(3);
    expect(normalized.summary.fee).toBe("4500");
    expect(normalized.summary.feeBump).toBe(false);
    expect(normalized.summary.operationCount).toBe(1);
    expect(normalized.summary.resultCode).toBe("txSuccess");
    expect(normalized.diagnostics.available).toBe(false);
  });

  it("maps FAILED response without fabricating missing optional fields", () => {
    const normalized = normalizeTransactionResponse("mainnet", VALID_HASH, {
      status: "FAILED",
      txHash: VALID_HASH,
    });

    expect(normalized.status).toBe("FAILED");
    expect(normalized.summary.ledger).toBeUndefined();
    expect(normalized.summary.createdAt).toBeUndefined();
    expect(normalized.summary.fee).toBeUndefined();
    expect(normalized.summary.feeBump).toBeUndefined();
    expect(normalized.diagnostics.available).toBe(false);
    expect(normalized.diagnostics.events).toEqual([]);
  });

  it("maps NOT_FOUND to a valid inspection result with retention info", () => {
    const normalized = normalizeTransactionResponse("testnet", VALID_HASH, {
      status: "NOT_FOUND",
      txHash: VALID_HASH,
      oldestLedger: 1000,
      latestLedger: 2000,
    });

    expect(normalized.ok).toBe(true);
    expect(normalized.status).toBe("NOT_FOUND");
    expect(normalized.retention).toEqual({
      oldestLedger: 1000,
      latestLedger: 2000,
    });
  });

  it("maps unrecognized future status values to UNKNOWN instead of FAILED", () => {
    const normalized = normalizeTransactionResponse("testnet", VALID_HASH, {
      status: "PENDING_ARCHIVE",
      txHash: VALID_HASH,
    });

    expect(normalized.status).toBe("UNKNOWN");
    expect(normalized.rawStatus).toBe("PENDING_ARCHIVE");
  });

  it("preserves diagnostic event order and separates contract events from diagnostics", () => {
    const diag0 = buildDiagnosticEventBase64("fn_call", "first");
    const diag1 = buildDiagnosticEventBase64("fn_return", "second");
    const contractEv = buildContractEventBase64("transfer");

    const withDiag = normalizeTransactionResponse("testnet", VALID_HASH, {
      status: "SUCCESS",
      diagnosticEventsXdr: [diag0, diag1],
      events: {
        contractEventsXdr: [[contractEv]],
      },
    });

    expect(withDiag.diagnostics.available).toBe(true);
    expect(withDiag.diagnostics.events).toHaveLength(2);
    expect(withDiag.diagnostics.events[0].topics).toEqual(["fn_call"]);
    expect(withDiag.diagnostics.events[1].topics).toEqual(["fn_return"]);
    expect(withDiag.contractEvents).toHaveLength(1);
    expect(withDiag.contractEvents[0].sourceKind).toBe("contract");

    // When diagnosticEventsXdr is absent, contractEventsXdr must NOT flip diagnostics.available to true
    const withoutDiag = normalizeTransactionResponse("testnet", VALID_HASH, {
      status: "SUCCESS",
      events: {
        contractEventsXdr: [[contractEv]],
      },
    });
    expect(withoutDiag.diagnostics.available).toBe(false);
    expect(withoutDiag.contractEvents).toHaveLength(1);
  });

  it("retains raw XDR and records decodeError when diagnostic event XDR is malformed", () => {
    const malformedXdr = "not-valid-xdr";
    const normalized = normalizeTransactionResponse("testnet", VALID_HASH, {
      status: "FAILED",
      diagnosticEventsXdr: [malformedXdr],
    });

    expect(normalized.diagnostics.available).toBe(true);
    expect(normalized.diagnostics.rawXdr).toEqual([malformedXdr]);
    expect(normalized.diagnostics.events[0].decoded).toBe(false);
    expect(normalized.diagnostics.events[0].rawXdr).toBe(malformedXdr);
    expect(normalized.diagnostics.events[0].decodeError).toBeTruthy();
  });
});
