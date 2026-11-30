-- An organisation is private unless it chose to show itself.
--
-- Until now every organisation had public pages on its own host from the
-- minute it was created. A seeker that has not decided to publish should not
-- be published, and the first organisation (revamp-it) never asked to be.
--
--   private  a workspace for its members; its host serves no pages
--   public   its host serves its showcase
--
-- Nothing is deleted: a private organisation keeps every row it has, and its
-- members read them in the workspace. Share links keep working.
--
-- Numbered 0021 because 0019 and 0020 are taken by changes under review.
-- Additive and idempotent; safe against the live database.

ALTER TABLE "org_profiles"
  ADD COLUMN IF NOT EXISTS "visibility" text;

-- Organisations that were public before this column existed stay public, so
-- this is a decision about one organisation, not a behaviour change for all.
UPDATE "org_profiles" SET "visibility" = 'public' WHERE "visibility" IS NULL;

-- The owner's decision of 2026-11-30: revamp-it is kept, with everything
-- entered for it, and is no longer shown.
UPDATE "org_profiles" SET "visibility" = 'private' WHERE "org_id" = 'revamp-it';

ALTER TABLE "org_profiles" ALTER COLUMN "visibility" SET DEFAULT 'private';
ALTER TABLE "org_profiles" ALTER COLUMN "visibility" SET NOT NULL;

ALTER TABLE "org_profiles" DROP CONSTRAINT IF EXISTS "org_profiles_visibility_check";
ALTER TABLE "org_profiles"
  ADD CONSTRAINT "org_profiles_visibility_check" CHECK ("visibility" IN ('private', 'public'));
