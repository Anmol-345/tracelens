import type {
  HistoryEntry,
  Network,
  TransactionInspectSuccess,
  TransactionStatus,
} from "@/types/transaction";

export const SESSION_HISTORY_KEY = "tracelens.sessionHistory.v1";
export const SESSION_HISTORY_EVENT = "tracelens:sessionHistoryChange";
export const MAX_HISTORY_ENTRIES = 20;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function isValidStatus(value: unknown): value is TransactionStatus {
  return (
    value === "SUCCESS" ||
    value === "FAILED" ||
    value === "NOT_FOUND" ||
    value === "UNKNOWN"
  );
}

function isValidNetwork(value: unknown): value is Network {
  return value === "mainnet" || value === "testnet";
}

function isValidHistoryEntry(item: unknown): item is HistoryEntry {
  if (!item || typeof item !== "object" || Array.isArray(item)) return false;
  const record = item as Record<string, unknown>;
  return (
    isValidNetwork(record.network) &&
    typeof record.hash === "string" &&
    record.hash.length === 64 &&
    typeof record.inspectedAt === "string" &&
    isValidStatus(record.status) &&
    typeof record.label === "string"
  );
}

export function readSessionHistory(
  storage: StorageLike | null = getDefaultStorage()
): HistoryEntry[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(SESSION_HISTORY_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidHistoryEntry).slice(0, MAX_HISTORY_ENTRIES);
  } catch {
    return [];
  }
}

export function createHistoryLabel(tx: TransactionInspectSuccess): string {
  if (tx.summary.functionName) {
    return tx.summary.functionName;
  }
  if (tx.summary.operations && tx.summary.operations.length > 0) {
    return tx.summary.operations[0].type;
  }
  if (tx.status === "NOT_FOUND") {
    return "Not found on RPC";
  }
  return tx.status;
}

export function addSessionHistoryEntry(
  entry: HistoryEntry,
  storage: StorageLike | null = getDefaultStorage()
): HistoryEntry[] {
  const existing = readSessionHistory(storage);
  const filtered = existing.filter(
    (item) =>
      !(
        item.network === entry.network &&
        item.hash.toLowerCase() === entry.hash.toLowerCase()
      )
  );
  const normalizedEntry: HistoryEntry = {
    network: entry.network,
    hash: entry.hash.toLowerCase(),
    inspectedAt: entry.inspectedAt,
    status: entry.status,
    label: entry.label,
  };
  const next = [normalizedEntry, ...filtered].slice(0, MAX_HISTORY_ENTRIES);

  if (storage) {
    try {
      storage.setItem(SESSION_HISTORY_KEY, JSON.stringify(next));
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event(SESSION_HISTORY_EVENT));
      }
    } catch {
      // Ignore quota or private-mode sessionStorage errors
    }
  }
  return next;
}

export function recordTransactionInSessionHistory(
  tx: TransactionInspectSuccess,
  storage: StorageLike | null = getDefaultStorage()
): HistoryEntry[] {
  return addSessionHistoryEntry(
    {
      network: tx.network,
      hash: tx.hash,
      inspectedAt: new Date().toISOString(),
      status: tx.status,
      label: createHistoryLabel(tx),
    },
    storage
  );
}

export function clearSessionHistory(
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.removeItem(SESSION_HISTORY_KEY);
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event(SESSION_HISTORY_EVENT));
    }
  } catch {
    // Ignore storage removal errors
  }
}

export function subscribeSessionHistory(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  window.addEventListener(SESSION_HISTORY_EVENT, onStoreChange);
  window.addEventListener("storage", onStoreChange);
  return () => {
    window.removeEventListener(SESSION_HISTORY_EVENT, onStoreChange);
    window.removeEventListener("storage", onStoreChange);
  };
}

let cachedRawSnapshot: string | null = null;
let cachedParsedSnapshot: HistoryEntry[] = [];
const EMPTY_HISTORY: HistoryEntry[] = [];

export function getSessionHistorySnapshot(): HistoryEntry[] {
  if (typeof window === "undefined") return EMPTY_HISTORY;
  try {
    const raw = window.sessionStorage.getItem(SESSION_HISTORY_KEY);
    if (raw === cachedRawSnapshot) {
      return cachedParsedSnapshot;
    }
    cachedRawSnapshot = raw;
    cachedParsedSnapshot = readSessionHistory();
    return cachedParsedSnapshot;
  } catch {
    return EMPTY_HISTORY;
  }
}

export function getServerHistorySnapshot(): HistoryEntry[] {
  return EMPTY_HISTORY;
}
