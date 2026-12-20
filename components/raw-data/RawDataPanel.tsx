"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Braces, Download } from "lucide-react";
import type { TransactionInspectSuccess } from "@/types/transaction";
import { CopyButton } from "@/components/ui/CopyButton";

interface RawDataPanelProps {
  transaction: TransactionInspectSuccess;
}

type PayloadKey =
  | "rpc"
  | "envelope"
  | "result"
  | "meta"
  | "diagnostics"
  | "events";

export function RawDataPanel({ transaction }: RawDataPanelProps) {
  const [selectedTab, setSelectedTab] = useState<PayloadKey>("rpc");

  const tabs: Array<{ id: PayloadKey; label: string; filename: string }> = [
    {
      id: "rpc",
      label: "RPC Response",
      filename: "getTransaction.response.json",
    },
    {
      id: "envelope",
      label: "Envelope XDR",
      filename: "envelopeXdr.json",
    },
    {
      id: "result",
      label: "Result XDR",
      filename: "resultXdr.json",
    },
    {
      id: "meta",
      label: "Result Meta XDR",
      filename: "resultMetaXdr.json",
    },
    {
      id: "diagnostics",
      label: "Diagnostic Events",
      filename: "diagnosticEventsXdr.json",
    },
    {
      id: "events",
      label: "Contract & Tx Events",
      filename: "events.json",
    },
  ];

  const activeData = useMemo(() => {
    switch (selectedTab) {
      case "rpc":
        return {
          available: true,
          rawXdr: undefined as string | undefined,
          json: transaction.raw.responseJson,
          missingMessage: undefined,
        };
      case "envelope":
        return {
          available: Boolean(transaction.raw.envelopeXdr),
          rawXdr: transaction.raw.envelopeXdr,
          json:
            transaction.raw.decodedEnvelopeJson ??
            (transaction.raw.envelopeXdr
              ? {
                  note: "Decoding failed; raw base64 XDR preserved below.",
                  envelopeXdr: transaction.raw.envelopeXdr,
                }
              : null),
          missingMessage: "envelopeXdr was not provided by this RPC response.",
        };
      case "result":
        return {
          available: Boolean(transaction.raw.resultXdr),
          rawXdr: transaction.raw.resultXdr,
          json:
            transaction.raw.decodedResultJson ??
            (transaction.raw.resultXdr
              ? {
                  note: "Decoding failed; raw base64 XDR preserved below.",
                  resultXdr: transaction.raw.resultXdr,
                }
              : null),
          missingMessage: "resultXdr was not provided by this RPC response.",
        };
      case "meta":
        return {
          available: Boolean(transaction.raw.resultMetaXdr),
          rawXdr: transaction.raw.resultMetaXdr,
          json:
            transaction.raw.decodedMetaJson ??
            (transaction.raw.resultMetaXdr
              ? {
                  note: "Decoding failed; raw base64 XDR preserved below.",
                  resultMetaXdr: transaction.raw.resultMetaXdr,
                }
              : null),
          missingMessage: "resultMetaXdr was not provided by this RPC response.",
        };
      case "diagnostics":
        return {
          available: transaction.diagnostics.available,
          rawXdr: transaction.diagnostics.rawXdr.join("\n"),
          json: transaction.diagnostics.available
            ? transaction.diagnostics.events
            : null,
          missingMessage:
            "diagnosticEventsXdr was not provided by this RPC response.",
        };
      case "events":
        return {
          available:
            transaction.contractEvents.length > 0 ||
            transaction.transactionEvents.length > 0,
          rawXdr: undefined,
          json: {
            transactionEvents: transaction.transactionEvents,
            contractEvents: transaction.contractEvents,
          },
          missingMessage:
            "No contractEventsXdr or transactionEventsXdr were provided by this RPC response.",
        };
    }
  }, [selectedTab, transaction]);

  const formattedJson = useMemo(() => {
    if (!activeData.available) return "";
    try {
      return JSON.stringify(activeData.json, null, 2);
    } catch {
      return String(activeData.json);
    }
  }, [activeData]);

  const activeMeta = tabs.find((t) => t.id === selectedTab) ?? tabs[0];

  function handleDownloadXdr() {
    if (!activeData.rawXdr) return;
    const blob = new Blob([activeData.rawXdr], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${transaction.hash.slice(0, 12)}-${selectedTab}.xdr.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {/* Sub-tabs & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <div
          role="tablist"
          aria-label="Raw data payloads"
          className="inline-flex flex-wrap items-center gap-gutter-xs p-1 rounded bg-surface-card border border-outline"
        >
          {tabs.map((tab) => {
            const active = selectedTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setSelectedTab(tab.id)}
                className={`px-gutter-md py-1.5 rounded-sm font-label text-label-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  active
                    ? "bg-surface-elevated text-on-surface border border-outline"
                    : "text-on-surface-secondary hover:text-on-surface border border-transparent"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          {activeData.rawXdr && (
            <>
              <CopyButton
                value={activeData.rawXdr}
                label="Copy raw XDR"
                ariaLabel="Copy raw base64 XDR"
              />
              <button
                type="button"
                onClick={handleDownloadXdr}
                className="inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded-sm bg-surface-card border border-outline text-on-surface-secondary hover:text-on-surface hover:bg-surface-elevated font-label text-label-sm transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download XDR</span>
              </button>
            </>
          )}
          {activeData.available && (
            <CopyButton
              value={formattedJson}
              label="Copy JSON"
              ariaLabel="Copy JSON payload"
            />
          )}
        </div>
      </div>

      {/* Notices */}
      {transaction.notices.length > 0 && (
        <div className="bg-surface-card border border-outline rounded-md px-gutter-lg py-gutter-md flex flex-col gap-gutter-xs">
          <div className="flex items-center gap-gutter-sm">
            <AlertTriangle
              className="w-4 h-4 text-warning shrink-0"
              aria-hidden="true"
            />
            <span className="font-label text-label-md text-on-surface">
              Payload & decode notices
            </span>
          </div>
          <ul className="list-disc pl-5 font-body text-body-sm text-on-surface-secondary">
            {transaction.notices.map((notice) => (
              <li key={notice}>{notice}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Raw Base64 XDR Box when available */}
      {activeData.rawXdr && (
        <section className="bg-surface-card border border-outline rounded-md p-gutter-lg flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-on-surface-secondary">
            Raw Base64 XDR
          </span>
          <pre className="font-mono text-mono-xs text-on-surface bg-surface border border-outline rounded p-gutter-md overflow-x-auto break-all whitespace-pre-wrap">
            {activeData.rawXdr}
          </pre>
        </section>
      )}

      {/* Dark Code Inspector */}
      <section
        aria-label="JSON payload inspector"
        className="bg-surface-card border border-outline rounded-md overflow-hidden"
      >
        <div className="px-gutter-lg py-gutter-sm bg-surface-sidebar border-b border-outline flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm min-w-0">
            <Braces className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <span className="font-mono text-mono-xs text-on-surface truncate">
              {activeMeta.filename}
            </span>
          </div>
          <span className="font-mono text-mono-xs text-on-surface-secondary shrink-0">
            application/json · UTF-8
          </span>
        </div>

        {!activeData.available ? (
          <div className="p-gutter-xl text-center font-body text-body-sm text-on-surface-secondary">
            {activeData.missingMessage ??
              "Not provided by this RPC response."}
          </div>
        ) : (
          <div className="p-gutter-lg font-mono text-mono-sm overflow-x-auto max-h-[560px] overflow-y-auto leading-relaxed">
            <pre className="text-on-surface whitespace-pre">
              {formattedJson}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}
