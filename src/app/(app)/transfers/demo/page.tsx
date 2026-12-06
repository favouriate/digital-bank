import type { Metadata } from "next";
import Link from "next/link";
import { SendMoneyView } from "@/features/transfers/components/send-money-view";

export const metadata: Metadata = { title: "Demo Send Money" };

export default function DemoTransfersPage() {
  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground">
        This transfer is simulated. <Link href="/transfers" className="text-primary underline">Open wallet transfers</Link>
      </p>
      <SendMoneyView />
    </>
  );
}
