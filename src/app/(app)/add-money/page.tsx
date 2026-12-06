import type { Metadata } from "next";
import { FundingView } from "@/features/add-money/live/funding-view";

export const metadata: Metadata = { title: "Add Money" };

export default function AddMoneyPage() {
  return <FundingView />;
}
