import { describe, expect, it } from "vitest";
import { validateTransactionHash } from "@/lib/validation/transaction-hash";

describe("validateTransactionHash", () => {
  it("accepts a valid 64-character lowercase hex hash", () => {
    const hash =
      "8f4a9c31b2d40e881a5c7f902b6d44e119a8c3f705b2d19e4a7c8b027e1921e7";
    const result = validateTransactionHash(hash);
    expect(result).toEqual({ valid: true, hash });
  });

  it("accepts uppercase hex and trims surrounding whitespace", () => {
    const hash =
      "  8F4A9C31B2D40E881A5C7F902B6D44E119A8C3F705B2D19E4A7C8B027E1921E7 \n";
    const result = validateTransactionHash(hash);
    expect(result).toEqual({
      valid: true,
      hash: "8f4a9c31b2d40e881a5c7f902b6d44e119a8c3f705b2d19e4a7c8b027e1921e7",
    });
  });

  it("rejects empty, short, long, and non-hex strings", () => {
    expect(validateTransactionHash("").valid).toBe(false);
    expect(validateTransactionHash("   ").valid).toBe(false);
    expect(validateTransactionHash("abcd").valid).toBe(false);
    expect(validateTransactionHash("a".repeat(63)).valid).toBe(false);
    expect(validateTransactionHash("a".repeat(65)).valid).toBe(false);
    expect(validateTransactionHash("z".repeat(64)).valid).toBe(false);
  });

  it("rejects Stellar account IDs, contract IDs, and arbitrary URLs", () => {
    const accountId =
      "GAAZI4TCR3TY5OJHCTJC2A4QSY6CJWJH5IAJTGKIN2ER7LBNVKOCCWN7";
    const contractId =
      "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";
    expect(validateTransactionHash(accountId).valid).toBe(false);
    expect(validateTransactionHash(contractId).valid).toBe(false);
    expect(
      validateTransactionHash("https://mainnet.sorobanrpc.com/tx/123").valid
    ).toBe(false);
  });
});
