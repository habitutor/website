ALTER TABLE "referral_code" ADD COLUMN "previous_code" text;--> statement-breakpoint
ALTER TABLE "referral_code" ADD CONSTRAINT "referral_code_previous_code_unique" UNIQUE("previous_code");