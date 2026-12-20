"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import {
  LayoutDashboard,
  ScanSearch,
  History,
  BookOpen,
  Binary,
  Settings,
  Menu,
  X,
  HelpCircle,
} from "lucide-react";
import type { Network } from "@/types/transaction";
import { NetworkBadge } from "@/components/ui/StatusBadge";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface AppShellProps {
  title: string;
  breadcrumbs?: BreadcrumbItem[];
  activeNav?: "dashboard" | "inspector" | "history" | "reference" | "xdr" | "settings";
  networkBadge?: Network;
  headerRight?: ReactNode;
  children: ReactNode;
}

export function AppShell({
  title,
  breadcrumbs,
  activeNav = "dashboard",
  networkBadge,
  headerRight,
  children,
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const resolvedActive = activeNav;

  const navItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      href: "/",
      icon: LayoutDashboard,
    },
    {
      id: "inspector",
      label: "Transaction Inspector",
      href: "/transactions",
      icon: ScanSearch,
    },
    {
      id: "history",
      label: "Recent Analyses",
      href: "/#recent-analyses",
      icon: History,
    },
    {
      id: "reference",
      label: "Error Reference",
      href: "/error-reference",
      icon: BookOpen,
    },
    {
      id: "xdr",
      label: "XDR Explorer",
      href: "/xdr-explorer",
      icon: Binary,
    },
  ] as const;

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-surface/80 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Fixed Left Sidebar (240px) */}
      <aside
        aria-label="Sidebar"
        className={`fixed inset-y-0 left-0 z-50 w-60 shrink-0 bg-surface-sidebar border-r border-outline flex flex-col justify-between transition-transform duration-surface-enter ease-surface-enter md:static md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col gap-gutter-xl p-gutter-lg">
          {/* Brand Header */}
          <div className="flex items-center justify-between px-gutter-sm pt-gutter-xs">
            <Link
              href="/"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-gutter-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
            >
              <span className="w-7 h-7 rounded-sm bg-primary-container border border-outline flex items-center justify-center text-primary">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m21 21-4.3-4.3" />
                  <path d="M11 8v6" />
                  <path d="M8 11h6" />
                </svg>
              </span>
              <span className="font-headline text-headline-sm text-on-surface">
                TraceLens
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation"
              className="md:hidden p-1 rounded-sm text-on-surface-secondary hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Primary Navigation */}
          <nav aria-label="Primary navigation" className="flex flex-col gap-gutter-xs">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = resolvedActive === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isActive
                      ? "bg-primary-container text-on-primary-container border border-outline"
                      : "text-on-surface-secondary hover:text-on-surface hover:bg-surface-card border border-transparent"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${isActive ? "text-primary" : ""}`}
                    aria-hidden="true"
                  />
                  <span className="font-label text-label-lg">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Bottom */}
        <div className="flex flex-col gap-gutter-md p-gutter-lg border-t border-outline">
          <Link
            href="/settings"
            onClick={() => setSidebarOpen(false)}
            aria-current={resolvedActive === "settings" ? "page" : undefined}
            className={`flex items-center gap-gutter-md px-gutter-md py-gutter-sm rounded transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              resolvedActive === "settings"
                ? "bg-primary-container text-on-primary-container border border-outline"
                : "text-on-surface-secondary hover:text-on-surface hover:bg-surface-card border border-transparent"
            }`}
          >
            <Settings
              className={`w-4 h-4 shrink-0 ${resolvedActive === "settings" ? "text-primary" : ""}`}
              aria-hidden="true"
            />
            <span className="font-label text-label-lg">Settings</span>
          </Link>
          <div className="px-gutter-md flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-secondary">
              Stellar Soroban RPC
            </span>
            <span className="font-mono text-mono-xs text-on-surface-muted">
              Read-only · Session-only
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="h-14 border-b border-outline bg-surface px-gutter-lg sm:px-gutter-xl flex items-center justify-between gap-gutter-lg shrink-0">
          <div className="flex items-center gap-gutter-sm sm:gap-gutter-md min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="md:hidden p-1.5 rounded-sm bg-surface-card border border-outline text-on-surface-secondary hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Menu className="w-4 h-4" />
            </button>
            {breadcrumbs && breadcrumbs.length > 0 ? (
              <nav
                aria-label="Breadcrumb"
                className="flex items-center gap-gutter-xs text-label-md font-label min-w-0 overflow-hidden"
              >
                {breadcrumbs.map((crumb, idx) => {
                  const isLast = idx === breadcrumbs.length - 1;
                  return (
                    <span
                      key={crumb.label}
                      className={`flex items-center gap-gutter-xs ${
                        isLast ? "min-w-0 overflow-hidden" : "shrink-0"
                      }`}
                    >
                      {idx > 0 && (
                        <span
                          className="text-on-surface-secondary shrink-0"
                          aria-hidden="true"
                        >
                          /
                        </span>
                      )}
                      {crumb.href ? (
                        <Link
                          href={crumb.href}
                          className="text-on-surface-secondary hover:text-on-surface transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm whitespace-nowrap"
                        >
                          {crumb.label}
                        </Link>
                      ) : (
                        <span className="text-on-surface truncate">
                          {crumb.label}
                        </span>
                      )}
                    </span>
                  );
                })}
              </nav>
            ) : (
              <span className="font-label text-label-lg text-on-surface truncate">
                {title}
              </span>
            )}
          </div>

          <div className="flex items-center gap-gutter-md shrink-0">
            {networkBadge && <NetworkBadge network={networkBadge} />}
            {headerRight}
            <Link
              href="/error-reference"
              className="inline-flex items-center gap-1.5 px-gutter-sm py-1 rounded-sm text-on-surface-secondary hover:text-on-surface transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <HelpCircle className="w-4 h-4" aria-hidden="true" />
              <span className="font-label text-label-md">Docs</span>
            </Link>
          </div>
        </header>

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 flex flex-col">{children}</div>
      </div>
    </div>
  );
}
