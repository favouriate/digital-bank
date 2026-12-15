"use client";

import { useEffect, useId, useRef } from "react";
import { Check, LoaderCircle, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";

type SuccessScreenProps = Readonly<{
  title: string;
  description: string;
  actionLabel: string;
  onAction: () => void;
  pending?: boolean;
  error?: string;
}>;

export function SuccessScreen({
  title,
  description,
  actionLabel,
  onAction,
  pending = false,
  error,
}: SuccessScreenProps) {
  const titleId = useId();
  const descriptionId = useId();
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
  }, []);

  return (
    <section
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className="mx-auto flex min-h-[min(30rem,65svh)] w-full max-w-md flex-col rounded-3xl border bg-card px-6 py-7 text-card-foreground shadow-sm sm:px-8"
    >
      <div className="flex flex-1 flex-col items-center justify-center py-10 text-center">
        <div aria-hidden="true" className="relative mb-7 grid size-28 place-items-center">
          <span className="grid size-24 place-items-center rounded-full bg-primary/15">
            <span className="grid size-[4.5rem] place-items-center rounded-full bg-primary text-white ring-4 ring-primary/30 shadow-md">
              <Check className="size-9" strokeWidth={2.6} />
            </span>
          </span>
          <Sparkles className="absolute top-1 right-0 size-5 text-amber-500" />
          <span className="absolute bottom-3 left-1 size-2 rounded-full bg-sky-400" />
          <span className="absolute top-4 left-0 size-1.5 rounded-full bg-violet-400" />
        </div>
        <h1 ref={heading} tabIndex={-1} id={titleId} className="text-3xl font-bold tracking-tight">
          {title}
        </h1>
        <p id={descriptionId} className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>
      </div>

      {error && <p role="alert" className="mb-3 text-center text-sm text-destructive">{error}</p>}
      <Button
        type="button"
        className="min-h-12 w-full rounded-full bg-neutral-950 text-white hover:bg-neutral-800 dark:border dark:border-white/20 dark:bg-neutral-950 dark:text-white dark:hover:bg-neutral-800"
        disabled={pending}
        aria-busy={pending}
        onClick={onAction}
      >
        {pending && <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
        {pending ? "Updating balance…" : actionLabel}
      </Button>
    </section>
  );
}
