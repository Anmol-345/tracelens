"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  FileText,
  Info,
  RefreshCw,
  SearchX,
} from "lucide-react";
import { AppShell } from "@/components/app-shell/AppShell";
import { ExecutionTracePanel } from "@/components/diagnostics/ExecutionTracePanel";
import { RawDataPanel } from "@/components/raw-data/RawDataPanel";
import { GuidanceAndAiPanel } from "@/components/transaction/GuidanceAndAiPanel";
import { CopyButton } from "@/components/ui/CopyButton";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { recordTransactionInSessionHistory } from "@/lib/history/session-history";
import { isSupportedNetwork } from "@/lib/stellar/networks";
import { validateTransactionHash } from "@/lib/validation/transaction-hash";
import type {
  Network,
  TransactionInspectResponse,
  TransactionInspectSuccess,
} from "@/types/transaction";

interface TransactionAnalysisClientProps {
  initialNetwork: string;
  initialHash: string;
}

type AnalysisTab = "overview" | "trace" | "raw" | "guidance";

function buildDebugReportMarkdown(tx: TransactionInspectSuccess): string {
  const lines = [
    `# TraceLens Transaction Report`,
    ``,
    `- **Network:** ${tx.network}`,
    `- **Hash:** \`${tx.hash}\``,
    `- **Status:** ${tx.status}${tx.rawStatus ? ` (${tx.rawStatus})` : ""}`,
    `- **Ledger:** ${tx.summary.ledger ?? "Not returned"}`,
    `- **Created At:** ${tx.summary.createdAt ?? "Not returned"}`,
    `- **Application Order:** ${tx.summary.applicationOrder ?? "Not returned"}`,
    `- **Fee Charged:** ${tx.summary.fee ? `${tx.summary.fee} stroops` : "Not returned"}`,
    `- **Fee Bump:** ${tx.summary.feeBump !== undefined ? String(tx.summary.feeBump) : "Not returned"}`,
    `- **Result Code:** ${tx.summary.resultCode ?? "Not returned"}`,
    `- **Diagnostic Events:** ${tx.diagnostics.available ? `${tx.diagnostics.events.length} event(s)` : "Not provided by this RPC response"}`,
    ``,
    `## Deterministic Guidance (${tx.guidance.category})`,
    `${tx.guidance.interpretation}`,
  ];
  return lines.join("\n");
}

function formatShortHash(val: string): string {
  if (val.length <= 18) return val;
  return `${val.slice(0, 8)}...${val.slice(-8)}`;
}

export function TransactionAnalysisClient({
  initialNetwork,
  initialHash,
}: TransactionAnalysisClientProps) {
  const validNetwork = isSupportedNetwork(initialNetwork)
    ? (initialNetwork as Network)
    : null;
  const hashValidation = useMemo(
    () => validateTransactionHash(initialHash),
    [initialHash]
  );

  const [activeTab, setActiveTab] = useState<AnalysisTab>("overview");
  const [loading, setLoading] = useState<boolean>(
    Boolean(validNetwork && hashValidation.valid)
  );
  const [result, setResult] = useState<TransactionInspectResponse | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [reportCopied, setReportCopied] = useState(false);

  const runInspect = useCallback(
    async (network: Network, hash: string, signal?: { cancelled: boolean }) => {
      try {
        const res = await fetch("/api/transactions/inspect", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ network, hash }),
        });
        const data = (await res.json()) as TransactionInspectResponse;
        if (signal?.cancelled) return;
        setResult(data);
        setNetworkError(null);
        if (data.ok) {
          recordTransactionInSessionHistory(data);
        }
      } catch {
        if (signal?.cancelled) return;
        setNetworkError(
          "Could not reach TraceLens API. Check your network connection and retry."
        );
      } finally {
        if (!signal?.cancelled) {
          setLoading(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    if (!validNetwork || !hashValidation.valid) return;
    let cancelled = false;

    fetch("/api/transactions/inspect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        network: validNetwork,
        hash: hashValidation.hash,
      }),
    })
      .then((res) => res.json() as Promise<TransactionInspectResponse>)
      .then((data) => {
        if (cancelled) return;
        setResult(data);
        setNetworkError(null);
        if (data.ok) {
          recordTransactionInSessionHistory(data);
        }
      })
      .catch(() => {
        if (cancelled) return;
        setNetworkError(
          "Could not reach TraceLens API. Check your network connection and retry."
        );
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [hashValidation, validNetwork]);

  function handleRetry() {
    if (!validNetwork || !hashValidation.valid) return;
    setLoading(true);
    setNetworkError(null);
    void runInspect(validNetwork, hashValidation.hash);
  }

  async function handleCopyReport(tx: TransactionInspectSuccess) {
    try {
      await navigator.clipboard.writeText(buildDebugReportMarkdown(tx));
      setReportCopied(true);
      window.setTimeout(() => setReportCopied(false), 1600);
    } catch {
      // Ignore clipboard permission errors
    }
  }

  // Invalid network or hash in URL
  if (!validNetwork || !hashValidation.valid) {
    return (
      <AppShell
        title="Transaction Inspector"
        activeNav="inspector"
        breadcrumbs={[
          { label: "Dashboard", href: "/" },
          { label: "Transaction Inspector" },
        ]}
      >
        <main className="flex-1 p-gutter-xl max-w-4xl w-full mx-auto flex flex-col gap-gutter-lg">
          <div
            role="alert"
            className="bg-surface-card border border-outline rounded-md p-gutter-xl flex flex-col gap-gutter-md"
          >
            <div className="flex items-center gap-gutter-sm text-on-error-container">
              <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden="true" />
              <h1 className="font-headline text-headline-md text-on-surface">
                Invalid inspection request
              </h1>
            </div>
            <p className="font-body text-body-md text-on-surface-secondary">
              {!validNetwork
                ? `Unsupported network "${initialNetwork}". Choose Mainnet or Testnet.`
                : hashValidation.valid
                  ? ""
                  : hashValidation.error}
            </p>
            <div>
              <Link
                href="/"
                className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-primary text-on-primary font-label text-label-md hover:opacity-90"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back to Dashboard</span>
              </Link>
            </div>
          </div>
        </main>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Transaction Inspector"
      activeNav="inspector"
      networkBadge={validNetwork}
      breadcrumbs={[
        { label: "Dashboard", href: "/" },
        { label: "Transaction Inspector" },
      ]}
    >
      <main className="flex-1 p-gutter-lg sm:p-gutter-xl max-w-6xl w-full mx-auto flex flex-col gap-gutter-xl">
        {/* Loading Skeleton */}
        {loading && (
          <div
            aria-busy="true"
            aria-label="Fetching transaction from Soroban RPC"
            className="flex flex-col gap-gutter-xl"
          >
            <div className="pb-gutter-lg border-b border-outline flex flex-col gap-gutter-sm">
              <div className="h-6 w-28 rounded-sm bg-surface-elevated animate-pulse" />
              <div className="h-6 w-full max-w-xl rounded-sm bg-surface-card animate-pulse" />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-md">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="h-20 rounded-md bg-surface-card border border-outline animate-pulse"
                />
              ))}
            </div>
            <div className="h-44 rounded-md bg-surface-card border border-outline animate-pulse" />
          </div>
        )}

        {/* Transport / RPC Error */}
        {!loading && (networkError || (result && !result.ok)) && (
          <section
            role="alert"
            className="bg-surface-card border border-outline rounded-md p-gutter-xl flex flex-col gap-gutter-md"
          >
            <div className="flex items-center gap-gutter-sm">
              <span className="w-8 h-8 rounded-sm bg-error-container border border-outline flex items-center justify-center text-on-error-container">
                <AlertTriangle className="w-4 h-4" aria-hidden="true" />
              </span>
              <div className="flex flex-col">
                <h1 className="font-headline text-headline-md text-on-surface">
                  RPC lookup error
                </h1>
                <span className="font-mono text-mono-xs text-on-error-container">
                  {result && !result.ok ? result.error.code : "NETWORK_ERROR"}
                </span>
              </div>
            </div>

            <p className="font-body text-body-md text-on-surface-secondary">
              {networkError ??
                (result && !result.ok
                  ? result.error.message
                  : "Unable to complete the RPC lookup.")}
            </p>

            <p className="font-body text-body-sm text-on-surface-muted">
              Note: An RPC transport or rate-limit error does not indicate that
              the transaction itself failed on-chain.
            </p>

            <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-primary text-on-primary font-label text-label-md hover:opacity-90"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Retry RPC lookup</span>
              </button>
              <Link
                href="/transactions"
                className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-surface-elevated border border-outline font-label text-label-md text-on-surface hover:border-primary"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Analyze another</span>
              </Link>
            </div>
          </section>
        )}

        {/* Successful RPC Inspection Payload (includes SUCCESS, FAILED, NOT_FOUND, UNKNOWN) */}
        {!loading && result && result.ok && (
          <>
            {/* Transaction Header Bar */}
            <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-lg pb-gutter-lg border-b border-outline">
              <div className="flex flex-col gap-gutter-sm min-w-0">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <StatusBadge status={result.status} size="sm" />
                  <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-sm bg-surface-card border border-outline font-label text-label-sm text-on-surface-secondary">
                    {result.network === "mainnet"
                      ? "Stellar Mainnet"
                      : "Stellar Testnet"}
                  </span>
                  {result.rawStatus && (
                    <span className="inline-flex items-center px-gutter-sm py-0.5 rounded-sm bg-surface-elevated border border-outline font-mono text-mono-xs text-on-surface-secondary">
                      raw status: {result.rawStatus}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-gutter-sm min-w-0">
                  <h1 className="font-mono text-mono-md sm:text-headline-sm text-on-surface break-all">
                    {result.hash}
                  </h1>
                  <CopyButton
                    value={result.hash}
                    compact
                    ariaLabel="Copy transaction hash"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
                <Link
                  href="/transactions"
                  className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <ArrowLeft
                    className="w-4 h-4 text-on-surface-secondary"
                    aria-hidden="true"
                  />
                  <span className="font-label text-label-md">
                    Analyze another
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={() => handleCopyReport(result)}
                  className="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-surface-elevated border border-outline text-on-surface hover:border-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <FileText className="w-4 h-4 text-primary" aria-hidden="true" />
                  <span className="font-label text-label-md">
                    {reportCopied ? "Report copied" : "Copy debug report"}
                  </span>
                </button>
              </div>
            </section>

            {/* NOT_FOUND dedicated honest callout */}
            {result.status === "NOT_FOUND" && (
              <section
                role="status"
                className="bg-surface-card border border-outline rounded-md p-gutter-xl flex flex-col gap-gutter-md"
              >
                <div className="flex items-start gap-gutter-md">
                  <span className="w-9 h-9 rounded-sm bg-warning-container border border-outline flex items-center justify-center text-on-warning-container shrink-0">
                    <SearchX className="w-5 h-5" aria-hidden="true" />
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <h2 className="font-headline text-headline-md text-on-surface">
                      Transaction not returned by this RPC node
                    </h2>
                    <p className="font-body text-body-md text-on-surface-secondary">
                      {result.guidance.interpretation}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-xs">
                  <Link
                    href={`/transactions/${
                      result.network === "mainnet" ? "testnet" : "mainnet"
                    }/${result.hash}`}
                    className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-surface-elevated border border-outline font-label text-label-md text-on-surface hover:border-primary"
                  >
                    <span>
                      Check on{" "}
                      {result.network === "mainnet" ? "Testnet" : "Mainnet"}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  {result.retention?.oldestLedger !== undefined &&
                    result.retention?.latestLedger !== undefined && (
                      <span className="font-mono text-mono-xs text-on-surface-secondary tabular-nums">
                        Node retention window: ledger{" "}
                        {result.retention.oldestLedger.toLocaleString()} –{" "}
                        {result.retention.latestLedger.toLocaleString()}
                      </span>
                    )}
                </div>
              </section>
            )}

            {/* Summary Row (5 Cards) */}
            <section
              aria-label="Transaction summary"
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-md items-stretch"
            >
              <article className="bg-surface-card border border-outline rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface-secondary">
                  Status
                </span>
                <div>
                  <StatusBadge status={result.status} size="sm" />
                </div>
              </article>

              <article className="bg-surface-card border border-outline rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface-secondary">
                  Ledger
                </span>
                <span
                  className={`font-mono text-mono-md tabular-nums ${
                    result.summary.ledger !== undefined
                      ? "text-on-surface"
                      : "text-on-surface-muted"
                  }`}
                >
                  {result.summary.ledger !== undefined
                    ? result.summary.ledger.toLocaleString()
                    : "Not returned"}
                </span>
              </article>

              <article className="bg-surface-card border border-outline rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface-secondary">
                  Timestamp
                </span>
                <span
                  className={`font-mono text-mono-sm tabular-nums ${
                    result.summary.createdAt
                      ? "text-on-surface"
                      : "text-on-surface-muted"
                  }`}
                >
                  {result.summary.createdAt ?? "Not returned"}
                </span>
              </article>

              <article className="bg-surface-card border border-outline rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-xs">
                <span className="font-label text-label-md text-on-surface-secondary">
                  Application order
                </span>
                <span
                  className={`font-mono text-mono-md tabular-nums ${
                    result.summary.applicationOrder !== undefined
                      ? "text-on-surface"
                      : "text-on-surface-muted"
                  }`}
                >
                  {result.summary.applicationOrder !== undefined
                    ? result.summary.applicationOrder
                    : "Not returned"}
                </span>
              </article>

              <article className="bg-surface-card border border-outline rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-xs col-span-2 sm:col-span-1">
                <span className="font-label text-label-md text-on-surface-secondary">
                  Fee charged
                </span>
                <span
                  className={`font-mono text-mono-md tabular-nums ${
                    result.summary.fee
                      ? "text-on-surface"
                      : "text-on-surface-muted"
                  }`}
                >
                  {result.summary.fee
                    ? `${Number(result.summary.fee).toLocaleString()} stroops`
                    : "Not returned"}
                </span>
              </article>
            </section>

            {/* Transaction Information Grid */}
            <section
              aria-label="Transaction metadata"
              className="bg-surface-card border border-outline rounded-md p-gutter-lg"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <span className="font-label text-label-md text-on-surface-secondary">
                    Source account
                  </span>
                  {result.summary.sourceAccount ? (
                    <div className="flex items-center gap-gutter-xs min-w-0">
                      <span
                        title={result.summary.sourceAccount}
                        className="font-mono text-mono-sm text-on-surface truncate"
                      >
                        {formatShortHash(result.summary.sourceAccount)}
                      </span>
                      <CopyButton
                        value={result.summary.sourceAccount}
                        compact
                        ariaLabel="Copy source account"
                      />
                    </div>
                  ) : (
                    <span className="font-mono text-mono-sm text-on-surface-muted">
                      Not returned
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-secondary">
                    Network
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface">
                    {result.network === "mainnet"
                      ? "Stellar Mainnet"
                      : "Stellar Testnet"}
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-secondary">
                    Fee-bump status
                  </span>
                  <span
                    className={`font-mono text-mono-sm ${
                      result.summary.feeBump !== undefined
                        ? "text-on-surface"
                        : "text-on-surface-muted"
                    }`}
                  >
                    {result.summary.feeBump === undefined
                      ? "Not returned"
                      : result.summary.feeBump
                        ? "Fee-bump transaction"
                        : "None (standard envelope)"}
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-on-surface-secondary">
                    Operations
                  </span>
                  <span
                    className={`font-mono text-mono-sm tabular-nums ${
                      result.summary.operationCount !== undefined
                        ? "text-on-surface"
                        : "text-on-surface-muted"
                    }`}
                  >
                    {result.summary.operationCount !== undefined
                      ? `${result.summary.operationCount} (${
                          result.summary.operations
                            ?.map((op) => op.type)
                            .join(", ") || "decoded"
                        })`
                      : "Not returned"}
                  </span>
                </div>

                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <span className="font-label text-label-md text-on-surface-secondary">
                    Contract address
                  </span>
                  {result.summary.contractId ? (
                    <div className="flex items-center gap-gutter-xs min-w-0">
                      <span
                        title={result.summary.contractId}
                        className="font-mono text-mono-sm text-on-surface truncate"
                      >
                        {formatShortHash(result.summary.contractId)}
                      </span>
                      <CopyButton
                        value={result.summary.contractId}
                        compact
                        ariaLabel="Copy contract address"
                      />
                    </div>
                  ) : (
                    <span className="font-mono text-mono-sm text-on-surface-muted">
                      Unavailable / not applicable
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <span className="font-label text-label-md text-on-surface-secondary">
                    Function name
                  </span>
                  <span
                    className={`font-mono text-mono-sm truncate ${
                      result.summary.functionName
                        ? "text-on-primary-container"
                        : "text-on-surface-muted"
                    }`}
                  >
                    {result.summary.functionName ??
                      "Unavailable / not applicable"}
                  </span>
                </div>
              </div>
            </section>

            {/* Missing Optional Data Callout (non-error notice) */}
            {!result.diagnostics.available && result.status !== "NOT_FOUND" && (
              <div
                role="status"
                className="bg-surface-card border border-outline rounded-md px-gutter-lg py-gutter-md flex items-start gap-gutter-md"
              >
                <Info
                  className="w-4 h-4 text-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="font-body text-body-sm text-on-surface-secondary">
                  <strong className="text-on-surface font-medium">
                    Partial diagnostics notice:
                  </strong>{" "}
                  <code className="font-mono text-mono-xs text-on-surface">
                    diagnosticEventsXdr
                  </code>{" "}
                  was not provided by this RPC response. TraceLens only displays
                  evidence actually returned by the node.
                </p>
              </div>
            )}

            {/* Sub-view Navigation Tabs */}
            <div className="flex flex-col gap-gutter-lg">
              <div
                role="tablist"
                aria-label="Transaction inspection sections"
                className="flex items-center gap-gutter-xl border-b border-outline overflow-x-auto"
              >
                {(
                  [
                    { id: "overview", label: "Overview" },
                    {
                      id: "trace",
                      label: "Execution Trace",
                      count: result.diagnostics.available
                        ? result.diagnostics.events.length
                        : undefined,
                    },
                    { id: "raw", label: "Raw Data" },
                    { id: "guidance", label: "Guidance" },
                  ] as Array<{ id: AnalysisTab; label: string; count?: number }>
                ).map((tab) => {
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      type="button"
                      aria-selected={selected}
                      onClick={() => setActiveTab(tab.id)}
                      className={`pb-gutter-md border-b-2 font-label whitespace-nowrap transition-colors duration-state-change inline-flex items-center gap-gutter-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        selected
                          ? "border-primary text-on-surface"
                          : "border-transparent text-on-surface-secondary hover:text-on-surface"
                      }`}
                    >
                      <span className="text-label-lg">{tab.label}</span>
                      {tab.count !== undefined && (
                        <span className="px-1.5 py-0.5 rounded-sm bg-surface-elevated border border-outline font-mono text-mono-xs text-on-surface-secondary tabular-nums">
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Overview Tab */}
              {activeTab === "overview" && (
                <div
                  role="tabpanel"
                  className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-xl items-start"
                >
                  <div className="lg:col-span-2 flex flex-col gap-gutter-lg">
                    {/* Deterministic Interpretation Card */}
                    <article className="bg-surface-card border border-outline rounded-md p-gutter-xl flex flex-col gap-gutter-md">
                      <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
                        <div className="flex items-center gap-gutter-sm">
                          <span
                            className={`w-7 h-7 rounded-sm border border-outline flex items-center justify-center ${
                              result.status === "FAILED"
                                ? "bg-error-container text-on-error-container"
                                : result.status === "SUCCESS"
                                  ? "bg-success-container text-on-success-container"
                                  : "bg-warning-container text-on-warning-container"
                            }`}
                          >
                            <AlertTriangle
                              className="w-4 h-4"
                              aria-hidden="true"
                            />
                          </span>
                          <h2 className="font-mono text-mono-md text-on-surface font-semibold">
                            {result.guidance.title}
                          </h2>
                        </div>
                        <span className="px-gutter-sm py-0.5 rounded-sm bg-surface-elevated border border-outline font-label text-label-sm text-on-surface-secondary">
                          Evidence: {result.guidance.evidencePaths.join(", ")}
                        </span>
                      </header>

                      <p className="font-body text-body-md text-on-surface text-pretty">
                        {result.guidance.interpretation}
                      </p>

                      {result.summary.resultCode && (
                        <div className="bg-surface border border-outline rounded p-gutter-md flex flex-col gap-gutter-xs">
                          <span className="font-label text-label-sm text-on-surface-secondary">
                            Transaction result summary
                          </span>
                          <p className="font-mono text-mono-sm text-on-surface break-all">
                            {result.summary.resultCode}
                            {result.summary.innerResultCode
                              ? ` → ${result.summary.innerResultCode}`
                              : ""}
                            {result.summary.operations?.[0]?.resultCode
                              ? ` → ${result.summary.operations[0].resultCode}`
                              : ""}
                          </p>
                          {result.summary.returnValue !== undefined && (
                            <p className="font-mono text-mono-xs text-on-success-container break-all">
                              Return value: {result.summary.returnValue}
                            </p>
                          )}
                        </div>
                      )}

                      <footer className="pt-gutter-sm border-t border-outline flex flex-wrap items-center justify-between gap-gutter-md">
                        {result.guidance.matchedReferenceId ? (
                          <Link
                            href={`/error-reference?id=${encodeURIComponent(
                              result.guidance.matchedReferenceId
                            )}`}
                            className="font-label text-label-md text-on-primary-container hover:underline"
                          >
                            View {result.guidance.matchedErrorCode} in Error
                            Reference
                          </Link>
                        ) : (
                          <Link
                            href="/error-reference"
                            className="font-label text-label-md text-on-primary-container hover:underline"
                          >
                            Browse Error Reference
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => setActiveTab("trace")}
                          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-surface-elevated border border-outline text-on-surface hover:border-primary transition-colors duration-state-change"
                        >
                          <span className="font-label text-label-md">
                            Inspect execution trace
                          </span>
                          <ArrowRight
                            className="w-3.5 h-3.5 text-on-surface-secondary"
                            aria-hidden="true"
                          />
                        </button>
                      </footer>
                    </article>

                    {/* Diagnostic Events Preview */}
                    <section className="bg-surface-card border border-outline rounded-md p-gutter-lg flex flex-col gap-gutter-md">
                      <div className="flex items-center justify-between gap-gutter-md">
                        <h3 className="font-headline text-headline-sm text-on-surface">
                          Diagnostic events
                        </h3>
                        <span className="font-mono text-mono-xs text-on-surface-secondary tabular-nums">
                          {result.diagnostics.available
                            ? `${result.diagnostics.events.length} event(s) returned`
                            : "Not provided by this RPC response"}
                        </span>
                      </div>

                      {result.diagnostics.available ? (
                        <div className="divide-y divide-outline border border-outline rounded bg-surface">
                          {result.diagnostics.events.slice(0, 5).map((ev) => (
                            <div
                              key={ev.id}
                              className={`p-gutter-md flex items-start justify-between gap-gutter-md ${
                                ev.isErrorLike ? "bg-error-container/50" : ""
                              }`}
                            >
                              <div className="flex items-start gap-gutter-sm min-w-0">
                                <span className="font-mono text-mono-xs text-on-surface-secondary tabular-nums mt-0.5">
                                  #{ev.index}
                                </span>
                                <div className="flex flex-col gap-0.5 min-w-0">
                                  <span className="font-mono text-mono-sm text-on-surface break-all">
                                    {ev.decoded
                                      ? ev.topics?.join(" · ") || ev.data || "Event"
                                      : `Decode failed (${ev.decodeError ?? "raw XDR preserved"})`}
                                  </span>
                                  {ev.contractId && (
                                    <span className="font-mono text-mono-xs text-on-surface-secondary truncate">
                                      Contract {formatShortHash(ev.contractId)}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <span className="px-gutter-sm py-0.5 rounded-sm bg-surface-elevated border border-outline font-label text-label-sm text-on-surface-secondary shrink-0">
                                {ev.type ?? "unknown"}
                              </span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="font-body text-body-sm text-on-surface-secondary bg-surface border border-outline rounded p-gutter-md">
                          This RPC response did not include{" "}
                          <code className="font-mono text-mono-xs text-on-surface">
                            diagnosticEventsXdr
                          </code>
                          . TraceLens does not fabricate missing execution
                          events.
                        </p>
                      )}
                    </section>
                  </div>

                  {/* Right Column: Next Debugging Steps */}
                  <aside className="bg-surface-card border border-outline rounded-md p-gutter-lg flex flex-col gap-gutter-md">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <h3 className="font-headline text-headline-sm text-on-surface">
                        Next debugging steps
                      </h3>
                      <span className="px-gutter-sm py-0.5 rounded-sm bg-primary-container text-on-primary-container border border-outline font-label text-label-sm">
                        Deterministic
                      </span>
                    </div>

                    <ol className="flex flex-col gap-gutter-md">
                      {result.guidance.nextChecks.map((step, i) => (
                        <li
                          key={step.title}
                          className="flex items-start gap-gutter-sm"
                        >
                          <span className="w-5 h-5 rounded-full bg-surface-elevated border border-outline font-mono text-mono-xs text-on-surface flex items-center justify-center shrink-0 mt-0.5">
                            {i + 1}
                          </span>
                          <div className="flex flex-col gap-0.5">
                            <span className="font-label text-label-md text-on-surface">
                              {step.title}
                            </span>
                            <span className="font-body text-body-sm text-on-surface-secondary">
                              {step.detail}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ol>

                    <div className="pt-gutter-sm border-t border-outline flex flex-col gap-gutter-xs">
                      <button
                        type="button"
                        onClick={() => setActiveTab("raw")}
                        className="inline-flex items-center gap-gutter-xs font-label text-label-md text-on-primary-container hover:underline text-left"
                      >
                        <span>Inspect Envelope & Result XDR</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab("guidance")}
                        className="inline-flex items-center gap-gutter-xs font-label text-label-md text-on-surface-secondary hover:text-on-surface text-left"
                      >
                        <span>Open Guidance & Insights</span>
                        <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </aside>
                </div>
              )}

              {/* Execution Trace Tab */}
              {activeTab === "trace" && (
                <div role="tabpanel">
                  <ExecutionTracePanel
                    diagnosticsAvailable={result.diagnostics.available}
                    diagnosticEvents={result.diagnostics.events}
                    transactionEvents={result.transactionEvents}
                    contractEvents={result.contractEvents}
                    onOpenRawData={() => setActiveTab("raw")}
                  />
                </div>
              )}

              {/* Raw Data Tab */}
              {activeTab === "raw" && (
                <div role="tabpanel">
                  <RawDataPanel transaction={result} />
                </div>
              )}

              {/* Guidance Tab */}
              {activeTab === "guidance" && (
                <div role="tabpanel">
                  <GuidanceAndAiPanel transaction={result} />
                </div>
              )}
            </div>
          </>
        )}
      </main>
    </AppShell>
  );
}
