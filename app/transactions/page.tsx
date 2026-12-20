import { DashboardClient } from "@/components/dashboard/DashboardClient";

export default function TransactionInspectorIndexPage() {
  return (
    <DashboardClient
      pageTitle="Transaction Inspector"
      activeNav="inspector"
      heading="Inspect a Soroban transaction"
      subheading="Choose Mainnet or Testnet and enter a 64-character hexadecimal transaction hash, or reopen one from your current session."
    />
  );
}
