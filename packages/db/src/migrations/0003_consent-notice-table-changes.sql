ALTER TABLE "consent_management"."consent_notices" RENAME COLUMN "duration" TO "validity_duration";--> statement-breakpoint
ALTER TABLE "consent_management"."consent_notices" RENAME COLUMN "policy_url" TO "privacy_notice";--> statement-breakpoint
ALTER TABLE "consent_management"."consent_notices" RENAME COLUMN "user_data" TO "pii_information";--> statement-breakpoint
ALTER TABLE "consent_management"."consent_notices" RENAME COLUMN "rights_of_the_data_principal" TO "privacy_rights";