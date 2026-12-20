import { NextResponse, connection } from "next/server";
import { getAiConfigStatus } from "@/lib/analysis/ai-provider";
import { NETWORK_CONFIGS } from "@/lib/stellar/networks";

export async function GET() {
  await connection();
  return NextResponse.json(
    {
      ai: getAiConfigStatus(),
      networks: [
        {
          id: NETWORK_CONFIGS.mainnet.id,
          label: NETWORK_CONFIGS.mainnet.label,
          rpcUrl: NETWORK_CONFIGS.mainnet.rpcUrl,
          description: NETWORK_CONFIGS.mainnet.description,
        },
        {
          id: NETWORK_CONFIGS.testnet.id,
          label: NETWORK_CONFIGS.testnet.label,
          rpcUrl: NETWORK_CONFIGS.testnet.rpcUrl,
          description: NETWORK_CONFIGS.testnet.description,
        },
      ],
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
