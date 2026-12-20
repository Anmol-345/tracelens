"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Binary, ExternalLink, Search } from "lucide-react";
import { AppShell } from "@/components/app-shell/AppShell";
import {
  ERROR_REFERENCE_CATALOG,
  type ErrorReferenceEntry,
} from "@/lib/analysis/error-catalog";

interface ErrorReferenceClientProps {
  initialSelectedId?: string;
}

const CATEGORIES = [
  "All",
  "Authorization",
  "Contract",
  "Wasm VM",
  "Storage",
  "Resource and budget",
  "Host errors",
  "RPC & Lifecycle",
] as const;

export function ErrorReferenceClient({
  initialSelectedId,
}: ErrorReferenceClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] =
    useState<(typeof CATEGORIES)[number]>("All");

  const defaultSelected =
    ERROR_REFERENCE_CATALOG.find((e) => e.id === initialSelectedId)?.id ??
    ERROR_REFERENCE_CATALOG[0].id;
  const [selectedId, setSelectedId] = useState<string>(defaultSelected);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ERROR_REFERENCE_CATALOG.filter((entry) => {
      const catOk =
        selectedCategory === "All" || entry.category === selectedCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        entry.code.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entry.explanation.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

  const activeEntry: ErrorReferenceEntry =
    filteredEntries.find((e) => e.id === selectedId) ??
    filteredEntries[0] ??
    ERROR_REFERENCE_CATALOG[0];

  return (
    <AppShell
      title="Error Reference"
      activeNav="reference"
      headerRight={
        <div className="flex items-center gap-gutter-md">
          <span className="hidden sm:inline-flex items-center px-gutter-sm py-0.5 rounded-sm bg-surface-card border border-outline font-label text-label-sm text-on-surface-secondary">
            Curated reference
          </span>
          <Link
            href="/xdr-explorer"
            className="inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded-sm text-on-surface-secondary hover:text-on-surface transition-colors duration-state-change"
          >
            <Binary className="w-4 h-4" aria-hidden="true" />
            <span className="font-label text-label-md">XDR Explorer</span>
          </Link>
        </div>
      }
    >
      <main className="flex-1 p-gutter-lg sm:p-gutter-xl max-w-6xl w-full mx-auto flex flex-col gap-gutter-xl">
        <section className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-on-surface">
            Error Reference
          </h1>
          <p className="font-body text-body-md text-on-surface-secondary">
            Understand common Soroban errors and what to investigate. Curated
            developer reference, not a claim about any specific transaction.
          </p>
        </section>

        {/* Search & Category Filters */}
        <section className="flex flex-col gap-gutter-md">
          <div className="relative max-w-xl">
            <span
              aria-hidden="true"
              className="absolute left-gutter-md top-1/2 -translate-y-1/2 text-on-surface-muted pointer-events-none"
            >
              <Search className="w-4 h-4" />
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search Soroban error reference"
              placeholder="Search error code or description (e.g. ExistingValue, Budget)..."
              className="w-full pl-9 pr-gutter-md py-gutter-sm rounded bg-surface-card border border-outline font-body text-body-md text-on-surface placeholder:text-on-surface-muted focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none"
            />
          </div>

          <div
            className="flex flex-wrap items-center gap-gutter-xs"
            role="group"
            aria-label="Error categories"
          >
            {CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-gutter-md py-1 rounded-sm border font-label text-label-md transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    active
                      ? "bg-primary-container text-on-primary-container border-outline"
                      : "bg-surface-card text-on-surface-secondary border-outline hover:text-on-surface"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </section>

        {/* Master-Detail Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-gutter-xl items-start">
          {/* Table (3 cols) */}
          <div className="lg:col-span-3 bg-surface-card border border-outline rounded-md overflow-hidden">
            {filteredEntries.length === 0 ? (
              <div className="p-gutter-xl text-center font-body text-body-sm text-on-surface-secondary">
                No reference entries match your search.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline bg-surface-sidebar">
                      <th className="py-gutter-md px-gutter-lg font-label text-label-md text-on-surface-secondary">
                        Error code
                      </th>
                      <th className="py-gutter-md px-gutter-lg font-label text-label-md text-on-surface-secondary">
                        Category
                      </th>
                      <th className="py-gutter-md px-gutter-lg font-label text-label-md text-on-surface-secondary">
                        Severity
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline">
                    {filteredEntries.map((entry) => {
                      const isSelected = activeEntry.id === entry.id;
                      const badgeStyle =
                        entry.severity === "Resource" ||
                        entry.severity === "Lifecycle"
                          ? "bg-warning-container text-on-warning-container"
                          : "bg-error-container text-on-error-container";

                      return (
                        <tr
                          key={entry.id}
                          onClick={() => setSelectedId(entry.id)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setSelectedId(entry.id);
                            }
                          }}
                          tabIndex={0}
                          aria-selected={isSelected}
                          className={`cursor-pointer transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary ${
                            isSelected
                              ? "bg-surface-elevated"
                              : "hover:bg-surface-elevated/60"
                          }`}
                        >
                          <td className="py-gutter-md px-gutter-lg">
                            <div className="flex flex-col gap-0.5">
                              <span className="font-mono text-mono-sm text-on-surface">
                                {entry.code}
                              </span>
                              <span className="font-body text-body-sm text-on-surface-secondary">
                                {entry.summary}
                              </span>
                            </div>
                          </td>
                          <td className="py-gutter-md px-gutter-lg font-label text-label-md text-on-surface-secondary">
                            {entry.category}
                          </td>
                          <td className="py-gutter-md px-gutter-lg">
                            <span
                              className={`px-gutter-sm py-0.5 rounded-sm border border-outline font-label text-label-sm ${badgeStyle}`}
                            >
                              {entry.severity}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Detail Panel (2 cols) */}
          <aside
            aria-label="Selected error details"
            className="lg:col-span-2 bg-surface-card border border-outline rounded-md p-gutter-xl flex flex-col gap-gutter-lg"
          >
            <div className="flex flex-col gap-gutter-xs pb-gutter-md border-b border-outline">
              <span className="font-label text-label-sm text-on-primary-container">
                {activeEntry.category}
              </span>
              <h2 className="font-mono text-headline-sm text-on-surface break-all">
                {activeEntry.code}
              </h2>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-label text-label-md text-on-surface">
                Explanation
              </h3>
              <p className="font-body text-body-sm text-on-surface-secondary text-pretty">
                {activeEntry.explanation}
              </p>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-label text-label-md text-on-surface">
                Common causes
              </h3>
              <ul className="list-disc pl-4 flex flex-col gap-1 font-body text-body-sm text-on-surface-secondary">
                {activeEntry.commonCauses.map((cause) => (
                  <li key={cause}>{cause}</li>
                ))}
              </ul>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <h3 className="font-label text-label-md text-on-surface">
                Suggested debugging steps
              </h3>
              <ol className="list-decimal pl-4 flex flex-col gap-1 font-body text-body-sm text-on-surface-secondary">
                {activeEntry.suggestedSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>

            <div className="pt-gutter-sm border-t border-outline">
              <a
                href={activeEntry.docsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-gutter-xs font-label text-label-md text-on-primary-container hover:underline"
              >
                <span>{activeEntry.docsLabel}</span>
                <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </aside>
        </div>
      </main>
    </AppShell>
  );
}
