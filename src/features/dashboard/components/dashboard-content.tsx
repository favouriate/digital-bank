import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { WalletActivity } from "@/features/wallets/components/wallet-activity";
import { TotalBalanceCard } from "./total-balance-card";

type DashboardContentProps = {
  balanceVisible: boolean;
  onToggleVisibility: () => void;
};

export function DashboardContent({ balanceVisible, onToggleVisibility }: DashboardContentProps) {
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-2 lg:items-start">
      <div className="min-w-0 space-y-4">
        <TotalBalanceCard balanceVisible={balanceVisible} onToggleVisibility={onToggleVisibility} />
        <Card>
          <CardHeader><CardTitle>Send money</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">Send NGN to another OpenPay wallet using its wallet ID.</p>
            <Link href="/transfers" className={buttonVariants({ variant: "outline" })}>Start a transfer</Link>
          </CardContent>
        </Card>
      </div>
      <Card className="min-w-0">
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>Recent transactions</CardTitle>
          <Link href="/transactions" className="text-sm font-medium text-primary hover:underline">View all</Link>
        </CardHeader>
        <CardContent><WalletActivity compact /></CardContent>
      </Card>
    </div>
  );
}
