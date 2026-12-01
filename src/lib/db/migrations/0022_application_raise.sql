-- An application can say which Vorhaben it asks money for.
--
-- An organisation is not funded; something it wants to do is (docs/PRODUCT.md).
-- Until now an application named a foundation and a free-text "project focus",
-- so nothing could add up what had been asked for and granted against one
-- Vorhaben's target.
--
-- The Vorhaben live in org_content['raises'] (JSON, the organisation's own
-- data), so this is a plain text column holding a raise id, not a foreign key.
-- The application routes check the id against the organisation's raises on
-- every write. Nullable: an application may belong to no Vorhaben, and every
-- existing one starts that way.
--
-- Additive and idempotent; safe against the live database.

ALTER TABLE "fundraising_applications" ADD COLUMN IF NOT EXISTS "raise_id" text;

CREATE INDEX IF NOT EXISTS "fund_applications_org_raise_idx"
  ON "fundraising_applications" ("org_id", "raise_id");
