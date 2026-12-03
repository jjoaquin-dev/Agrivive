CREATE TABLE "seller_media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"seller_id" text NOT NULL,
	"media_type" text NOT NULL,
	"object_key" text NOT NULL UNIQUE,
	"content_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "seller_media_seller_order_idx" ON "seller_media" ("seller_id","sort_order","created_at");--> statement-breakpoint
ALTER TABLE "seller_media" ADD CONSTRAINT "seller_media_seller_id_user_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "user"("id") ON DELETE CASCADE;