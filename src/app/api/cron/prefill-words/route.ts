import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isAuthorizedCronRequest } from "@/lib/word-of-day/cron-auth";
import { DictionaryWordVerifier } from "@/lib/word-of-day/dictionary-word-verifier";
import { createGeminiWordGenerator } from "@/lib/word-of-day/gemini-word-generator";
import { prefillUpcomingDays, toPublicPrefillReport } from "@/lib/word-of-day/prefill-service";
import { prismaWordOfDayStore } from "@/lib/word-of-day/prisma-word-of-day-store";
import { WORD_LIST } from "@/lib/word-of-day/word-list";

const PREFILL_DAYS = 7;
const DEFAULT_GEMINI_MODEL = "gemini-3.8-flash";

export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error("Word prefill is not configured: GEMINI_API_KEY is not set.");
    return NextResponse.json({ error: "Word generation is not configured." }, { status: 503 });
  }

  try {
    const report = await prefillUpcomingDays({
      now: new Date(),
      days: PREFILL_DAYS,
      store: prismaWordOfDayStore,
      generator: createGeminiWordGenerator({ apiKey, model: process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL }),
      verifier: new DictionaryWordVerifier(),
      reservedWords: WORD_LIST.map((entry) => entry.word),
    });
    if (report.generatorError) {
      console.error("Word prefill: AI generation failed:", report.generatorError);
    }
    return NextResponse.json(toPublicPrefillReport(report));
  } catch (error) {
    console.error("Word prefill error:", error);
    return NextResponse.json({ error: "Word prefill failed." }, { status: 500 });
  }
}
