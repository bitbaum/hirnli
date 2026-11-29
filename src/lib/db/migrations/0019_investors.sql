-- Investors: the second register, beside foundations.
--
-- One row per investor, shared by every seeker. There is no official register
-- of investors to import, so rows are hand-curated and every fact inside
-- "data" carries the URL it was read from and the date it was read; the shape
-- is investorSchema (src/lib/schemas/investor.ts) and is validated on read.
--
-- No org_id: who an investor is does not depend on who asks. No contact
-- columns: the register holds no people. See docs/FUNDERS.md.
--
-- Additive and idempotent; safe against the live database.

CREATE TABLE IF NOT EXISTS "fundraising_investors" (
  "id"         text PRIMARY KEY,
  "name"       text NOT NULL,
  "data"       jsonb NOT NULL,
  "archived"   boolean NOT NULL DEFAULT false,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "updated_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "fund_investors_archived_idx"
  ON "fundraising_investors" ("archived");

ALTER TABLE "fundraising_investors" OWNER TO revampit;
