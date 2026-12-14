import { Prisma } from "@prisma/client";
import prisma from "@/lib/prisma";
import { dayKeyToUtcDate } from "./day-key.ts";
import type { CreateResult, NewWordOfDay, StoredWord, WordOfDayStore } from "./word-of-day-service.ts";

const STORED_WORD_FIELDS = { id: true, word: true, definition: true, hint: true, funFact: true } as const;

function isUniqueConstraintViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
}

export const prismaWordOfDayStore: WordOfDayStore = {
  async findByDay(dayKey: string): Promise<StoredWord | null> {
    return prisma.wordOfDay.findUnique({ where: { date: dayKeyToUtcDate(dayKey) }, select: STORED_WORD_FIELDS });
  },

  async listUsedWords(): Promise<ReadonlySet<string>> {
    const rows = await prisma.wordOfDay.findMany({ select: { word: true } });
    return new Set(rows.map((row) => row.word));
  },

  async create(dayKey: string, entry: NewWordOfDay): Promise<CreateResult> {
    try {
      const row = await prisma.wordOfDay.create({
        data: { ...entry, date: dayKeyToUtcDate(dayKey) },
        select: STORED_WORD_FIELDS,
      });
      return { kind: "created", row };
    } catch (error) {
      if (isUniqueConstraintViolation(error)) {
        return { kind: "conflict" };
      }
      throw error;
    }
  },
};
