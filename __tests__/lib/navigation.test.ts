import {
  getNavigationByPlacement,
  isMoreRoute,
  isNavItemActive,
  navigationItems,
} from "@/lib/navigation";

describe("isNavItemActive", () => {
  it("matches the dashboard only on the home path", () => {
    expect(isNavItemActive("/", "/")).toBe(true);
    expect(isNavItemActive("/transfers", "/")).toBe(false);
    expect(isNavItemActive("/transactions", "/")).toBe(false);
  });

  it("keeps parent items active on nested routes", () => {
    expect(isNavItemActive("/transactions", "/transactions")).toBe(true);
    expect(isNavItemActive("/transactions/TXN-1", "/transactions")).toBe(true);
    expect(isNavItemActive("/transfers", "/transfers")).toBe(true);
    expect(isNavItemActive("/transfers/review", "/transfers")).toBe(true);
  });
});

describe("getNavigationByPlacement", () => {
  it("lists only completed MVP destinations", () => {
    const ids = navigationItems.map((item) => item.id);

    expect(ids).toEqual([
      "dashboard",
      "transfers",
      "transactions",
      "wallets",
      "settings",
      "support",
    ]);
    expect(ids).not.toContain("invoices");
    expect(ids).not.toContain("messages");
  });

  it("lists Wallets in the sidebar and keeps the primary mobile tabs", () => {
    const sidebarIds = getNavigationByPlacement("sidebar").map((item) => item.id);
    const tabIds = getNavigationByPlacement("mobile-tab").map((item) => item.id);

    expect(sidebarIds).toEqual([
      "dashboard",
      "transfers",
      "transactions",
      "wallets",
    ]);
    expect(tabIds).toEqual([
      "dashboard",
      "transfers",
      "transactions",
    ]);
  });

  it("adds Wallets to More and keeps Settings and Support in the footer", () => {
    const footerIds = getNavigationByPlacement("sidebar-footer").map(
      (item) => item.id,
    );
    const moreIds = getNavigationByPlacement("mobile-more").map((item) => item.id);

    expect(footerIds).toEqual(["settings", "support"]);
    expect(moreIds).toEqual(["wallets", "settings", "support"]);
  });
});

describe("isMoreRoute", () => {
  it("treats Wallets, Settings, and Support as More destinations", () => {
    expect(isMoreRoute("/wallets")).toBe(true);
    expect(isMoreRoute("/wallets/wallet-id")).toBe(true);
    expect(isMoreRoute("/settings")).toBe(true);
    expect(isMoreRoute("/settings/profile")).toBe(true);
    expect(isMoreRoute("/support")).toBe(true);
    expect(isMoreRoute("/")).toBe(false);
    expect(isMoreRoute("/transfers")).toBe(false);
  });
});
