import { describe, expect, it } from "vitest";
import {
  NETWORK_CONFIGS,
  getNetworkConfig,
  isSupportedNetwork,
} from "@/lib/stellar/networks";

describe("network allowlist configuration", () => {
  it("resolves mainnet only to the approved Mainnet RPC endpoint", () => {
    const cfg = getNetworkConfig("mainnet");
    expect(cfg?.rpcUrl).toBe("https://mainnet.sorobanrpc.com");
    expect(NETWORK_CONFIGS.mainnet.rpcUrl).toBe("https://mainnet.sorobanrpc.com");
  });

  it("resolves testnet only to the approved Testnet RPC endpoint", () => {
    const cfg = getNetworkConfig("testnet");
    expect(cfg?.rpcUrl).toBe("https://soroban-testnet.stellar.org");
    expect(NETWORK_CONFIGS.testnet.rpcUrl).toBe(
      "https://soroban-testnet.stellar.org"
    );
  });

  it("rejects unknown networks or custom URLs", () => {
    expect(isSupportedNetwork("futurenet")).toBe(false);
    expect(isSupportedNetwork("https://evil.example.com")).toBe(false);
    expect(getNetworkConfig("futurenet")).toBeNull();
    expect(getNetworkConfig(null)).toBeNull();
  });
});
