import type { Network, TransactionStatus } from "@/types/transaction";

interface StatusBadgeProps {
  status: TransactionStatus;
  size?: "sm" | "md";
}

const STATUS_STYLE: Record<
  TransactionStatus,
  { container: string; dot: string; label: string }
> = {
  SUCCESS: {
    container: "bg-success-container text-on-success-container",
    dot: "bg-success",
    label: "SUCCESS",
  },
  FAILED: {
    container: "bg-error-container text-on-error-container",
    dot: "bg-error",
    label: "FAILED",
  },
  NOT_FOUND: {
    container: "bg-warning-container text-on-warning-container",
    dot: "bg-warning",
    label: "NOT FOUND",
  },
  UNKNOWN: {
    container: "bg-surface-elevated text-on-surface-secondary",
    dot: "bg-on-surface-muted",
    label: "UNKNOWN",
  },
};

export function StatusBadge({ status, size = "sm" }: StatusBadgeProps) {
  const style = STATUS_STYLE[status] ?? STATUS_STYLE.UNKNOWN;
  const padding = size === "md" ? "px-gutter-md py-1" : "px-gutter-sm py-0.5";

  return (
    <span
      role="status"
      data-testid="status-badge"
      className={`inline-flex items-center gap-1.5 ${padding} rounded-sm border border-outline ${style.container}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${style.dot}`}
        aria-hidden="true"
      />
      <span className="font-label text-label-sm whitespace-nowrap">
        {style.label}
      </span>
    </span>
  );
}

export function NetworkBadge({ network }: { network: Network }) {
  const isMainnet = network === "mainnet";
  return (
    <span
      role="status"
      className={`inline-flex items-center gap-1.5 px-gutter-sm py-0.5 rounded-sm border border-outline ${
        isMainnet
          ? "bg-primary-container text-on-primary-container"
          : "bg-warning-container text-on-warning-container"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${
          isMainnet ? "bg-primary" : "bg-warning"
        }`}
        aria-hidden="true"
      />
      <span className="font-label text-label-sm">
        {isMainnet ? "Mainnet" : "Testnet"}
      </span>
    </span>
  );
}
