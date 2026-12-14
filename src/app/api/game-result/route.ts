import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth/server";
import { parseGameResult } from "@/lib/game/game-result";
import { recordGameResult } from "@/lib/game/player-results";
import { manilaDayKey } from "@/lib/word-of-day/day-key";

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ error: "Sign in to save your result." }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 });
  }

  const result = parseGameResult(body);
  if (result.kind === "invalid") {
    return NextResponse.json({ error: "Expected { date: YYYY-MM-DD, won: boolean, guesses: 1-6 }." }, { status: 400 });
  }

  try {
    const outcome = await recordGameResult(Number(session.user.id), result.value, manilaDayKey(new Date()));
    switch (outcome.kind) {
      case "saved":
        return NextResponse.json({ message: "Game result saved.", summary: outcome.summary });
      case "day-closed":
        return NextResponse.json({ error: "Results can only be saved for today's or yesterday's word." }, { status: 422 });
      case "no-word":
        return NextResponse.json({ error: "There is no word for that day." }, { status: 422 });
      case "duplicate":
        return NextResponse.json({ error: "You already have a result for that day." }, { status: 409 });
      default: {
        const unhandled: never = outcome;
        return unhandled;
      }
    }
  } catch (error) {
    console.error("Failed to save game result:", error);
    return NextResponse.json({ error: "Your result couldn't be saved. Try again." }, { status: 500 });
  }
}
