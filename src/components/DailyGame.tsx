"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { Game } from "@/components/Game";
import { fadeUp } from "@/components/motion-variants";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { parseRecordedGame, type RecordedGame } from "@/lib/game/game-result";
import { parseWordOfDay } from "@/lib/word-of-day/word-of-day-contract";
import type { WordOfDay } from "@/lib/word-of-day/word-of-day-contract";

type LoadState =
  | { kind: "loading" }
  | { kind: "failed" }
  | { kind: "ready"; wordData: WordOfDay; recorded: RecordedGame | null };

async function fetchRecordedGame(): Promise<RecordedGame | null> {
  try {
    const response = await fetch("/api/game-result", { cache: "no-store" });
    if (!response.ok) {
      console.error(`Failed to load saved result: HTTP ${response.status}`);
      return null;
    }
    const body: unknown = await response.json();
    if (typeof body !== "object" || body === null || !("recorded" in body) || body.recorded === null) return null;
    return parseRecordedGame(body.recorded);
  } catch (error) {
    console.error("Failed to load saved result:", error);
    return null;
  }
}

function BoardSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center px-3 pt-6 sm:pt-10" aria-busy="true">
      <span className="sr-only">Loading today&apos;s word</span>
      <Skeleton className="mb-3 h-3 w-36 rounded-full" />
      <Skeleton className="mb-12 h-9 w-52 rounded-full" />
      <div className="grid grid-cols-5 gap-1.5">
        {Array.from({ length: 30 }, (_, index) => (
          <Skeleton key={index} className="size-14 rounded-xl sm:size-16" />
        ))}
      </div>
    </div>
  );
}

interface DailyGameProps {
  githubEnabled: boolean;
}

export function DailyGame({ githubEnabled }: DailyGameProps) {
  const [loadState, setLoadState] = useState<LoadState>({ kind: "loading" });

  const fetchDailyWord = useCallback(async () => {
    setLoadState({ kind: "loading" });
    try {
      const [wordResponse, recorded] = await Promise.all([fetch("/api/word-of-day"), fetchRecordedGame()]);
      const wordResult = parseWordOfDay(await wordResponse.json());
      if (!wordResult) {
        console.error("API response did not contain a valid word.");
        setLoadState({ kind: "failed" });
        return;
      }
      setLoadState({ kind: "ready", wordData: { ...wordResult, word: wordResult.word.toUpperCase() }, recorded });
    } catch (error) {
      console.error("Failed to fetch daily word:", error);
      setLoadState({ kind: "failed" });
    }
  }, []);

  useEffect(() => {
    void fetchDailyWord();
  }, [fetchDailyWord]);

  switch (loadState.kind) {
    case "loading":
      return <BoardSkeleton />;
    case "failed":
      return (
        <motion.div
          initial="hidden"
          animate="visible"
          variants={fadeUp}
          className="mx-auto flex max-w-sm flex-1 flex-col items-center justify-center gap-3 px-6 text-center"
        >
          <h1 className="font-display text-2xl font-semibold tracking-tight">Today&apos;s word didn&apos;t load.</h1>
          <p className="text-sm text-muted-foreground">
            The word service didn&apos;t respond. Check your connection, then try again.
          </p>
          <Button className="mt-2" onClick={() => void fetchDailyWord()}>
            Try again
          </Button>
        </motion.div>
      );
    case "ready":
      return (
        <Game
          key={loadState.wordData.date}
          wordData={loadState.wordData}
          recorded={loadState.recorded}
          githubEnabled={githubEnabled}
        />
      );
    default: {
      const unhandled: never = loadState;
      return unhandled;
    }
  }
}
