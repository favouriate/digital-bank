"use client";

import { useState } from "react";
import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { useLogoutMutation } from "@/features/auth/hooks/use-logout";

export function SignOutAllDevices() {
  const [open, setOpen] = useState(false);
  const { mutate, reset, error, isPending, isSigningOut } = useLogoutMutation("all");

  return (
    <div className="py-4">
      <Dialog open={open} onOpenChange={(nextOpen) => {
        if (isSigningOut) return;
        reset();
        setOpen(nextOpen);
      }}>
        <DialogTrigger render={<Button type="button" variant="outline" />}>
          <LogOut aria-hidden="true" />
          Sign out of all devices
        </DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Sign out of all devices?</DialogTitle>
            <DialogDescription>
              You’ll be signed out here. Other devices will need to sign in again
              when their current access expires.
            </DialogDescription>
          </DialogHeader>
          {error && <p role="alert" className="text-sm text-destructive">{error.message}</p>}
          <DialogFooter>
            <DialogClose render={<Button type="button" variant="outline" disabled={isSigningOut} />}>
              Cancel
            </DialogClose>
            <Button type="button" variant="destructive" disabled={isSigningOut} onClick={() => mutate()}>
              {isPending ? "Signing out…" : "Sign out of all devices"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
