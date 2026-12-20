"use client";

import Link from "next/link";
import { ExternalLink, ShieldCheck, Sparkles } from "lucide-react";
import type { TransactionInspectSuccess } from "@/types/transaction";

interface GuidanceAndAiPanelProps {
  transaction: TransactionInspectSuccess;
}

export function GuidanceAndAiPanel({ transaction }: GuidanceAndAiPanelProps) {
  const { guidance } = transaction;

  return (
    <div className="flex flex-col gap-gutter-xl">
      {/* Deterministic Evidence-Based Guidance */}
      <section className="bg-surface-card border border-outline rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center gap-gutter-sm">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
              <h2 className="font-headline text-headline-md text-on-surface">
                {guidance.title}
              </h2>
            </div>
            <p className="font-body text-body-sm text-on-surface-secondary">
              {guidance.interpretation}
            </p>
          </div>
          <div className="flex items-center gap-gutter-xs shrink-0">
            <span className="px-gutter-sm py-0.5 rounded-sm bg-primary-container text-on-primary-container border border-outline font-label text-label-sm">
              Deterministic
            </span>
            <span className="px-gutter-sm py-0.5 rounded-sm bg-surface-elevated text-on-surface-secondary border border-outline font-mono text-mono-xs">
              confidence: {guidance.confidence}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          <div className="bg-surface border border-outline rounded p-gutter-lg flex flex-col gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface">
              Observed evidence
            </span>
            <ul className="list-disc pl-4 flex flex-col gap-1 font-body text-body-sm text-on-surface-secondary">
              {guidance.observedEvidence.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <div className="pt-gutter-xs flex flex-wrap gap-1.5">
              {guidance.evidencePaths.map((path) => (
                <code
                  key={path}
                  className="px-1.5 py-0.5 rounded-sm bg-surface-elevated border border-outline font-mono text-mono-xs text-on-primary-container"
                >
                  {path}
                </code>
              ))}
            </div>
          </div>

          <div className="bg-surface border border-outline rounded p-gutter-lg flex flex-col gap-gutter-sm">
            <span className="font-label text-label-md text-on-surface">
              Suggested next checks
            </span>
            <ol className="flex flex-col gap-gutter-sm">
              {guidance.nextChecks.map((step, idx) => (
                <li key={step.title} className="flex items-start gap-gutter-sm">
                  <span className="w-5 h-5 rounded-full bg-surface-elevated border border-outline font-mono text-mono-xs text-on-surface flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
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
          </div>
        </div>

        <div className="pt-gutter-sm border-t border-outline flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-lg">
            {guidance.docsLinks.map((doc) => (
              <a
                key={doc.url}
                href={doc.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-gutter-xs font-label text-label-md text-on-primary-container hover:underline"
              >
                <span>{doc.label}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            ))}
          </div>
          {guidance.matchedReferenceId && (
            <Link
              href={`/error-reference?id=${encodeURIComponent(guidance.matchedReferenceId)}`}
              className="font-label text-label-md text-on-primary-container hover:underline"
            >
              Open in Error Reference →
            </Link>
          )}
        </div>
      </section>

      {/* AI-powered insights (Coming soon) */}
      <section
        aria-labelledby="ai-insights-heading"
        className="bg-surface-card border border-outline rounded-md p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-7 h-7 rounded-sm bg-primary-container border border-outline flex items-center justify-center text-primary shrink-0">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            </span>
            <h3
              id="ai-insights-heading"
              className="font-headline text-headline-sm text-on-surface"
            >
              AI-powered insights
            </h3>
          </div>
          <span className="px-gutter-sm py-0.5 rounded-sm bg-primary-container text-on-primary-container border border-outline font-label text-label-sm shrink-0">
            Coming soon
          </span>
        </div>

        <p className="font-body text-body-sm text-on-surface-secondary max-w-3xl text-pretty">
          We&apos;re working on AI-assisted explanations for Soroban transaction
          failures, execution behaviour, and diagnostic events. Until then,
          use TraceLens&apos;s deterministic analysis and diagnostic evidence
          for reliable debugging.
        </p>
      </section>
    </div>
  );
}
