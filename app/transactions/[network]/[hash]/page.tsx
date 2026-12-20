import { Suspense } from "react";
import { AppShell } from "@/components/app-shell/AppShell";
import { TransactionAnalysisClient } from "@/components/transaction/TransactionAnalysisClient";

async function TransactionAnalysisRouteContent({
  params,
}: {
  params: Promise<{ network: string; hash: string }>;
}) {
  const { network, hash } = await params;
  return (
    <TransactionAnalysisClient initialNetwork={network} initialHash={hash} />
  );
}

function TransactionShellFallback() {
  return (
    <AppShell
      title="Transaction Inspector"
      activeNav="inspector"
      breadcrumbs={[
        { label: "Dashboard", href: "/" },
        { label: "Transaction Inspector" },
      ]}
    >
      <main className="flex-1 p-gutter-xl max-w-6xl w-full mx-auto flex flex-col gap-gutter-xl">
        <div className="h-8 w-64 rounded-sm bg-surface-card animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-md">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-20 rounded-md bg-surface-card border border-outline animate-pulse"
            />
          ))}
        </div>
      </main>
    </AppShell>
  );
}

export default function TransactionAnalysisPage(props: {
  params: Promise<{ network: string; hash: string }>;
}) {
  return (
    <Suspense fallback={<TransactionShellFallback />}>
      <TransactionAnalysisRouteContent params={props.params} />
    </Suspense>
  );
}
