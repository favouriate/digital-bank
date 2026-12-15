"use client";

import { useState } from "react";
import { DashboardContent } from "./dashboard-content";

export function DashboardView() {
  const [balanceVisible, setBalanceVisible] = useState(true);
  return (
    <DashboardContent balanceVisible={balanceVisible}
      onToggleVisibility={() => setBalanceVisible((current) => !current)} />
  );
}
