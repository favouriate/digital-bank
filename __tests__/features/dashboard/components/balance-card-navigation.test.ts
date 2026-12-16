import { createElement } from "react";
import { cleanup, fireEvent, render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TotalBalanceCard } from "@/features/dashboard/components/total-balance-card";
import { authSessionOptions } from "@/features/auth/lib/auth-session";
import { myWalletOptions } from "@/features/wallets/lib/wallet-queries";

const mockPush = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ push: mockPush }) }));

afterEach(() => { cleanup(); sessionStorage.clear(); });

it("offers Transactions instead of More, without wallet navigation or changing other controls", () => {
  const client = new QueryClient();
  client.setQueryData(authSessionOptions.queryKey, () => ({
    user: { id: "test-user", firstName: "Test", name: "Test User", initials: "TU", avatarUrl: null },
    expiresAt: Date.now() + 60_000,
  }));
  client.setQueryDefaults(["wallets"], { staleTime: Infinity });
  client.setQueryData(myWalletOptions("test-user").queryKey, () => ({
    id: "test-wallet", currency: "NGN" as const, status: "ACTIVE" as const, balance: "10680.0000", createdAt: "2026-01-01T00:00:00Z",
  }));
  const onToggleVisibility = jest.fn();
  const view = render(createElement(QueryClientProvider, { client }, createElement(TotalBalanceCard, {
    balanceVisible: true, onToggleVisibility,
  })));
  try {
    expect(view.queryByRole("button", { name: "View wallets" })).not.toBeInTheDocument();
    expect(view.container.querySelector('a[href="/wallets"]')).toBeNull();
    expect(view.queryByRole("button", { name: "More" })).not.toBeInTheDocument();
    expect(view.getByRole("link", { name: "Transactions" })).toHaveAttribute("href", "/transactions");
    expect(view.getByRole("link", { name: "Receive" })).toHaveAttribute("href", "/transactions?type=receive");
    expect(view.getByText("₦10,680.0000")).toBeInTheDocument();
    fireEvent.click(view.getByRole("button", { name: "Hide balance" }));
    expect(onToggleVisibility).toHaveBeenCalledTimes(1);
    fireEvent.click(view.getByRole("button", { name: "Send Money" }));
    expect(mockPush).toHaveBeenCalledWith("/transfers");
  } finally { client.clear(); }
});

it("shows zero with the wallet creation link when the API returns no wallet", () => {
  const client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity } } });
  client.setQueryData(authSessionOptions.queryKey, () => ({
    user: { id: "test-user", firstName: "Test", name: "Test User", initials: "TU", avatarUrl: null },
    expiresAt: Date.now() + 60_000,
  }));
  client.setQueryData(myWalletOptions("test-user").queryKey, null);

  const view = render(createElement(QueryClientProvider, { client }, createElement(TotalBalanceCard, {
    balanceVisible: true,
    onToggleVisibility: jest.fn(),
  })));

  try {
    expect(view.getByText("₦0.0000")).toBeInTheDocument();
    expect(view.getByRole("link", { name: "Create an NGN wallet" })).toHaveAttribute("href", "/wallets");
  } finally {
    view.unmount();
    client.clear();
  }
});
