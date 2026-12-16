"use client";

import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { authSessionOptions } from "@/features/auth/lib/auth-session";
import { myWalletOptions } from "@/features/wallets/lib/wallet-queries";
import { formatNaira } from "@/features/wallets/lib/wallet-schema";

import { QuickActions } from "./quick-actions";

type TotalBalanceCardProps = {
  balanceVisible: boolean;
  onToggleVisibility: () => void;
};

export function TotalBalanceCard({
  balanceVisible,
  onToggleVisibility,
}: TotalBalanceCardProps) {
  const session = useQuery(authSessionOptions);
  const userId = session.isSuccess ? session.data?.user.id : undefined;
  const wallet = useQuery(myWalletOptions(userId));
  const balance = userId && wallet.isSuccess ? (wallet.data?.balance ?? "0.0000") : undefined;
  const gradientControlClassName =
    "text-balance-foreground hover:bg-balance-foreground/10 hover:text-balance-foreground focus-visible:ring-balance-foreground/80 focus-visible:ring-offset-0";

  return (
    <Card className="gap-0 rounded-2xl border-0 bg-linear-to-br from-balance-from to-balance-to py-5 text-balance-foreground ring-0 lg:py-3">
      <CardContent className="flex flex-col gap-6 lg:gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1">
              <p className="text-sm font-medium text-balance-foreground/85">
                Total Balance
              </p>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className={`size-11 min-h-11 min-w-11 ${gradientControlClassName}`}
                disabled={balance === undefined}
                aria-pressed={balanceVisible}
                aria-label={balanceVisible ? "Hide balance" : "Show balance"}
                onClick={onToggleVisibility}
              >
                {balanceVisible ? (
                  <Eye className="size-4" aria-hidden="true" />
                ) : (
                  <EyeOff className="size-4" aria-hidden="true" />
                )}
              </Button>
            </div>
            <div aria-live="polite" className="min-w-0">
              {wallet.isError ? (
                <>
                  <p role="alert" className="text-sm">Unable to load your wallet balance.</p>
                  <Button
                    type="button"
                    variant="ghost"
                    className={gradientControlClassName}
                    disabled={wallet.isFetching}
                    onClick={() => void wallet.refetch()}
                  >
                    Try again
                  </Button>
                </>
              ) : balance === undefined ? (
                <p role="status" className="text-sm">Loading wallet balance…</p>
              ) : (
                <>
                  <p className="text-financial-lg font-semibold tracking-tight wrap-break-word lg:text-financial-xl">
                    {balanceVisible ? formatNaira(balance) : "••••••"}
                  </p>
                  {wallet.data === null && (
                    <Link href="/wallets" className="text-sm underline underline-offset-4">
                      Create an NGN wallet
                    </Link>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
        <QuickActions />
      </CardContent>
    </Card>
  );
}
