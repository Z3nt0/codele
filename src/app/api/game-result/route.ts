import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth/server";
import { parseDayBoard } from "@/lib/game/game-result";
import { getRecordedGame, recordGameResult } from "@/lib/game/player-results";
import { manilaDayKey } from "@/lib/word-of-day/day-key";

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ recorded: null });
  }

  try {
    const recorded = await getRecordedGame(Number(session.user.id), manilaDayKey(new Date()));
    return NextResponse.json({ recorded });
  } catch (error) {
    console.error("Failed to load game result:", error);
    return NextResponse.json({ error: "Your result couldn't be loaded." }, { status: 500 });
  }
}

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

  const board = parseDayBoard(body);
  if (!board) {
    return NextResponse.json({ error: "Expected { date: YYYY-MM-DD, guesses: up to 6 five-letter words }." }, { status: 400 });
  }

  try {
    const outcome = await recordGameResult(Number(session.user.id), board, manilaDayKey(new Date()));
    switch (outcome.kind) {
      case "saved":
        return NextResponse.json({ message: "Game result saved.", summary: outcome.summary });
      case "day-closed":
        return NextResponse.json({ error: "Results can only be saved for today's or yesterday's word." }, { status: 422 });
      case "no-word":
        return NextResponse.json({ error: "There is no word for that day." }, { status: 422 });
      case "unfinished":
        return NextResponse.json({ error: "That board isn't a finished game for that day's word." }, { status: 422 });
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
