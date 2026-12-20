"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Search } from "lucide-react";
import { validateTransactionHash } from "@/lib/validation/transaction-hash";
import type { Network } from "@/types/transaction";

interface TransactionSearchFormProps {
  network: Network;
  onSelectNetwork: (network: Network) => void;
  hashInput: string;
  onHashInputChange: (value: string) => void;
  buttonLabel?: string;
  label?: string;
  helperText?: string;
}

export function TransactionSearchForm({
  network,
  onSelectNetwork,
  hashInput,
  onHashInputChange,
  buttonLabel = "Analyze transaction",
  label = "Transaction hash",
  helperText,
}: TransactionSearchFormProps) {
  const router = useRouter();
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (isSubmitting) return;

    const check = validateTransactionHash(hashInput);
    if (!check.valid) {
      setValidationError(check.error);
      return;
    }

    setValidationError(null);
    setIsSubmitting(true);
    router.push(`/transactions/${network}/${check.hash}`);
  }

  return (
    <div className="flex flex-col gap-gutter-sm">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <label
          id="search-panel-label"
          htmlFor="tx-hash-input"
          className="font-label text-label-lg text-on-surface"
        >
          {label}
        </label>

        {/* Network Selector */}
        <div
          role="radiogroup"
          aria-label="Stellar network"
          className="inline-flex items-center gap-gutter-xs p-1 rounded bg-surface border border-outline"
        >
          {(
            [
              { id: "mainnet", label: "Mainnet" },
              { id: "testnet", label: "Testnet" },
            ] as const
          ).map((item) => {
            const active = network === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onSelectNetwork(item.id)}
                className={`px-gutter-md py-1 rounded-sm font-label text-label-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active
                    ? "bg-surface-elevated text-on-surface border border-outline"
                    : "text-on-surface-secondary hover:text-on-surface border border-transparent"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-md"
      >
        <div className="flex-1 relative">
          <input
            id="tx-hash-input"
            type="text"
            value={hashInput}
            onChange={(e) => {
              onHashInputChange(e.target.value);
              if (validationError) setValidationError(null);
            }}
            spellCheck={false}
            autoComplete="off"
            placeholder="Paste a 64-character Stellar transaction hash..."
            aria-describedby="hash-helper-text"
            aria-invalid={validationError ? "true" : undefined}
            className="w-full px-gutter-md py-2.5 rounded bg-surface border border-outline font-mono text-mono-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none transition-colors duration-state-change"
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-opacity duration-state-change shrink-0"
        >
          {isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
          ) : (
            <Search className="w-4 h-4" aria-hidden="true" />
          )}
          <span>{isSubmitting ? "Inspecting..." : buttonLabel}</span>
        </button>
      </form>

      <p
        id="hash-helper-text"
        className="font-body text-body-sm text-on-surface-secondary"
      >
        {helperText ?? (
          <>
            Reads public Stellar Soroban RPC data (
            <code className="font-mono text-mono-xs text-on-surface">
              getTransaction
            </code>
            ). No wallet connection or signing required.
          </>
        )}
      </p>

      {validationError && (
        <p
          role="alert"
          className="font-body text-body-sm text-on-error-container bg-error-container border border-outline rounded-sm px-gutter-md py-gutter-sm"
        >
          {validationError}
        </p>
      )}
    </div>
  );
}
