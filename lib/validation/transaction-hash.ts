export type HashValidationResult =
  | {
      valid: true;
      hash: string;
    }
  | {
      valid: false;
      error: string;
    };

const HEX_64_REGEX = /^[0-9a-fA-F]{64}$/;

/**
 * Validates a Stellar transaction hash.
 * Trims surrounding whitespace and requires an exact 64-character hexadecimal string.
 * Rejects strkeys (G..., C..., M..., S...), URLs, base64 strings, and malformed lengths
 * without mutating an invalid value into a different hash.
 */
export function validateTransactionHash(input: unknown): HashValidationResult {
  if (typeof input !== "string") {
    return {
      valid: false,
      error: "Enter a 64-character hexadecimal Stellar transaction hash.",
    };
  }

  const trimmed = input.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: "Transaction hash is required.",
    };
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return {
      valid: false,
      error:
        "URLs are not accepted. Paste a 64-character hexadecimal transaction hash.",
    };
  }

  if (/^[GCMS][A-Z2-7]{55}$/.test(trimmed)) {
    return {
      valid: false,
      error:
        "That looks like a Stellar address or key (strkey), not a 64-character hexadecimal transaction hash.",
    };
  }

  if (!HEX_64_REGEX.test(trimmed)) {
    return {
      valid: false,
      error:
        "Enter a valid 64-character hexadecimal Stellar transaction hash (0-9, a-f).",
    };
  }

  return {
    valid: true,
    hash: trimmed.toLowerCase(),
  };
}
