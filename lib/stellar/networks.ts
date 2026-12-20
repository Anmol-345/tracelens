import { Networks } from "@stellar/stellar-sdk";
import type { Network } from "@/types/transaction";

export interface NetworkConfig {
  id: Network;
  label: string;
  rpcUrl: string;
  passphrase: string;
  description: string;
}

export const NETWORK_CONFIGS: Readonly<Record<Network, NetworkConfig>> = {
  mainnet: {
    id: "mainnet",
    label: "Mainnet",
    rpcUrl: "https://mainnet.sorobanrpc.com",
    passphrase: Networks.PUBLIC,
    description: "Stellar Public Network Soroban RPC",
  },
  testnet: {
    id: "testnet",
    label: "Testnet",
    rpcUrl: "https://soroban-testnet.stellar.org",
    passphrase: Networks.TESTNET,
    description: "Stellar Testnet Soroban RPC",
  },
} as const;

export const DEFAULT_NETWORK: Network = "testnet";

export function isSupportedNetwork(value: unknown): value is Network {
  return value === "mainnet" || value === "testnet";
}

export function getNetworkConfig(network: unknown): NetworkConfig | null {
  if (!isSupportedNetwork(network)) {
    return null;
  }
  return NETWORK_CONFIGS[network];
}
