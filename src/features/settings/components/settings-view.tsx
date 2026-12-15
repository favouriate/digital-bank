"use client";

import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { useThemePreference } from "@/features/auth/login/components/theme-toggle";
import { authSessionOptions } from "@/features/auth/lib/auth-session";
import { SignOutAllDevices } from "./sign-out-all-devices";
import { ThemeSettingsSection } from "./theme-section";

export function SettingsView() {
  const session = useQuery(authSessionOptions);
  const { theme, handleThemeChange } = useThemePreference();
  const user = session.data?.user;

  return (
    <section className="space-y-4" aria-labelledby="settings-heading">
      <h1 id="settings-heading" className="text-2xl font-semibold">Settings</h1>
      {user && <Card>
        <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
        <CardContent><p className="break-words font-medium">{user.name}</p></CardContent>
      </Card>}
      <ThemeSettingsSection theme={theme} onThemeChange={handleThemeChange} />
      <Card>
        <CardHeader><CardTitle>Security</CardTitle></CardHeader>
        <CardContent><SignOutAllDevices /></CardContent>
      </Card>
      <EmptyState title="Account editing unavailable" description="Profile, password, and notification changes are currently unavailable from Settings." />
    </section>
  );
}
