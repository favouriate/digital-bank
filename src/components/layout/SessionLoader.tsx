"use client";

import { motion, useReducedMotion } from "motion/react";
import { AppLogo } from "@/components/layout/app-logo";
import { PageContainer } from "@/components/layout/page-container";
import { ContentSkeleton } from "@/components/layout/content-skeleton";
import { DashboardSkeleton } from "@/features/dashboard/components/dashboard-skeleton";

interface SessionLoaderProps {
  dashboard?: boolean;
}

const placeholder = "rounded-md bg-muted-foreground/15 motion-safe:animate-pulse";

function LoadingLogo() {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={false}
      animate={reduceMotion === false ? { scale: [1, 1.035, 1] } : { scale: 1 }}
      transition={{ duration: 2.8, ease: "easeInOut", repeat: reduceMotion === false ? 1 : 0 }}
      className="origin-left"
    >
      <AppLogo href={null} />
    </motion.div>
  );
}

export function SessionLoader({ dashboard = true }: SessionLoaderProps) {
  return (
    <div className="flex min-h-svh bg-muted">
      <p className="sr-only" role="status">Checking your session…</p>
      <aside aria-hidden="true" className="hidden w-64 shrink-0 flex-col gap-5 border-r border-border bg-sidebar px-4 py-5 lg:flex">
        <LoadingLogo />
        <div className="space-y-1.5">
          {["home", "send", "transactions", "wallets"].map((item) => (
            <div key={item} className={`${placeholder} h-11 w-full`} />
          ))}
        </div>
      </aside>
      <div aria-hidden="true" className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-border bg-card">
          <div className="mx-auto flex min-h-14 w-full max-w-content flex-col gap-1 px-page-mobile pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 md:px-page-tablet lg:flex-row lg:items-center lg:gap-4 lg:px-page-desktop lg:py-2">
            <div className="flex h-9 items-center justify-between lg:contents">
              <div className="lg:hidden"><LoadingLogo /></div>
              <div className={`${placeholder} hidden size-8 lg:block`} />
              <div className="flex gap-2 lg:order-last lg:ml-auto">
                <div className={`${placeholder} size-8`} />
                <div className={`${placeholder} size-8 rounded-full`} />
              </div>
            </div>
            {dashboard && (
              <div className="space-y-1 lg:flex-1">
                <div className={`${placeholder} h-5 w-32`} />
                <div className={`${placeholder} h-4 w-48 max-w-full`} />
              </div>
            )}
          </div>
        </header>
        <PageContainer className="[&_[data-slot=skeleton]]:bg-muted-foreground/15 motion-reduce:[&_[data-slot=skeleton]]:animate-none">
          <div className="flex-1 pt-4 lg:pt-3">
            <div className={`${placeholder} mb-3 h-10 w-full`} />
            {dashboard ? <DashboardSkeleton /> : <ContentSkeleton />}
          </div>
        </PageContainer>
        <div className="fixed inset-x-0 bottom-0 z-40 grid h-[calc(4rem+env(safe-area-inset-bottom))] grid-cols-4 items-center border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
          {["home", "send", "transactions", "more"].map((item) => (
            <div key={item} className={`${placeholder} mx-auto size-6`} />
          ))}
        </div>
      </div>
    </div>
  );
}
