CREATE TABLE IF NOT EXISTS "village_members" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"login" varchar(255) NOT NULL,
	"avatar_url" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "village_members_user_login_unique" UNIQUE("user_id","login")
);
--> statement-breakpoint
DO $$ BEGIN
 ALTER TABLE "village_members" ADD CONSTRAINT "village_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;
