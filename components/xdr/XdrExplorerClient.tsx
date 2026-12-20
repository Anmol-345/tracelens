"use client";

import { useState } from "react";
import { Loader2, Play } from "lucide-react";
import { AppShell } from "@/components/app-shell/AppShell";
import { CopyButton } from "@/components/ui/CopyButton";
import type { SupportedStandaloneXdrType } from "@/lib/stellar/xdr-decoders";

const XDR_TYPES: SupportedStandaloneXdrType[] = [
  "TransactionResult",
  "TransactionEnvelope",
  "TransactionMeta",
  "DiagnosticEvent",
  "ScVal",
];

export function XdrExplorerClient() {
  const [xdrType, setXdrType] =
    useState<SupportedStandaloneXdrType>("TransactionResult");
  const [xdrInput, setXdrInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [decodedJson, setDecodedJson] = useState<string | null>(null);

  async function handleDecode() {
    if (loading) return;
    const trimmed = xdrInput.trim();
    if (!trimmed) {
      setErrorMsg("Paste a base64-encoded XDR payload to decode.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/xdr/decode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: xdrType, xdr: trimmed }),
      });
      const json = (await res.json()) as
        | { ok: true; decoded: unknown }
        | { ok: false; error: string };

      if (!json.ok) {
        setErrorMsg(json.error);
        setDecodedJson(null);
      } else {
        setDecodedJson(JSON.stringify(json.decoded, null, 2));
      }
    } catch {
      setErrorMsg("Failed to decode XDR payload.");
      setDecodedJson(null);
    } finally {
      setLoading(false);
    }
  }

  function handleClear() {
    setXdrInput("");
    setErrorMsg(null);
    setDecodedJson(null);
  }

  return (
    <AppShell
      title="XDR Explorer"
      activeNav="xdr"
      headerRight={
        <span className="hidden sm:inline-flex items-center px-gutter-sm py-0.5 rounded-sm bg-surface-card border border-outline font-label text-label-sm text-on-surface-secondary">
          Stellar SDK decoder
        </span>
      }
    >
      <main className="flex-1 p-gutter-lg sm:p-gutter-xl max-w-6xl w-full mx-auto flex flex-col gap-gutter-xl">
        <section className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-on-surface">
            XDR Explorer
          </h1>
          <p className="font-body text-body-md text-on-surface-secondary">
            Decode supported base64 Stellar XDR structures into JSON using{" "}
            <code className="font-mono text-mono-xs text-on-surface">
              @stellar/stellar-sdk
            </code>
            .
          </p>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl items-start">
          {/* Input Panel */}
          <section className="bg-surface-card border border-outline rounded-md p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-md">
              <label
                htmlFor="xdr-type"
                className="font-label text-label-md text-on-surface"
              >
                XDR Type
              </label>
              <select
                id="xdr-type"
                value={xdrType}
                onChange={(e) => {
                  setXdrType(e.target.value as SupportedStandaloneXdrType);
                  setErrorMsg(null);
                }}
                className="px-gutter-md py-1.5 rounded-sm bg-surface border border-outline font-mono text-mono-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              >
                {XDR_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="xdr-input"
                className="font-label text-label-md text-on-surface"
              >
                Base64 XDR payload
              </label>
              <textarea
                id="xdr-input"
                rows={9}
                value={xdrInput}
                onChange={(e) => {
                  setXdrInput(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                spellCheck={false}
                placeholder="Paste base64-encoded Stellar XDR..."
                className="w-full p-gutter-md rounded bg-surface border border-outline font-mono text-mono-sm text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
              />
            </div>

            {errorMsg && (
              <p
                role="alert"
                className="font-body text-body-sm text-on-error-container bg-error-container border border-outline rounded-sm px-gutter-md py-gutter-sm"
              >
                {errorMsg}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
              <button
                type="button"
                onClick={handleDecode}
                disabled={loading}
                className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded bg-primary text-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60 transition-opacity duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Play className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{loading ? "Decoding..." : "Decode XDR"}</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="px-gutter-md py-gutter-sm rounded bg-surface-elevated border border-outline font-label text-label-md text-on-surface-secondary hover:text-on-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Clear
              </button>
            </div>
          </section>

          {/* Decoded JSON Result Panel */}
          <section className="bg-surface-card border border-outline rounded-md overflow-hidden flex flex-col">
            <div className="px-gutter-lg py-gutter-sm bg-surface-sidebar border-b border-outline flex items-center justify-between gap-gutter-md">
              <span className="font-mono text-mono-xs text-on-surface">
                Decoded JSON
              </span>
              {decodedJson && (
                <CopyButton
                  value={decodedJson}
                  label="Copy JSON"
                  ariaLabel="Copy decoded XDR JSON"
                />
              )}
            </div>
            <pre className="p-gutter-lg font-mono text-mono-sm text-on-surface overflow-x-auto max-h-[520px] overflow-y-auto leading-relaxed">
              {decodedJson ??
                "// Paste base64 XDR and click Decode XDR to inspect its structure."}
            </pre>
          </section>
        </div>
      </main>
    </AppShell>
  );
}
