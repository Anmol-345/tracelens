"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  ChevronRight,
  History,
  Loader2,
  Search,
  Terminal,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/app-shell/AppShell";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  clearSessionHistory,
  getServerHistorySnapshot,
  getSessionHistorySnapshot,
  subscribeSessionHistory,
} from "@/lib/history/session-history";
import { DEFAULT_NETWORK, isSupportedNetwork } from "@/lib/stellar/networks";
import { validateTransactionHash } from "@/lib/validation/transaction-hash";
import type { Network } from "@/types/transaction";

const TAB_NETWORK_KEY = "tracelens.selectedNetwork.v1";
const TAB_NETWORK_EVENT = "tracelens:selectedNetworkChange";

function subscribeSelectedNetwork(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(TAB_NETWORK_EVENT, onStoreChange);
  return () => window.removeEventListener(TAB_NETWORK_EVENT, onStoreChange);
}

function getSelectedNetworkSnapshot(): Network {
  if (typeof window === "undefined") return DEFAULT_NETWORK;
  try {
    const saved = window.sessionStorage.getItem(TAB_NETWORK_KEY);
    return isSupportedNetwork(saved) ? saved : DEFAULT_NETWORK;
  } catch {
    return DEFAULT_NETWORK;
  }
}

function getServerNetworkSnapshot(): Network {
  return DEFAULT_NETWORK;
}

function formatShortHash(hash: string): string {
  return `${hash.slice(0, 10)}...${hash.slice(-10)}`;
}

function formatRelativeTime(iso: string): string {
  const timestamp = new Date(iso).getTime();
  if (Number.isNaN(timestamp)) return iso;
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return new Date(timestamp).toISOString().slice(0, 10);
}

interface DashboardClientProps {
  pageTitle?: string;
  activeNav?: "dashboard" | "inspector";
  heading?: string;
  subheading?: string;
}

export function DashboardClient({
  pageTitle = "Dashboard",
  activeNav = "dashboard",
  heading = "Transaction Inspector",
  subheading = "Understand what happened inside your Soroban transactions.",
}: DashboardClientProps) {
  const router = useRouter();
  const network = useSyncExternalStore(
    subscribeSelectedNetwork,
    getSelectedNetworkSnapshot,
    getServerNetworkSnapshot
  );
  const history = useSyncExternalStore(
    subscribeSessionHistory,
    getSessionHistorySnapshot,
    getServerHistorySnapshot
  );
  const [hashInput, setHashInput] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleSelectNetwork(next: Network) {
    try {
      window.sessionStorage.setItem(TAB_NETWORK_KEY, next);
      window.dispatchEvent(new Event(TAB_NETWORK_EVENT));
    } catch {
      // Ignore sessionStorage write errors
    }
  }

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

  function handleClearHistory() {
    clearSessionHistory();
  }

  return (
    <AppShell title={pageTitle} activeNav={activeNav} networkBadge={network}>
      <main className="flex-1 p-gutter-lg sm:p-gutter-xl max-w-5xl w-full mx-auto flex flex-col gap-section">
        {/* Page Title */}
        <section className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-on-surface">
            {heading}
          </h1>
          <p className="font-body text-body-md text-on-surface-secondary">
            {subheading}
          </p>
        </section>

        {/* Primary Search Panel */}
        <section
          aria-labelledby="search-panel-label"
          className="bg-surface-card border border-outline rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg"
        >
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <label
                id="search-panel-label"
                htmlFor="tx-hash-input"
                className="font-label text-label-lg text-on-surface"
              >
                Transaction hash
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
                      onClick={() => handleSelectNetwork(item.id)}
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
                    setHashInput(e.target.value);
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
                <span>
                  {isSubmitting ? "Inspecting..." : "Analyze transaction"}
                </span>
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-xs">
              <p
                id="hash-helper-text"
                className="font-body text-body-sm text-on-surface-secondary"
              >
                Reads public Stellar Soroban RPC data (
                <code className="font-mono text-mono-xs text-on-surface">
                  getTransaction
                </code>
                ). No wallet connection or signing required.
              </p>
            </div>

            {validationError && (
              <p
                role="alert"
                className="font-body text-body-sm text-on-error-container bg-error-container border border-outline rounded-sm px-gutter-md py-gutter-sm"
              >
                {validationError}
              </p>
            )}
          </div>
        </section>

        {/* Recent Analyses (Session-only) */}
        <section id="recent-analyses" className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <h2 className="font-headline text-headline-sm text-on-surface">
                Recent analyses
              </h2>
              <span className="font-label text-label-sm text-on-surface-secondary px-gutter-sm py-0.5 rounded-sm bg-surface-card border border-outline">
                Session-only
              </span>
            </div>

            {history.length > 0 && (
              <button
                type="button"
                onClick={handleClearHistory}
                className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface-secondary hover:text-on-error-container transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm px-1"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear history</span>
              </button>
            )}
          </div>

          {history.length > 0 ? (
            <div className="bg-surface-card border border-outline rounded-md overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline bg-surface-sidebar">
                      <th className="py-gutter-md px-gutter-lg font-label text-label-md text-on-surface-secondary">
                        Transaction hash
                      </th>
                      <th className="py-gutter-md px-gutter-lg font-label text-label-md text-on-surface-secondary">
                        Network
                      </th>
                      <th className="py-gutter-md px-gutter-lg font-label text-label-md text-on-surface-secondary">
                        Status
                      </th>
                      <th className="py-gutter-md px-gutter-lg font-label text-label-md text-on-surface-secondary">
                        Summary
                      </th>
                      <th className="py-gutter-md px-gutter-lg font-label text-label-md text-on-surface-secondary">
                        Inspected
                      </th>
                      <th className="py-gutter-md px-gutter-lg font-label text-label-md text-on-surface-secondary text-right">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {history.map((entry) => (
                      <tr
                        key={`${entry.network}-${entry.hash}`}
                        className="hover:bg-surface-elevated transition-colors duration-state-change"
                      >
                        <td className="py-gutter-md px-gutter-lg font-mono text-mono-sm text-on-surface">
                          <Link
                            href={`/transactions/${entry.network}/${entry.hash}`}
                            className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
                          >
                            {formatShortHash(entry.hash)}
                          </Link>
                        </td>
                        <td className="py-gutter-md px-gutter-lg font-label text-label-md text-on-surface-secondary capitalize">
                          {entry.network}
                        </td>
                        <td className="py-gutter-md px-gutter-lg">
                          <StatusBadge status={entry.status} />
                        </td>
                        <td className="py-gutter-md px-gutter-lg font-mono text-mono-xs text-on-surface-secondary">
                          {entry.label}
                        </td>
                        <td className="py-gutter-md px-gutter-lg font-body text-body-sm text-on-surface-secondary tabular-nums">
                          {formatRelativeTime(entry.inspectedAt)}
                        </td>
                        <td className="py-gutter-md px-gutter-lg text-right">
                          <Link
                            href={`/transactions/${entry.network}/${entry.hash}`}
                            aria-label={`Open transaction ${entry.hash}`}
                            className="inline-flex items-center justify-center w-7 h-7 rounded-sm bg-surface-elevated border border-outline text-on-surface-secondary hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="bg-surface-card border border-outline rounded-md p-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
              <span className="w-9 h-9 rounded bg-surface-elevated border border-outline flex items-center justify-center text-on-surface-secondary">
                <History className="w-4 h-4" aria-hidden="true" />
              </span>
              <p className="font-headline text-headline-sm text-on-surface">
                No recent analyses in this session
              </p>
              <p className="font-body text-body-sm text-on-surface-secondary max-w-md">
                Paste a Soroban transaction hash above to inspect its execution
                status, decoded XDR, and any diagnostic events returned by the
                RPC node. History is kept in this browser tab session only (up
                to 20 entries).
              </p>
            </div>
          )}
        </section>

        {/* Compact First-Time-Use Section */}
        <section className="bg-surface-card border border-outline rounded-md p-gutter-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-lg">
          <div className="flex items-start gap-gutter-md">
            <span className="w-8 h-8 rounded-sm bg-primary-container border border-outline flex items-center justify-center text-primary shrink-0 mt-0.5">
              <Terminal className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <h2 className="font-headline text-headline-sm text-on-surface">
                What TraceLens inspects — and RPC limitations
              </h2>
              <p className="font-body text-body-sm text-on-surface-secondary max-w-2xl text-pretty">
                TraceLens queries{" "}
                <code className="font-mono text-mono-xs text-on-surface">
                  getTransaction
                </code>{" "}
                on Stellar Mainnet or Testnet, decodes supported envelope/result/meta
                XDR, and surfaces diagnostic events when provided. Public RPC
                nodes enforce bounded ledger retention and may omit diagnostic
                events; unavailable fields are never synthesized.
              </p>
            </div>
          </div>
          <Link
            href="/error-reference"
            className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-surface-elevated border border-outline text-on-surface hover:border-primary transition-colors duration-state-change shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <span className="font-label text-label-md">
              Browse Error Reference
            </span>
            <ChevronRight
              className="w-4 h-4 text-on-surface-secondary"
              aria-hidden="true"
            />
          </Link>
        </section>
      </main>
    </AppShell>
  );
}
