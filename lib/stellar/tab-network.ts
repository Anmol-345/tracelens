import { DEFAULT_NETWORK, isSupportedNetwork } from "@/lib/stellar/networks";
import type { Network } from "@/types/transaction";

const TAB_NETWORK_KEY = "tracelens.selectedNetwork.v1";
const TAB_NETWORK_EVENT = "tracelens:selectedNetworkChange";

export function subscribeSelectedNetwork(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(TAB_NETWORK_EVENT, onStoreChange);
  return () => window.removeEventListener(TAB_NETWORK_EVENT, onStoreChange);
}

export function getSelectedNetworkSnapshot(): Network {
  if (typeof window === "undefined") return DEFAULT_NETWORK;
  try {
    const saved = window.sessionStorage.getItem(TAB_NETWORK_KEY);
    return isSupportedNetwork(saved) ? saved : DEFAULT_NETWORK;
  } catch {
    return DEFAULT_NETWORK;
  }
}

export function getServerNetworkSnapshot(): Network {
  return DEFAULT_NETWORK;
}

export function setSelectedNetwork(next: Network): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(TAB_NETWORK_KEY, next);
    window.dispatchEvent(new Event(TAB_NETWORK_EVENT));
  } catch {
    // Ignore sessionStorage write errors
  }
}
