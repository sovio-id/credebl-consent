CREATE TABLE "consent_management"."consent_receipts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"notice_id" uuid NOT NULL,
	"consent_id" uuid NOT NULL,
	"jws_payload" text NOT NULL,
	"issued_at" timestamp NOT NULL,
	"delivered_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "consent_receipts_id_unique" UNIQUE("id")
);
--> statement-breakpoint
ALTER TABLE "consent_management"."consent_receipts" ADD CONSTRAINT "consent_receipts_notice_id_consent_notices_id_fk" FOREIGN KEY ("notice_id") REFERENCES "consent_management"."consent_notices"("id") ON DELETE cascade ON UPDATE no action;