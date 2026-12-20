"use client";

import { useState, useSyncExternalStore } from "react";
import { Info } from "lucide-react";
import { AppShell } from "@/components/app-shell/AppShell";
import { TransactionSearchForm } from "@/components/transaction/TransactionSearchForm";
import { NetworkBadge } from "@/components/ui/StatusBadge";
import {
  getSelectedNetworkSnapshot,
  getServerNetworkSnapshot,
  setSelectedNetwork,
  subscribeSelectedNetwork,
} from "@/lib/stellar/tab-network";
import type { Network } from "@/types/transaction";

interface ExampleTransaction {
  label: string;
  network: Network;
  hash: string;
  note: string;
}

const VERIFIED_EXAMPLES: readonly ExampleTransaction[] = [
  {
    label: "Mainnet Soroban invocation",
    network: "mainnet",
    hash: "688128339415b105e5959d0e05c9caa7a14cc837cb68002827cfa0692f37568f",
    note: "Verified example (harvest). Availability depends on public RPC retention.",
  },
  {
    label: "Testnet Soroban contract trap",
    network: "testnet",
    hash: "19d1e95fbbde9fac6e9731e784e3a17c89d704a97c99e0405967479e9af72694",
    note: "Verified example (update_price_feeds). Availability depends on public RPC retention.",
  },
];

export function TransactionInspectorClient() {
  const network = useSyncExternalStore(
    subscribeSelectedNetwork,
    getSelectedNetworkSnapshot,
    getServerNetworkSnapshot
  );
  const [hashInput, setHashInput] = useState("");

  function handleLoadExample(example: ExampleTransaction) {
    setSelectedNetwork(example.network);
    setHashInput(example.hash);
  }

  return (
    <AppShell
      title="Transaction Inspector"
      activeNav="inspector"
      networkBadge={network}
    >
      <main
        data-testid="inspector-page"
        className="flex-1 p-gutter-lg sm:p-gutter-xl max-w-4xl w-full mx-auto flex flex-col gap-gutter-xl"
      >
        {/* Focused Workspace Header */}
        <section className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-on-surface">
            Transaction Inspector
          </h1>
          <p className="font-body text-body-md text-on-surface-secondary">
            Enter a 64-character hexadecimal Stellar transaction hash and select
            Mainnet or Testnet to inspect execution results, decoded XDR, and
            available diagnostics.
          </p>
        </section>

        {/* Focused Inspection Form */}
        <section
          aria-labelledby="search-panel-label"
          className="bg-surface-card border border-outline rounded-md p-gutter-lg sm:p-gutter-xl"
        >
          <TransactionSearchForm
            network={network}
            onSelectNetwork={setSelectedNetwork}
            hashInput={hashInput}
            onHashInputChange={setHashInput}
            label="Transaction hash"
            buttonLabel="Analyze transaction"
          />
        </section>

        {/* Clearly Labeled Example Hashes */}
        <section
          aria-label="Example transaction hashes"
          className="bg-surface-card border border-outline rounded-md p-gutter-lg flex flex-col gap-gutter-md"
        >
          <div className="flex items-center gap-gutter-sm">
            <Info className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
            <h2 className="font-headline text-headline-sm text-on-surface">
              Verified example hashes
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
            {VERIFIED_EXAMPLES.map((ex) => (
              <div
                key={`${ex.network}-${ex.hash}`}
                className="bg-surface border border-outline rounded p-gutter-md flex flex-col justify-between gap-gutter-sm"
              >
                <div className="flex flex-col gap-gutter-xs min-w-0">
                  <div className="flex items-center justify-between gap-gutter-sm">
                    <span className="font-label text-label-md text-on-surface">
                      {ex.label}
                    </span>
                    <NetworkBadge network={ex.network} />
                  </div>
                  <code className="font-mono text-mono-xs text-on-surface-secondary break-all">
                    {ex.hash}
                  </code>
                  <span className="font-body text-body-sm text-on-surface-muted">
                    {ex.note}
                  </span>
                </div>
                <div>
                  <button
                    type="button"
                    onClick={() => handleLoadExample(ex)}
                    className="px-gutter-sm py-1 rounded-sm bg-surface-elevated border border-outline font-label text-label-sm text-on-surface hover:border-primary transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    Fill hash & network
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </AppShell>
  );
}
