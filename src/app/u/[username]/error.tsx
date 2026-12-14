"use client";

import { Button } from "@/components/ui/button";

export default function ProfileError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-3 px-4 py-24 text-center">
      <h1 className="font-display text-2xl font-semibold tracking-tight">This profile didn&apos;t load</h1>
      <p className="text-muted-foreground">Check your connection, then try again.</p>
      <Button variant="secondary" className="mt-2" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
