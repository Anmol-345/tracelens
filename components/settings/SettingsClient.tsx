"use client";

import { useSyncExternalStore } from "react";
import { ExternalLink, Sparkles, Trash2 } from "lucide-react";
import { AppShell } from "@/components/app-shell/AppShell";
import {
  clearSessionHistory,
  getServerHistorySnapshot,
  getSessionHistorySnapshot,
  subscribeSessionHistory,
} from "@/lib/history/session-history";

interface NetworkStatusInfo {
  id: "mainnet" | "testnet";
  label: string;
  rpcUrl: string;
  description: string;
}

const ALLOWLISTED_NETWORKS: readonly NetworkStatusInfo[] = [
  {
    id: "mainnet",
    label: "Stellar Mainnet",
    rpcUrl: "https://mainnet.sorobanrpc.com",
    description: "Stellar Public Network Soroban RPC",
  },
  {
    id: "testnet",
    label: "Stellar Testnet",
    rpcUrl: "https://soroban-testnet.stellar.org",
    description: "Stellar Testnet Soroban RPC",
  },
];

export function SettingsClient() {
  const historyEntries = useSyncExternalStore(
    subscribeSessionHistory,
    getSessionHistorySnapshot,
    getServerHistorySnapshot
  );
  const historyCount = historyEntries.length;

  function handleClearHistory() {
    clearSessionHistory();
  }

  return (
    <AppShell title="Settings" activeNav="settings">
      <main className="flex-1 p-gutter-lg sm:p-gutter-xl max-w-4xl w-full mx-auto flex flex-col gap-gutter-xl">
        <section className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-on-surface">
            Settings & Environment
          </h1>
          <p className="font-body text-body-md text-on-surface-secondary">
            Review allowlisted Soroban RPC endpoints and local session history.
          </p>
        </section>

        {/* Network Endpoints (Allowlisted, Read-only) */}
        <section className="bg-surface-card border border-outline rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Allowlisted network configuration
            </h2>
            <p className="font-body text-body-sm text-on-surface-secondary">
              TraceLens queries fixed, server-side allowlisted Soroban RPC
              endpoints in read-only mode. Custom RPC URLs are disabled by
              design.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {ALLOWLISTED_NETWORKS.map((net) => (
              <div
                key={net.id}
                className="bg-surface border border-outline rounded p-gutter-md flex flex-col gap-gutter-xs"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-label text-label-md text-on-surface">
                    {net.label}
                  </span>
                  <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-sm bg-surface-elevated text-on-surface-secondary border border-outline font-label text-label-sm">
                    {net.id === "testnet" ? "Default" : "Allowlisted"}
                  </span>
                </div>
                <span className="font-mono text-mono-xs text-on-surface-secondary break-all">
                  {net.rpcUrl}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* AI-powered insights (Coming soon) */}
        <section
          aria-labelledby="settings-ai-heading"
          className="bg-surface-card border border-outline rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-7 h-7 rounded-sm bg-primary-container border border-outline flex items-center justify-center text-primary shrink-0">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
              </span>
              <h2
                id="settings-ai-heading"
                className="font-headline text-headline-sm text-on-surface"
              >
                AI-powered insights
              </h2>
            </div>
            <span className="px-gutter-sm py-0.5 rounded-sm bg-primary-container text-on-primary-container border border-outline font-label text-label-sm shrink-0">
              Coming soon
            </span>
          </div>
          <p className="font-body text-body-sm text-on-surface-secondary text-pretty">
            We&apos;re working on AI-assisted explanations for Soroban
            transaction failures, execution behaviour, and diagnostic events.
            Until then, use TraceLens&apos;s deterministic analysis and
            diagnostic evidence for reliable debugging.
          </p>
        </section>

        {/* Session History */}
        <section className="bg-surface-card border border-outline rounded-md p-gutter-lg sm:p-gutter-xl flex flex-wrap items-center justify-between gap-gutter-lg">
          <div className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-headline-sm text-on-surface">
              Session history
            </h2>
            <p className="font-body text-body-sm text-on-surface-secondary">
              {historyCount} recent{" "}
              {historyCount === 1 ? "analysis" : "analyses"} stored in this
              browser tab&apos;s{" "}
              <code className="font-mono text-mono-xs text-on-surface">
                sessionStorage
              </code>{" "}
              (max 20, cleared when tab closes).
            </p>
          </div>
          <button
            type="button"
            onClick={handleClearHistory}
            disabled={historyCount === 0}
            className="inline-flex items-center gap-1.5 px-gutter-md py-gutter-sm rounded bg-error-container text-on-error-container border border-outline font-label text-label-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-opacity duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>Clear recent analyses</span>
          </button>
        </section>

        {/* Limitations & Official Documentation */}
        <section className="bg-surface-card border border-outline rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-on-surface">
            About TraceLens & RPC Limitations
          </h2>
          <p className="font-body text-body-sm text-on-surface-secondary text-pretty">
            TraceLens is a read-only Soroban transaction inspector built for
            Stellar smart-contract and dApp developers. It never connects
            wallets, stores private keys, persists transactions to a database,
            or submits transactions. Public Soroban RPC nodes retain a bounded
            ledger history and may omit diagnostic events; when data is absent,
            TraceLens explicitly states so rather than fabricating traces.
          </p>
          <div className="flex flex-wrap items-center gap-gutter-lg pt-gutter-xs">
            <a
              href="https://developers.stellar.org/docs/data/apis/rpc/api-reference/methods/getTransaction"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-gutter-xs font-label text-label-md text-on-primary-container hover:underline"
            >
              <span>Soroban RPC getTransaction Docs</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
            <a
              href="https://developers.stellar.org/docs/learn/fundamentals/contract-development/errors-and-debugging/debugging-errors"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-gutter-xs font-label text-label-md text-on-primary-container hover:underline"
            >
              <span>Soroban Debugging Errors</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>
        </section>
      </main>
    </AppShell>
  );
}
