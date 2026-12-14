DO $$
DECLARE
  colliding_days TEXT;
BEGIN
  SELECT string_agg(day::TEXT, ', ' ORDER BY day)
  INTO colliding_days
  FROM (
    SELECT ("date" + INTERVAL '12 hours')::DATE AS day
    FROM "public"."WordOfDay"
    GROUP BY 1
    HAVING COUNT(*) > 1
  ) AS collisions;

  IF colliding_days IS NOT NULL THEN
    RAISE EXCEPTION 'WordOfDay has more than one row for Manila day(s) %. Resolve the duplicates (and Game.wordId references) before applying this migration.', colliding_days;
  END IF;
END $$;

-- AlterTable
ALTER TABLE "public"."WordOfDay" ALTER COLUMN "date" SET DATA TYPE DATE USING ("date" + INTERVAL '12 hours')::DATE;
