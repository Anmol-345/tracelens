import { describe, expect, it } from "vitest";
import {
  MAX_HISTORY_ENTRIES,
  SESSION_HISTORY_KEY,
  addSessionHistoryEntry,
  clearSessionHistory,
  readSessionHistory,
  recordTransactionInSessionHistory,
  type StorageLike,
} from "@/lib/history/session-history";
import { normalizeTransactionResponse } from "@/lib/stellar/normalize-transaction";

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe("session history storage", () => {
  it("adds, deduplicates by (network, hash), and moves most recent to top", () => {
    const storage = createMemoryStorage();
    const h1 = "1".repeat(64);
    const h2 = "2".repeat(64);

    addSessionHistoryEntry(
      {
        network: "testnet",
        hash: h1,
        inspectedAt: "2026-01-01T00:00:00.000Z",
        status: "SUCCESS",
        label: "op1",
      },
      storage
    );
    addSessionHistoryEntry(
      {
        network: "mainnet",
        hash: h1,
        inspectedAt: "2026-01-01T00:01:00.000Z",
        status: "FAILED",
        label: "op2",
      },
      storage
    );
    addSessionHistoryEntry(
      {
        network: "testnet",
        hash: h2,
        inspectedAt: "2026-01-01T00:02:00.000Z",
        status: "NOT_FOUND",
        label: "Not found",
      },
      storage
    );
    // Re-add (testnet, h1) -> should deduplicate and move to top
    const final = addSessionHistoryEntry(
      {
        network: "testnet",
        hash: h1.toUpperCase(),
        inspectedAt: "2026-01-01T00:03:00.000Z",
        status: "SUCCESS",
        label: "op1-updated",
      },
      storage
    );

    expect(final).toHaveLength(3);
    expect(final[0].hash).toBe(h1);
    expect(final[0].network).toBe("testnet");
    expect(final[0].label).toBe("op1-updated");
  });

  it("caps history at 20 entries and clears cleanly", () => {
    const storage = createMemoryStorage();
    for (let i = 0; i < 25; i++) {
      const hex = i.toString(16).padStart(2, "0");
      const hash = hex.repeat(32);
      addSessionHistoryEntry(
        {
          network: "testnet",
          hash,
          inspectedAt: `2026-01-01T00:00:${String(i).padStart(2, "0")}.000Z`,
          status: "SUCCESS",
          label: `tx-${i}`,
        },
        storage
      );
    }

    const items = readSessionHistory(storage);
    expect(items).toHaveLength(MAX_HISTORY_ENTRIES);
    clearSessionHistory(storage);
    expect(readSessionHistory(storage)).toEqual([]);
  });

  it("handles malformed JSON in storage without crashing", () => {
    const storage = createMemoryStorage();
    storage.setItem(SESSION_HISTORY_KEY, "{not valid json!!!");
    expect(readSessionHistory(storage)).toEqual([]);

    storage.setItem(
      SESSION_HISTORY_KEY,
      JSON.stringify([{ bad: "entry" }, null, 42])
    );
    expect(readSessionHistory(storage)).toEqual([]);
  });

  it("does not store raw RPC payloads in session history", () => {
    const storage = createMemoryStorage();
    const tx = normalizeTransactionResponse("testnet", "c".repeat(64), {
      status: "SUCCESS",
      envelopeXdr: "AAAA_SECRET_RAW_PAYLOAD",
      resultXdr: "BBBB_SECRET_RAW_RESULT",
    });

    recordTransactionInSessionHistory(tx, storage);
    const serialized = storage.getItem(SESSION_HISTORY_KEY) ?? "";
    expect(serialized).not.toContain("AAAA_SECRET_RAW_PAYLOAD");
    expect(serialized).not.toContain("BBBB_SECRET_RAW_RESULT");
    expect(serialized).not.toContain("responseJson");
  });

  it("enforces max capacity of 20 after 22 additions and moves deduplicated older entry to top", () => {
    const storage = createMemoryStorage();
    for (let i = 0; i < 22; i++) {
      const hex = i.toString(16).padStart(2, "0");
      addSessionHistoryEntry(
        {
          network: i % 2 === 0 ? "mainnet" : "testnet",
          hash: hex.repeat(32),
          inspectedAt: `2026-01-01T00:00:${String(i).padStart(2, "0")}.000Z`,
          status: "SUCCESS",
          label: `entry-${i}`,
        },
        storage
      );
    }

    const beforeDedupe = readSessionHistory(storage);
    expect(beforeDedupe).toHaveLength(MAX_HISTORY_ENTRIES);
    // Entry 0 and 1 were evicted; oldest remaining is index 2
    const oldestRemaining = beforeDedupe[MAX_HISTORY_ENTRIES - 1];
    expect(oldestRemaining.label).toBe("entry-2");

    // Re-inspecting oldestRemaining moves it to index 0 without exceeding 20
    const afterDedupe = addSessionHistoryEntry(
      {
        network: oldestRemaining.network,
        hash: oldestRemaining.hash,
        inspectedAt: "2026-01-01T01:00:00.000Z",
        status: "FAILED",
        label: "entry-2-reinspected",
      },
      storage
    );

    expect(afterDedupe).toHaveLength(MAX_HISTORY_ENTRIES);
    expect(afterDedupe[0].hash).toBe(oldestRemaining.hash);
    expect(afterDedupe[0].label).toBe("entry-2-reinspected");
  });
});
