"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Binary,
  BookOpen,
  History,
  ScanSearch,
  Server,
  Terminal,
} from "lucide-react";
import { AppShell } from "@/components/app-shell/AppShell";
import { TransactionSearchForm } from "@/components/transaction/TransactionSearchForm";
import { NetworkBadge, StatusBadge } from "@/components/ui/StatusBadge";
import {
  getServerHistorySnapshot,
  getSessionHistorySnapshot,
  subscribeSessionHistory,
} from "@/lib/history/session-history";
import { NETWORK_CONFIGS } from "@/lib/stellar/networks";
import {
  getSelectedNetworkSnapshot,
  getServerNetworkSnapshot,
  setSelectedNetwork,
  subscribeSelectedNetwork,
} from "@/lib/stellar/tab-network";

const PREVIEW_LIMIT = 5;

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

export function DashboardClient() {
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

  const previewEntries = useMemo(
    () => history.slice(0, PREVIEW_LIMIT),
    [history]
  );

  const statusCounts = useMemo(() => {
    let success = 0;
    let failed = 0;
    let notFound = 0;
    let unknown = 0;
    for (const entry of history) {
      if (entry.status === "SUCCESS") success += 1;
      else if (entry.status === "FAILED") failed += 1;
      else if (entry.status === "NOT_FOUND") notFound += 1;
      else unknown += 1;
    }
    return {
      total: history.length,
      success,
      failed,
      notFound,
      unknown,
    };
  }, [history]);

  return (
    <AppShell title="Dashboard" activeNav="dashboard" networkBadge={network}>
      <main
        data-testid="dashboard-page"
        className="flex-1 p-gutter-lg sm:p-gutter-xl max-w-5xl w-full mx-auto flex flex-col gap-section"
      >
        {/* Welcome / Overview Header */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h1 className="font-headline text-headline-lg text-on-surface">
              TraceLens Overview
            </h1>
            <p className="font-body text-body-md text-on-surface-secondary">
              Read-only Soroban transaction inspector for Stellar Mainnet and
              Testnet.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
            <Link
              href="/transactions"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-surface-elevated border border-outline font-label text-label-md text-on-surface hover:border-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <ScanSearch className="w-4 h-4 text-primary" aria-hidden="true" />
              <span>Transaction Inspector</span>
            </Link>
            <Link
              href="/history"
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-surface-card border border-outline font-label text-label-md text-on-surface-secondary hover:text-on-surface hover:border-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <History className="w-4 h-4" aria-hidden="true" />
              <span>Recent Analyses</span>
            </Link>
          </div>
        </section>

        {/* Quick Transaction Inspection */}
        <section
          aria-labelledby="search-panel-label"
          className="bg-surface-card border border-outline rounded-md p-gutter-lg sm:p-gutter-xl"
        >
          <TransactionSearchForm
            network={network}
            onSelectNetwork={setSelectedNetwork}
            hashInput={hashInput}
            onHashInputChange={setHashInput}
            label="Quick transaction inspection"
            buttonLabel="Inspect transaction"
          />
        </section>

        {/* Network Availability Configuration & Session Status Summary */}
        <section
          aria-label="Configured networks and session summary"
          className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg"
        >
          {/* Allowlisted RPC Endpoints */}
          <div className="bg-surface-card border border-outline rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <div className="flex items-center gap-gutter-sm">
                <Server className="w-4 h-4 text-primary" aria-hidden="true" />
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Configured RPC networks
                </h2>
              </div>
              <span className="font-label text-label-sm text-on-surface-secondary px-gutter-sm py-0.5 rounded-sm bg-surface border border-outline">
                Allowlisted
              </span>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              {(["mainnet", "testnet"] as const).map((netId) => {
                const cfg = NETWORK_CONFIGS[netId];
                const isSelected = network === netId;
                return (
                  <div
                    key={netId}
                    className="bg-surface border border-outline rounded p-gutter-md flex flex-col gap-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                      <div className="flex items-center gap-gutter-sm">
                        <NetworkBadge network={netId} />
                        <span className="font-label text-label-md text-on-surface">
                          {cfg.description}
                        </span>
                      </div>
                      <span className="font-label text-label-sm text-on-surface-secondary">
                        {isSelected ? "Active selection" : "Available"}
                      </span>
                    </div>
                    <span className="font-mono text-mono-xs text-on-surface-muted break-all">
                      {cfg.rpcUrl}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Session Status Summary */}
          <div className="bg-surface-card border border-outline rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-headline-sm text-on-surface">
                Session inspection summary
              </h2>
              <span className="font-label text-label-sm text-on-surface-secondary px-gutter-sm py-0.5 rounded-sm bg-surface border border-outline">
                Current tab
              </span>
            </div>

            {statusCounts.total > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-gutter-sm">
                <div className="bg-surface border border-outline rounded p-gutter-md flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-surface-secondary">
                    Inspected
                  </span>
                  <span className="font-mono text-headline-md text-on-surface tabular-nums">
                    {statusCounts.total}
                  </span>
                </div>
                <div className="bg-surface border border-outline rounded p-gutter-md flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-success-container">
                    SUCCESS
                  </span>
                  <span className="font-mono text-headline-md text-on-surface tabular-nums">
                    {statusCounts.success}
                  </span>
                </div>
                <div className="bg-surface border border-outline rounded p-gutter-md flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-error-container">
                    FAILED
                  </span>
                  <span className="font-mono text-headline-md text-on-surface tabular-nums">
                    {statusCounts.failed}
                  </span>
                </div>
                <div className="bg-surface border border-outline rounded p-gutter-md flex flex-col gap-1">
                  <span className="font-label text-label-sm text-on-warning-container">
                    NOT FOUND
                  </span>
                  <span className="font-mono text-headline-md text-on-surface tabular-nums">
                    {statusCounts.notFound}
                  </span>
                </div>
              </div>
            ) : (
              <div className="bg-surface border border-outline rounded p-gutter-lg flex flex-col gap-1">
                <span className="font-label text-label-md text-on-surface">
                  No inspections recorded in this session yet
                </span>
                <p className="font-body text-body-sm text-on-surface-secondary">
                  Summary counts appear automatically from actual RPC responses
                  you inspect in this browser tab.
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline">
              <span className="font-body text-body-sm text-on-surface-secondary">
                Stored in browser <code className="font-mono text-mono-xs text-on-surface">sessionStorage</code> only (max 20)
              </span>
              <Link
                href="/history"
                className="inline-flex items-center gap-1 font-label text-label-md text-on-primary-container hover:underline"
              >
                <span>Open Recent Analyses</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* Recent Analyses Preview (Latest 5) */}
        <section
          id="recent-analyses"
          aria-labelledby="recent-preview-heading"
          className="flex flex-col gap-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <h2
                id="recent-preview-heading"
                className="font-headline text-headline-sm text-on-surface"
              >
                Recent analyses preview
              </h2>
              <span className="font-label text-label-sm text-on-surface-secondary px-gutter-sm py-0.5 rounded-sm bg-surface-card border border-outline">
                Latest {PREVIEW_LIMIT} · Session-only
              </span>
            </div>

            <Link
              href="/history"
              className="inline-flex items-center gap-1 font-label text-label-md text-on-primary-container hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
            >
              <span>
                {history.length > 0
                  ? `View all (${history.length})`
                  : "View Recent Analyses"}
              </span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>

          {previewEntries.length > 0 ? (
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
                    {previewEntries.map((entry) => (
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
                        <td className="py-gutter-md px-gutter-lg">
                          <NetworkBadge network={entry.network} />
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
                Use the quick inspection input above or open the dedicated
                Transaction Inspector to inspect a Stellar Mainnet or Testnet
                transaction.
              </p>
              <Link
                href="/transactions"
                className="mt-gutter-xs inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-surface-elevated border border-outline font-label text-label-md text-on-surface hover:border-primary transition-colors duration-state-change"
              >
                <ScanSearch className="w-4 h-4 text-primary" aria-hidden="true" />
                <span>Go to Transaction Inspector</span>
              </Link>
            </div>
          )}
        </section>

        {/* Quick Tools & Limitations */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          <Link
            href="/error-reference"
            className="bg-surface-card border border-outline rounded-md p-gutter-lg flex items-start gap-gutter-md hover:border-primary transition-colors duration-state-change"
          >
            <span className="w-8 h-8 rounded-sm bg-primary-container border border-outline flex items-center justify-center text-primary shrink-0">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-headline text-headline-sm text-on-surface">
                Soroban Error Reference
              </span>
              <span className="font-body text-body-sm text-on-surface-secondary">
                Browse curated Soroban host, storage, auth, and Wasm VM error
                codes and troubleshooting checks.
              </span>
            </div>
          </Link>

          <Link
            href="/xdr-explorer"
            className="bg-surface-card border border-outline rounded-md p-gutter-lg flex items-start gap-gutter-md hover:border-primary transition-colors duration-state-change"
          >
            <span className="w-8 h-8 rounded-sm bg-surface-elevated border border-outline flex items-center justify-center text-on-surface-secondary shrink-0">
              <Binary className="w-4 h-4" aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-gutter-xs">
              <span className="font-headline text-headline-sm text-on-surface">
                Standalone XDR Explorer
              </span>
              <span className="font-body text-body-sm text-on-surface-secondary">
                Decode raw base64 TransactionResult, TransactionEnvelope,
                TransactionMeta, DiagnosticEvent, or ScVal payloads.
              </span>
            </div>
          </Link>
        </section>

        <section className="bg-surface-card border border-outline rounded-md p-gutter-lg flex items-start gap-gutter-md">
          <span className="w-8 h-8 rounded-sm bg-surface-elevated border border-outline flex items-center justify-center text-on-surface-secondary shrink-0 mt-0.5">
            <Terminal className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-on-surface">
              RPC retention & diagnostic boundaries
            </h2>
            <p className="font-body text-body-sm text-on-surface-secondary text-pretty">
              TraceLens queries{" "}
              <code className="font-mono text-mono-xs text-on-surface">
                getTransaction
              </code>{" "}
              only. Public RPC nodes retain a bounded ledger window and may omit{" "}
              <code className="font-mono text-mono-xs text-on-surface">
                diagnosticEventsXdr
              </code>
              ; unavailable fields are always reported honestly.
            </p>
          </div>
        </section>
      </main>
    </AppShell>
  );
}
