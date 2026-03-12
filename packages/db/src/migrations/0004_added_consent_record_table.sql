CREATE TABLE "consent_management"."consent_records" (
	"id" text PRIMARY KEY NOT NULL,
	"transaction_id" text NOT NULL,
	"noticeId" text NOT NULL,
	"record" jsonb NOT NULL,
	"status" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "consent_records_id_unique" UNIQUE("id")
);
--> statement-breakpoint
ALTER TABLE "consent_management"."consent_receipts" ADD COLUMN "status" text NOT NULL;