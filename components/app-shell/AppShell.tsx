"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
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

  const workspaceNavItems = [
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
      href: "/history",
      icon: History,
    },
  ] as const;

  const utilityNavItems = [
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

  const renderNavLink = (item: {
    id: AppShellProps["activeNav"];
    label: string;
    href: string;
    icon: typeof LayoutDashboard;
  }) => {
    const Icon = item.icon;
    const isActive = resolvedActive === item.id;
    return (
      <Link
        key={item.id}
        href={item.href}
        onClick={() => setSidebarOpen(false)}
        aria-current={isActive ? "page" : undefined}
        className={`group relative flex items-center gap-gutter-md px-gutter-md py-2 rounded transition-all duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
          isActive
            ? "bg-primary-container/75 text-on-primary-container border border-primary/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
            : "text-on-surface-secondary hover:text-on-surface hover:bg-surface-card/90 border border-transparent"
        }`}
      >
        <span
          aria-hidden="true"
          className={`w-0.5 h-4 rounded-full transition-opacity duration-state-change ${
            isActive ? "bg-primary opacity-100" : "bg-primary opacity-0 group-hover:opacity-40"
          }`}
        />
        <Icon
          className={`w-4 h-4 shrink-0 transition-colors duration-state-change ${
            isActive
              ? "text-primary"
              : "text-on-surface-muted group-hover:text-on-surface-secondary"
          }`}
          aria-hidden="true"
        />
        <span className="font-label text-label-lg truncate">{item.label}</span>
      </Link>
    );
  };

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-surface/75 backdrop-blur-xs z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sleek Left Sidebar (256px) */}
      <aside
        aria-label="Sidebar"
        className={`fixed inset-y-0 left-0 z-50 w-64 shrink-0 bg-surface-sidebar border-r border-outline flex flex-col justify-between transition-transform duration-surface-enter ease-surface-enter md:sticky md:top-0 md:h-screen md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-gutter-lg p-gutter-lg">
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-gutter-sm pb-gutter-md border-b border-outline/80">
            <Link
              href="/"
              onClick={() => setSidebarOpen(false)}
              className="flex items-center gap-gutter-md min-w-0 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-sm"
            >
              <span className="w-9 h-9 rounded-md bg-surface-card border border-outline group-hover:border-primary/40 transition-colors duration-state-change flex items-center justify-center overflow-hidden shrink-0 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
                <Image
                  src="/tracelens-logo.png"
                  alt="TraceLens logo"
                  width={36}
                  height={36}
                  priority
                  className="w-full h-full object-contain scale-150"
                />
              </span>
              <span className="flex flex-col min-w-0">
                <span className="font-headline text-headline-sm text-on-surface tracking-tight leading-tight">
                  TraceLens
                </span>
                <span className="font-mono text-[11px] text-on-surface-muted leading-tight">
                  Soroban Debugger
                </span>
              </span>
            </Link>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation"
              className="md:hidden p-1.5 rounded-sm bg-surface-card border border-outline text-on-surface-secondary hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Primary Navigation */}
          <nav
            aria-label="Primary navigation"
            className="flex flex-col gap-gutter-lg"
          >
            <div className="flex flex-col gap-gutter-xs">
              <span className="px-gutter-sm font-label text-[11px] uppercase tracking-wider text-on-surface-muted">
                Workspace
              </span>
              <div className="flex flex-col gap-1">
                {workspaceNavItems.map(renderNavLink)}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <span className="px-gutter-sm font-label text-[11px] uppercase tracking-wider text-on-surface-muted">
                Developer Tools
              </span>
              <div className="flex flex-col gap-1">
                {utilityNavItems.map(renderNavLink)}
              </div>
            </div>
          </nav>
        </div>

        {/* Sidebar Bottom */}
        <div className="flex flex-col gap-gutter-md p-gutter-lg border-t border-outline/80 bg-surface-sidebar">
          <Link
            href="/settings"
            onClick={() => setSidebarOpen(false)}
            aria-current={resolvedActive === "settings" ? "page" : undefined}
            className={`group relative flex items-center gap-gutter-md px-gutter-md py-2 rounded transition-all duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
              resolvedActive === "settings"
                ? "bg-primary-container/75 text-on-primary-container border border-primary/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
                : "text-on-surface-secondary hover:text-on-surface hover:bg-surface-card/90 border border-transparent"
            }`}
          >
            <span
              aria-hidden="true"
              className={`w-0.5 h-4 rounded-full transition-opacity duration-state-change ${
                resolvedActive === "settings"
                  ? "bg-primary opacity-100"
                  : "bg-primary opacity-0 group-hover:opacity-40"
              }`}
            />
            <Settings
              className={`w-4 h-4 shrink-0 transition-colors duration-state-change ${
                resolvedActive === "settings"
                  ? "text-primary"
                  : "text-on-surface-muted group-hover:text-on-surface-secondary"
              }`}
              aria-hidden="true"
            />
            <span className="font-label text-label-lg">Settings</span>
          </Link>

          <div className="bg-surface-card/70 border border-outline rounded-md px-gutter-md py-gutter-sm flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span
                className="w-1.5 h-1.5 rounded-full bg-primary shrink-0"
                aria-hidden="true"
              />
              <span className="font-label text-label-sm text-on-surface">
                Stellar Soroban RPC
              </span>
            </div>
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
