import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ProfileNotFound() {
  return (
    <div className="mx-auto flex w-full max-w-md flex-col items-center gap-3 px-4 py-24 text-center">
      <h1 className="font-display text-2xl font-semibold tracking-tight">No player with that username</h1>
      <p className="text-muted-foreground">Check the spelling, or find players on the leaderboard.</p>
      <Button asChild variant="secondary" className="mt-2">
        <Link href="/leaderboard">Open leaderboard</Link>
      </Button>
    </div>
  );
}
