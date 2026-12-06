import type { ReactNode } from "react";

import { AppAuthGate } from "@/components/layout/app-auth-gate";
import { AppHeader } from "@/components/layout/app-header";
import { DesktopSidebar } from "@/components/layout/desktop-sidebar";
import { MobileNavigation } from "@/components/layout/mobile-navigation";
import { PageContainer } from "@/components/layout/page-container";
import { SidebarShell } from "@/components/layout/sidebar-shell";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  return (
    <AppAuthGate>
      <SidebarShell>
        <DesktopSidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <AppHeader />
          <PageContainer>
            <main className="flex-1 pt-4 lg:pt-3">
              <p className="mb-3 rounded-md border bg-muted px-3 py-2 text-sm text-muted-foreground">
                Dashboard, demo transfers, funding, and transaction history use demo data.
              </p>
              {children}
            </main>
          </PageContainer>
          <MobileNavigation />
        </div>
      </SidebarShell>
    </AppAuthGate>
  );
}
