"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Trophy } from "lucide-react";
import { AnimatedCount } from "@/components/AnimatedCount";
import { fadeUp, staggerChildren } from "@/components/motion-variants";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

interface LeaderboardEntry {
  username: string;
  image: string | null;
  currentStreak: number;
  maxStreak: number;
  gamesPlayed: number;
  gamesWon: number;
}

type LoadState =
  | { kind: "loading" }
  | { kind: "failed" }
  | { kind: "ready"; entries: LeaderboardEntry[] };

function isLeaderboardEntry(value: unknown): value is LeaderboardEntry {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.username === "string" &&
    (record.image === null || typeof record.image === "string") &&
    typeof record.currentStreak === "number" &&
    typeof record.maxStreak === "number" &&
    typeof record.gamesPlayed === "number" &&
    typeof record.gamesWon === "number"
  );
}

function winRate(entry: LeaderboardEntry): number {
  return entry.gamesPlayed === 0 ? 0 : Math.round((entry.gamesWon / entry.gamesPlayed) * 100);
}

const PODIUM_CLASSES = [
  "bg-present text-present-foreground",
  "bg-secondary text-secondary-foreground",
  "bg-secondary text-secondary-foreground",
] as const;

function LeaderboardRow({ entry, rank }: { entry: LeaderboardEntry; rank: number }) {
  return (
    <motion.li variants={fadeUp} className="flex items-center gap-4 px-5 py-4">
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold tabular-nums",
          rank <= 3 ? PODIUM_CLASSES[rank - 1] : "text-muted-foreground",
        )}
      >
        {rank}
      </span>
      <PlayerAvatar name={entry.username} image={entry.image} size={40} />
      <div className="min-w-0 flex-1">
        <Link
          href={`/u/${entry.username}`}
          className="block truncate font-medium underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
        >
          {entry.username}
        </Link>
        <p className="text-sm text-muted-foreground tabular-nums">
          {entry.gamesWon} of {entry.gamesPlayed} won · {winRate(entry)}%
        </p>
      </div>
      <div className="text-right">
        <p className="font-display text-2xl font-semibold tracking-tight tabular-nums">
          <AnimatedCount value={entry.maxStreak} />
        </p>
        <p className="text-xs text-muted-foreground">best streak</p>
      </div>
    </motion.li>
  );
}

const ROWS_ENTRANCE = staggerChildren(0.05, 0.05);

const BODY_SWAP = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.12 } },
} as const;

function LeaderboardBody({ state, onRetry }: { state: LoadState; onRetry: () => void }) {
  switch (state.kind) {
    case "loading":
      return (
        <Card className="gap-0 py-0" aria-busy="true">
          {Array.from({ length: 5 }, (_, index) => (
            <div key={index} className="flex items-center gap-4 border-b px-5 py-4 last:border-b-0">
              <Skeleton className="size-8 rounded-full" />
              <Skeleton className="size-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-32 rounded-full" />
                <Skeleton className="h-3 w-24 rounded-full" />
              </div>
              <Skeleton className="h-7 w-8 rounded-lg" />
            </div>
          ))}
        </Card>
      );
    case "failed":
      return (
        <Card className="items-center gap-3 px-6 py-12 text-center">
          <p className="font-medium">The leaderboard didn&apos;t load.</p>
          <p className="text-sm text-muted-foreground">Check your connection, then try again.</p>
          <Button variant="secondary" className="mt-2" onClick={onRetry}>
            Try again
          </Button>
        </Card>
      );
    case "ready":
      if (state.entries.length === 0) {
        return (
          <Card className="items-center gap-3 px-6 py-12 text-center">
            <Trophy className="size-8 text-muted-foreground" aria-hidden="true" />
            <p className="font-medium">No one is on the board yet.</p>
            <p className="text-sm text-muted-foreground">Play today&apos;s word to claim the first spot.</p>
          </Card>
        );
      }
      return (
        <Card className="gap-0 py-0">
          <motion.ol initial="hidden" animate="visible" variants={ROWS_ENTRANCE} className="divide-y">
            {state.entries.map((entry, index) => (
              <LeaderboardRow key={entry.username} entry={entry} rank={index + 1} />
            ))}
          </motion.ol>
        </Card>
      );
    default: {
      const unhandled: never = state;
      return unhandled;
    }
  }
}

export default function LeaderboardPage() {
  const [state, setState] = useState<LoadState>({ kind: "loading" });

  const fetchLeaderboard = useCallback(async () => {
    setState({ kind: "loading" });
    try {
      const response = await fetch("/api/leaderboard");
      if (!response.ok) {
        throw new Error("Failed to fetch leaderboard data.");
      }
      const data: unknown = await response.json();
      if (!Array.isArray(data) || !data.every(isLeaderboardEntry)) {
        throw new Error("Leaderboard response had an unexpected shape.");
      }
      setState({ kind: "ready", entries: data });
    } catch (error) {
      console.error("Leaderboard fetch error:", error);
      setState({ kind: "failed" });
    }
  }, []);

  useEffect(() => {
    void fetchLeaderboard();
  }, [fetchLeaderboard]);

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-10 sm:px-6 sm:py-14">
      <motion.header initial="hidden" animate="visible" variants={fadeUp} className="mb-8">
        <h1 className="font-display text-4xl font-semibold tracking-tight sm:text-5xl">Leaderboard</h1>
        <p className="mt-2 text-muted-foreground">Ranked by longest winning streak.</p>
      </motion.header>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={state.kind} {...BODY_SWAP}>
          <LeaderboardBody state={state} onRetry={() => void fetchLeaderboard()} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
