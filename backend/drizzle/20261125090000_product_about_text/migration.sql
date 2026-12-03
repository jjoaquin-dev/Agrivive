ALTER TABLE "sellers_product" ADD COLUMN IF NOT EXISTS "description" text;
--> statement-breakpoint
ALTER TABLE "sellers_product" ADD COLUMN IF NOT EXISTS "storage_tip" text;
--> statement-breakpoint
ALTER TABLE "sellers_product" ADD COLUMN IF NOT EXISTS "best_for" text;
