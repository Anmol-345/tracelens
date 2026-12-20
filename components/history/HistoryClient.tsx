"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowUpRight, History, ScanSearch, Trash2 } from "lucide-react";
import { AppShell } from "@/components/app-shell/AppShell";
import { CopyButton } from "@/components/ui/CopyButton";
import { NetworkBadge, StatusBadge } from "@/components/ui/StatusBadge";
import {
  MAX_HISTORY_ENTRIES,
  clearSessionHistory,
  getServerHistorySnapshot,
  getSessionHistorySnapshot,
  subscribeSessionHistory,
} from "@/lib/history/session-history";

function formatShortHash(hash: string): string {
  return `${hash.slice(0, 10)}...${hash.slice(-10)}`;
}

function formatTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toISOString().replace("T", " ").slice(0, 19) + "Z";
}

export function HistoryClient() {
  const history = useSyncExternalStore(
    subscribeSessionHistory,
    getSessionHistorySnapshot,
    getServerHistorySnapshot
  );

  function handleClearHistory() {
    clearSessionHistory();
  }

  return (
    <AppShell title="Recent Analyses" activeNav="history">
      <main
        data-testid="history-page"
        className="flex-1 p-gutter-lg sm:p-gutter-xl max-w-6xl w-full mx-auto flex flex-col gap-gutter-xl"
      >
        {/* Header */}
        <section className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <h1 className="font-headline text-headline-lg text-on-surface">
                Recent Analyses
              </h1>
              <span className="font-label text-label-sm text-on-surface-secondary px-gutter-sm py-0.5 rounded-sm bg-surface-card border border-outline">
                Session-only · {history.length} / {MAX_HISTORY_ENTRIES}
              </span>
            </div>
            <p className="font-body text-body-md text-on-surface-secondary">
              Inspect or reopen recent lookups from this browser tab&apos;s{" "}
              <code className="font-mono text-mono-xs text-on-surface">
                sessionStorage
              </code>
              . Cleared automatically when the tab closes.
            </p>
          </div>

          {history.length > 0 && (
            <button
              type="button"
              onClick={handleClearHistory}
              className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-sm rounded bg-error-container text-on-error-container border border-outline font-label text-label-md hover:opacity-90 transition-opacity duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Clear history</span>
            </button>
          )}
        </section>

        {/* History List / Empty State */}
        {history.length > 0 ? (
          <section
            aria-label="Session analysis history"
            className="bg-surface-card border border-outline rounded-md overflow-hidden"
          >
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
                      Inspected at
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
                      <td className="py-gutter-md px-gutter-lg">
                        <div className="flex items-center gap-gutter-xs">
                          <Link
                            href={`/transactions/${entry.network}/${entry.hash}`}
                            title={entry.hash}
                            className="font-mono text-mono-sm text-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm whitespace-nowrap"
                          >
                            {formatShortHash(entry.hash)}
                          </Link>
                          <CopyButton
                            value={entry.hash}
                            compact
                            ariaLabel={`Copy hash ${entry.hash}`}
                          />
                        </div>
                      </td>
                      <td className="py-gutter-md px-gutter-lg">
                        <NetworkBadge network={entry.network} />
                      </td>
                      <td className="py-gutter-md px-gutter-lg">
                        <StatusBadge status={entry.status} />
                      </td>
                      <td className="py-gutter-md px-gutter-lg font-mono text-mono-xs text-on-surface-secondary whitespace-nowrap">
                        {entry.label}
                      </td>
                      <td className="py-gutter-md px-gutter-lg font-mono text-mono-xs text-on-surface-secondary tabular-nums whitespace-nowrap">
                        {formatTimestamp(entry.inspectedAt)}
                      </td>
                      <td className="py-gutter-md px-gutter-lg text-right">
                        <Link
                          href={`/transactions/${entry.network}/${entry.hash}`}
                          aria-label={`Open analysis for ${entry.hash}`}
                          className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm bg-surface-elevated border border-outline font-label text-label-sm text-on-surface hover:border-primary transition-colors duration-state-change whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <span>Open analysis</span>
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : (
          <section className="bg-surface-card border border-outline rounded-md p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
            <span className="w-10 h-10 rounded bg-surface-elevated border border-outline flex items-center justify-center text-on-surface-secondary">
              <History className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-gutter-xs max-w-md">
              <h2 className="font-headline text-headline-sm text-on-surface">
                No recent analyses in this session
              </h2>
              <p className="font-body text-body-sm text-on-surface-secondary">
                Inspect a Stellar Mainnet or Testnet transaction to see it
                listed here. Only minimal lookup summaries (network, hash,
                timestamp, status, and label) are kept in{" "}
                <code className="font-mono text-mono-xs text-on-surface">
                  sessionStorage
                </code>
                .
              </p>
            </div>
            <Link
              href="/transactions"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-primary text-on-primary font-label text-label-md hover:opacity-90 transition-opacity duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ScanSearch className="w-4 h-4" aria-hidden="true" />
              <span>Open Transaction Inspector</span>
            </Link>
          </section>
        )}
      </main>
    </AppShell>
  );
}
