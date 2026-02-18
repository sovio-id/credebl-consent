CREATE SCHEMA "consent_management";
--> statement-breakpoint
CREATE TABLE "consent_management"."consent_notices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"language" text NOT NULL,
	"purposes" text NOT NULL,
	"duration" text NOT NULL,
	"policy_url" text NOT NULL,
	"version" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"organization_id" uuid NOT NULL,
	"processing_data" text NOT NULL,
	"data_processors" text NOT NULL,
	"user_data" text NOT NULL,
	CONSTRAINT "consent_notices_id_unique" UNIQUE("id")
);
