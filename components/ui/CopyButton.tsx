"use client";

import { useState } from "react";
import { Check, Copy, AlertCircle } from "lucide-react";

interface CopyButtonProps {
  value: string;
  label?: string;
  ariaLabel?: string;
  compact?: boolean;
  className?: string;
}

export function CopyButton({
  value,
  label,
  ariaLabel = "Copy to clipboard",
  compact = false,
  className = "",
}: CopyButtonProps) {
  const [state, setState] = useState<"idle" | "copied" | "error">("idle");

  async function handleCopy() {
    try {
      if (!navigator.clipboard) {
        throw new Error("Clipboard unavailable");
      }
      await navigator.clipboard.writeText(value);
      setState("copied");
      window.setTimeout(() => setState("idle"), 1500);
    } catch {
      setState("error");
      window.setTimeout(() => setState("idle"), 1800);
    }
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={ariaLabel}
      className={`inline-flex items-center justify-center gap-1.5 rounded-sm bg-surface-card border border-outline text-on-surface-secondary hover:text-on-surface hover:bg-surface-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary transition-colors duration-state-change ease-state-change ${
        compact ? "w-7 h-7" : "px-gutter-sm py-1"
      } ${className}`}
    >
      {state === "copied" ? (
        <Check className="w-3.5 h-3.5 text-success shrink-0" aria-hidden="true" />
      ) : state === "error" ? (
        <AlertCircle
          className="w-3.5 h-3.5 text-error shrink-0"
          aria-hidden="true"
        />
      ) : (
        <Copy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      )}
      {!compact && (
        <span className="font-label text-label-sm">
          {state === "copied"
            ? "Copied"
            : state === "error"
              ? "Copy failed"
              : label ?? "Copy"}
        </span>
      )}
    </button>
  );
}
