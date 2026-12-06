import type { Metadata } from "next";
import { LiveTransferView } from "@/features/transfers/live/live-transfer-view";

export const metadata: Metadata = { title: "Wallet Transfers" };

export default function TransfersPage() {
  return <LiveTransferView />;
}
