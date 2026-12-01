-- Public funding programmes beside foundations and investors.
--
-- A federal office, a canton, a city or the EU funds projects through
-- programmes with published rules. There is no register of them to import, so
-- like the investors (0019) each row is curated by hand from the operator's
-- own pages, every fact with its page, date and verbatim sentence
-- (src/lib/schemas/programme.ts). `data` holds the validated row.
--
-- Additive and idempotent; safe against the live database.

CREATE TABLE IF NOT EXISTS "fundraising_programmes" (
  "id"         text PRIMARY KEY,
  "name"       text NOT NULL,
  "data"       jsonb NOT NULL,
  "archived"   boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "fund_programmes_archived_idx"
  ON "fundraising_programmes" ("archived");

ALTER TABLE "fundraising_programmes" OWNER TO revampit;
