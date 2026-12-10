ALTER TABLE "listings" ADD COLUMN "year_built" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "listings" ALTER COLUMN "year_built" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "listings" ADD COLUMN "photos" jsonb DEFAULT '[]'::jsonb NOT NULL;
