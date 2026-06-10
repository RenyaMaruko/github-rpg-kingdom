-- Convert is_own_repo from integer to boolean
-- Step 1: Drop the existing integer default
ALTER TABLE "user_activities" ALTER COLUMN "is_own_repo" DROP DEFAULT;--> statement-breakpoint
-- Step 2: Change the data type with USING to convert 0->false, 1->true
ALTER TABLE "user_activities" ALTER COLUMN "is_own_repo" SET DATA TYPE boolean USING CASE WHEN is_own_repo = 1 THEN true ELSE false END;--> statement-breakpoint
-- Step 3: Set the new boolean default
ALTER TABLE "user_activities" ALTER COLUMN "is_own_repo" SET DEFAULT false;
