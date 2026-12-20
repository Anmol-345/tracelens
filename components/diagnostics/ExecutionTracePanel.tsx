"use client";

import { useMemo, useState } from "react";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  Box,
  ChevronDown,
  ChevronUp,
  FileX2,
  Layers,
} from "lucide-react";
import type { DiagnosticEventView } from "@/types/transaction";
import { CopyButton } from "@/components/ui/CopyButton";

interface ExecutionTracePanelProps {
  diagnosticsAvailable: boolean;
  diagnosticEvents: DiagnosticEventView[];
  transactionEvents: DiagnosticEventView[];
  contractEvents: DiagnosticEventView[];
  onOpenRawData: () => void;
}

type TraceFilter = "all" | "diagnostic" | "contract" | "transaction" | "error";

export function ExecutionTracePanel({
  diagnosticsAvailable,
  diagnosticEvents,
  transactionEvents,
  contractEvents,
  onOpenRawData,
}: ExecutionTracePanelProps) {
  const [filter, setFilter] = useState<TraceFilter>("all");
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const ev of diagnosticEvents) {
      if (ev.isErrorLike || !ev.decoded) {
        initial[ev.id] = true;
      }
    }
    return initial;
  });

  const allEvents = useMemo(
    () => [...diagnosticEvents, ...contractEvents, ...transactionEvents],
    [diagnosticEvents, contractEvents, transactionEvents]
  );

  const errorCount = useMemo(
    () => allEvents.filter((e) => e.isErrorLike || !e.decoded).length,
    [allEvents]
  );

  const filteredEvents = useMemo(() => {
    switch (filter) {
      case "diagnostic":
        return diagnosticEvents;
      case "contract":
        return contractEvents;
      case "transaction":
        return transactionEvents;
      case "error":
        return allEvents.filter((e) => e.isErrorLike || !e.decoded);
      default:
        return allEvents;
    }
  }, [allEvents, contractEvents, diagnosticEvents, filter, transactionEvents]);

  function toggleExpanded(id: string) {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  if (allEvents.length === 0) {
    return (
      <section className="bg-surface-card border border-outline rounded-md p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
        <span className="w-10 h-10 rounded bg-surface-elevated border border-outline flex items-center justify-center text-on-surface-secondary">
          <FileX2 className="w-5 h-5" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-gutter-xs max-w-lg">
          <h2 className="font-headline text-headline-sm text-on-surface">
            Diagnostic events are not available for this transaction.
          </h2>
          <p className="font-body text-body-sm text-on-surface-secondary text-pretty">
            Not provided by this RPC response. The RPC node may not retain
            diagnostic events for this transaction, or none were returned by{" "}
            <code className="font-mono text-mono-xs text-on-surface">
              getTransaction
            </code>
            . Other transaction metadata and XDR fields may still be available.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenRawData}
          className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-surface-elevated border border-outline font-label text-label-md text-on-surface hover:border-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <span>Inspect Raw RPC Response</span>
          <ArrowRight className="w-4 h-4 text-on-surface-secondary" aria-hidden="true" />
        </button>
      </section>
    );
  }

  const filterButtons: Array<{ id: TraceFilter; label: string; count: number }> = [
    { id: "all", label: "All events", count: allEvents.length },
    { id: "diagnostic", label: "Diagnostic events", count: diagnosticEvents.length },
    { id: "contract", label: "Contract events", count: contractEvents.length },
    { id: "transaction", label: "Transaction events", count: transactionEvents.length },
    { id: "error", label: "Errors / warnings", count: errorCount },
  ];

  return (
    <div className="flex flex-col gap-gutter-lg">
      {!diagnosticsAvailable && (
        <div
          role="status"
          className="bg-warning-container/40 border border-outline rounded-md px-gutter-lg py-gutter-md flex items-start gap-gutter-md"
        >
          <AlertTriangle
            className="w-4 h-4 text-warning shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="flex flex-col gap-0.5">
            <span className="font-label text-label-md text-on-warning-container">
              diagnosticEventsXdr not provided by this RPC response
            </span>
            <p className="font-body text-body-sm text-on-surface-secondary">
              Diagnostic events are absent. Only returned contract/transaction
              events are displayed below and are labeled separately.
            </p>
          </div>
        </div>
      )}

      {/* Filter Bar */}
      <div
        className="flex flex-wrap items-center gap-gutter-xs"
        role="group"
        aria-label="Filter events by category"
      >
        {filterButtons.map((btn) => {
          const active = filter === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => setFilter(btn.id)}
              className={`px-gutter-md py-1.5 rounded-sm border font-label text-label-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                active
                  ? "bg-primary-container text-on-primary-container border-outline"
                  : "bg-surface-card text-on-surface-secondary border-outline hover:text-on-surface"
              }`}
            >
              {btn.label} ({btn.count})
            </button>
          );
        })}
      </div>

      {/* Event List */}
      {filteredEvents.length === 0 ? (
        <div className="bg-surface-card border border-outline rounded-md p-gutter-xl text-center font-body text-body-sm text-on-surface-secondary">
          No events match the selected filter.
        </div>
      ) : (
        <section
          aria-label="Chronological event list"
          className="flex flex-col gap-gutter-md"
        >
          {filteredEvents.map((ev) => {
            const isExpanded = Boolean(expandedIds[ev.id]);
            const isErr = Boolean(ev.isErrorLike || !ev.decoded);
            const sourceBadgeLabel =
              ev.sourceKind === "diagnostic"
                ? `Diagnostic (${ev.type ?? "unknown"})`
                : ev.sourceKind === "contract"
                  ? "Contract Event"
                  : "Transaction Event";

            return (
              <article
                key={ev.id}
                className="bg-surface-card border border-outline rounded-md p-gutter-lg flex flex-col gap-gutter-md"
              >
                <div className="flex flex-wrap items-start justify-between gap-gutter-md">
                  <div className="flex items-start gap-gutter-md min-w-0 flex-1">
                    <span
                      className={`w-8 h-8 rounded-sm border border-outline flex items-center justify-center shrink-0 ${
                        isErr
                          ? "bg-error-container text-on-error-container"
                          : ev.sourceKind === "diagnostic"
                            ? "bg-primary-container text-primary"
                            : ev.sourceKind === "contract"
                              ? "bg-success-container text-on-success-container"
                              : "bg-surface-elevated text-on-surface-secondary"
                      }`}
                    >
                      {isErr ? (
                        <AlertOctagon className="w-4 h-4" aria-hidden="true" />
                      ) : ev.sourceKind === "diagnostic" ? (
                        <Activity className="w-4 h-4" aria-hidden="true" />
                      ) : ev.sourceKind === "contract" ? (
                        <Box className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Layers className="w-4 h-4" aria-hidden="true" />
                      )}
                    </span>

                    <div className="flex flex-col gap-gutter-xs min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-gutter-sm">
                        <span className="font-mono text-mono-xs text-on-surface-secondary tabular-nums">
                          #{ev.index}
                        </span>
                        <span
                          className={`px-gutter-sm py-0.5 rounded-sm border border-outline font-label text-label-sm ${
                            isErr
                              ? "bg-error-container text-on-error-container"
                              : ev.sourceKind === "diagnostic"
                                ? "bg-primary-container text-on-primary-container"
                                : ev.sourceKind === "contract"
                                  ? "bg-success-container text-on-success-container"
                                  : "bg-surface-elevated text-on-surface-secondary"
                          }`}
                        >
                          {sourceBadgeLabel}
                        </span>
                        {ev.inSuccessfulContractCall !== undefined && (
                          <span className="px-gutter-sm py-0.5 rounded-sm bg-surface-elevated border border-outline font-mono text-mono-xs text-on-surface-secondary">
                            inSuccessfulContractCall:{" "}
                            {String(ev.inSuccessfulContractCall)}
                          </span>
                        )}
                        {!ev.decoded && (
                          <span className="px-gutter-sm py-0.5 rounded-sm bg-warning-container text-on-warning-container border border-outline font-label text-label-sm">
                            Decode failed
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-gutter-sm font-mono text-mono-xs text-on-surface-secondary break-all">
                        {ev.contractId && (
                          <span>Contract: {ev.contractId}</span>
                        )}
                        {ev.topics && ev.topics.length > 0 && (
                          <span>Topics: [{ev.topics.join(", ")}]</span>
                        )}
                        {!ev.decoded && ev.decodeError && (
                          <span className="text-on-warning-container">
                            {ev.decodeError}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-gutter-sm shrink-0">
                    <CopyButton
                      value={ev.rawXdr}
                      label="Copy raw XDR"
                      ariaLabel={`Copy raw XDR for event ${ev.index}`}
                    />
                    <button
                      type="button"
                      onClick={() => toggleExpanded(ev.id)}
                      aria-expanded={isExpanded}
                      className="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-sm bg-surface-elevated border border-outline font-label text-label-sm text-on-surface hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span>{isExpanded ? "Hide details" : "Details"}</span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="bg-surface border border-outline rounded p-gutter-md flex flex-col gap-gutter-sm font-mono text-mono-xs text-on-surface-secondary overflow-x-auto">
                    {ev.decoded ? (
                      <pre className="whitespace-pre-wrap break-all">
                        {JSON.stringify(
                          {
                            sourceKind: ev.sourceKind,
                            type: ev.type,
                            ...(ev.inSuccessfulContractCall !== undefined
                              ? {
                                  inSuccessfulContractCall:
                                    ev.inSuccessfulContractCall,
                                }
                              : {}),
                            ...(ev.contractId ? { contractId: ev.contractId } : {}),
                            topics: ev.topics ?? [],
                            data: ev.data ?? null,
                          },
                          null,
                          2
                        )}
                      </pre>
                    ) : (
                      <div className="text-on-warning-container">
                        Decode warning: {ev.decodeError ?? "Unsupported XDR"}
                      </div>
                    )}
                    <div className="pt-gutter-xs border-t border-outline">
                      <span className="text-on-surface-muted block mb-1">
                        Raw Base64 XDR:
                      </span>
                      <code className="text-on-surface break-all">
                        {ev.rawXdr}
                      </code>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
