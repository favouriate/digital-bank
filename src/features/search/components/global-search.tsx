"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { searchPages } from "../lib/search-pages";

const itemClassName =
  "min-h-11 items-start py-2 [&>svg:last-child]:hidden sm:min-h-9";

type GlobalSearchProps = {
  className?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  showTrigger?: boolean;
};

export function GlobalSearch({
  className,
  open: openProp,
  onOpenChange,
  showTrigger = true,
}: GlobalSearchProps) {
  const router = useRouter();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);
  const [query, setQuery] = useState("");
  const matches = searchPages.filter(({ label }) => label.toLowerCase().includes(query.trim().toLowerCase()));
  const isControlled = openProp !== undefined;
  const open = isControlled ? openProp : uncontrolledOpen;

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!isControlled) {
        setUncontrolledOpen(nextOpen);
      }
      onOpenChange?.(nextOpen);
      if (!nextOpen) {
        setQuery("");
      }
    },
    [isControlled, onOpenChange],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat) {
        return;
      }

      if (event.code !== "KeyK" || !(event.metaKey || event.ctrlKey)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      handleOpenChange(!open);
    }

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [handleOpenChange, open]);

  function navigateTo(href: string) {
    handleOpenChange(false);
    router.push(href);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {showTrigger ? (
        <DialogTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Search"
              className={cn("size-11 lg:size-9", className)}
            />
          }
        >
          <Search className="size-5" aria-hidden="true" />
        </DialogTrigger>
      ) : null}
      <DialogContent
        showCloseButton={false}
        className={cn(
          "overflow-hidden p-0 sm:top-[18%] sm:max-w-lg sm:translate-y-0",
          "max-sm:inset-0 max-sm:top-0 max-sm:left-0 max-sm:flex max-sm:h-dvh max-sm:max-h-dvh max-sm:w-full max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-none",
        )}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Search</DialogTitle>
          <DialogDescription>
            Search pages
          </DialogDescription>
        </DialogHeader>
        <Command
          shouldFilter={false}
          className="max-sm:min-h-0 max-sm:flex-1"
        >
          <CommandInput
            autoFocus
            value={query}
            onValueChange={setQuery}
            placeholder="Search pages..."
            aria-label="Search pages"
          />
          <CommandList>
            {matches.length === 0 && <CommandEmpty>No matching pages.</CommandEmpty>}
            <CommandGroup heading="Pages">
              {matches.map(({ id, label, href, icon: Icon }) => (
                <CommandItem key={id} value={id} onSelect={() => navigateTo(href)} className={itemClassName}>
                  <Icon className="size-4" aria-hidden="true" />
                  {label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
