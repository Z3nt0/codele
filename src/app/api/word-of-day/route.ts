import { NextResponse } from "next/server";
import { prismaWordOfDayStore } from "@/lib/word-of-day/prisma-word-of-day-store";
import { getOrAssignWordOfDay } from "@/lib/word-of-day/word-of-day-service";
import { WORD_LIST } from "@/lib/word-of-day/word-list";

export async function GET() {
  try {
    const wordOfDay = await getOrAssignWordOfDay({ now: new Date(), store: prismaWordOfDayStore, list: WORD_LIST });
    return NextResponse.json(wordOfDay);
  } catch (error) {
    console.error("Word of the day error:", error);
    return NextResponse.json({ error: "Could not load the word of the day." }, { status: 500 });
  }
}
