/** @jest-environment jsdom */

import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { authSessionOptions } from "@/features/auth/lib/auth-session";
import { WalletActivity } from "@/features/wallets/components/wallet-activity";
import { myWalletOptions, walletLedgerOptions } from "@/features/wallets/lib/wallet-queries";

const wallet = {
  id: "wallet",
  currency: "NGN" as const,
  status: "ACTIVE" as const,
  balance: "0.0000",
  createdAt: "2026-01-01T00:00:00Z",
};

function createClient() {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } });
  client.setQueryData(authSessionOptions.queryKey, () => ({
    user: { id: "user", firstName: "Test", name: "Test User", initials: "TU", avatarUrl: null },
    expiresAt: Date.now() + 60_000,
  }));
  return client;
}

it("offers wallet creation when the API reports no wallet", () => {
  const client = createClient();
  client.setQueryData(myWalletOptions("user").queryKey, null);
  const view = render(<QueryClientProvider client={client}><WalletActivity /></QueryClientProvider>);
  try {
    expect(screen.getByText("No wallet yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Wallets" })).toHaveAttribute("href", "/wallets");
    expect(screen.queryByText("No transactions yet")).not.toBeInTheDocument();
  } finally {
    view.unmount();
    client.clear();
  }
});

it("shows the transaction empty state after the wallet ledger returns an empty page", () => {
  const client = createClient();
  client.setQueryData(myWalletOptions("user").queryKey, () => wallet);
  client.setQueryData(walletLedgerOptions("user", wallet.id, true).queryKey, {
    pages: [{ data: [], pagination: { hasNextPage: false, nextCursor: null } }],
    pageParams: [null],
  });
  const view = render(<QueryClientProvider client={client}><WalletActivity /></QueryClientProvider>);
  try {
    expect(screen.getByText("No transactions yet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Add money" })).toHaveAttribute("href", "/add-money");
  } finally {
    view.unmount();
    client.clear();
  }
});
