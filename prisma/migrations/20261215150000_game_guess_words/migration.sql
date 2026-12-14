-- AlterTable
ALTER TABLE "public"."Game" ADD COLUMN     "guessWords" TEXT[] DEFAULT ARRAY[]::TEXT[];

