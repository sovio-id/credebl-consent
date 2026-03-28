CREATE SCHEMA "consent_management";
--> statement-breakpoint
CREATE TABLE "consent_management"."consent_notices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"notice_code" text NOT NULL,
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
	"data_processors" jsonb[] NOT NULL,
	"user_data" text[] NOT NULL,
	"rights_of_the_data_principal" text NOT NULL,
	"processing_rules" jsonb DEFAULT '{}'::jsonb NOT NULL,
	CONSTRAINT "consent_notices_id_unique" UNIQUE("id")
);
--> statement-breakpoint
CREATE TABLE "consent_management"."consent_receipts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"notice_id" uuid NOT NULL,
	"consent_id" text NOT NULL,
	"jws_payload" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"status" text NOT NULL,
	CONSTRAINT "consent_receipts_id_unique" UNIQUE("id")
);
--> statement-breakpoint
CREATE TABLE "consent_management"."consent_records" (
	"id" text PRIMARY KEY NOT NULL,
	"transaction_id" text NOT NULL,
	"noticeId" text NOT NULL,
	"record" jsonb NOT NULL,
	"status" text NOT NULL,
	"createdBy" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "consent_records_id_unique" UNIQUE("id"),
	CONSTRAINT "consent_records_transaction_id_unique" UNIQUE("transaction_id")
);
--> statement-breakpoint
ALTER TABLE "consent_management"."consent_receipts" ADD CONSTRAINT "consent_receipts_notice_id_consent_notices_id_fk" FOREIGN KEY ("notice_id") REFERENCES "consent_management"."consent_notices"("id") ON DELETE cascade ON UPDATE no action;