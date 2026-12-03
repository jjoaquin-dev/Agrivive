import { relations } from "drizzle-orm/_relations";
import { sql } from "drizzle-orm";
import { decimal, integer, jsonb, smallint } from "drizzle-orm/pg-core";
import {
  pgTable,
  text,
  timestamp,
  boolean,
  index,
  uniqueIndex,
  pgEnum,
  uuid,
  doublePrecision,
} from "drizzle-orm/pg-core";

import {
  account_status_enum,
  accreditation_status_enum,
  admin_permission_enum,
  roleEnum,
  user_moderation_action_enum,
} from "./schema-enums";

export {
  account_status_enum,
  accreditation_status_enum,
  admin_permission_enum,
  roleEnum,
  user_moderation_action_enum,
};

export const notification_device_platform_enum = pgEnum("notification_device_platform", [
  "android",
  "ios",
  "web",
]);
export const notification_outbox_status_enum = pgEnum("notification_outbox_status", [
  "pending",
  "processing",
  "sent",
  "failed",
]);
export const notification_type_enum = pgEnum("notification_type", [
  "seller_message",
  "buyer_message",
  "seller_listing",
  "seller_boost",
  "seller_alert",
]);

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  phone: text("phone"),
  image: text("image"),
  role: roleEnum().array().default(["buyer"]),
  accountStatus: account_status_enum("account_status").default("active").notNull(),
  suspendedUntil: timestamp("suspended_until", { withTimezone: true }),
  statusReason: text("status_reason"),
  isActive: boolean("is_active").default(true).notNull(),
  lastActiveAt: timestamp("last_active_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  twoFactorEnabled: boolean("two_factor_enabled").default(false).notNull(),
  termsAcceptedAt: timestamp("terms_accepted_at", { withTimezone: true }),
  termsVersion: text("terms_version"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

export const twoFactor = pgTable("two_factor", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  secret: text("secret").notNull(),
  backupCodes: text("backup_codes").notNull(),
  verified: boolean("verified").default(true).notNull(),
  failedVerificationCount: integer("failed_verification_count").default(0).notNull(),
  lockedUntil: timestamp("locked_until"),
}, (table) => [index("two_factor_user_id_idx").on(table.userId)]);

export const sellers_profile = pgTable("sellers_profile", {
  id: uuid("id").defaultRandom().primaryKey().notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  shopName: text("shop_name").notNull(),
  detailAddress: text("detail_address").notNull(),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  phoneNumber: text("phone_number"),
  pickupInstructions: text("pickup_instructions"),
  /** How many pickups may overlap at the same time at this stall. */
  /** Longest pickup range a buyer may choose, in minutes ("Pick up within"). */
  pickupWithinMinutes: integer("pickup_within_minutes").default(120).notNull(),
  /** Manila date (YYYY-MM-DD) the stall is closed for. The weekly hours stay untouched. */
  closedDate: text("closed_date"),
  awayStartedAt: timestamp("away_started_at", { withTimezone: true }),
  awayUntil: timestamp("away_until", { withTimezone: true }),
  awayReason: text("away_reason"),
  isCurrent: boolean("is_current").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),

  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
}, (table) => [uniqueIndex("sellers_profile_current_user_unique").on(table.userId)
  .where(sql`${table.isCurrent} = true`)]);

export const product_type_enum = pgEnum("product_type", [
  "Leafy Greens",
  "Root and Tuber Vegetables",
  "Bulb and Stem Vegetables",
  "Flower Vegetables",
  "Fruit Vegetables",
  "Seeds and Legumes",
  "Root Vegetables",
  "Bulb Vegetables",
  "Stem Vegetables",
  "Pod Vegetables",
  "Tuber Vegetables",
  "Seed Vegetables",
]);
export const vegetable_category_enum = pgEnum("vegetable_category", [
  "Leafy Greens",
  "Root Vegetables",
  "Bulb Vegetables",
  "Stem Vegetables",
  "Flower Vegetables",
  "Fruit Vegetables",
  "Pod Vegetables",
  "Tuber Vegetables",
  "Seed Vegetables",
]);
export const vegetable_review_status_enum = pgEnum("vegetable_review_status", [
  "draft",
  "approved",
  "inactive",
]);
export const scaling_type_enum = pgEnum("scaling_type", [
  "sack",
  "kilo",
  "pile",
]);
export const vegetable_catalog = pgTable("vegetable_catalog", {
  id: uuid("id").defaultRandom().primaryKey().notNull(),
  filipinoName: text("filipino_name").notNull(),
  englishName: text("english_name").notNull(),
  searchAliases: jsonb("search_aliases").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  searchText: text("search_text").notNull(),
  category: vegetable_category_enum().notNull(),
  scientificName: text("scientific_name"),
  sourceUrl: text("source_url").notNull(),
  reviewStatus: vegetable_review_status_enum("review_status").default("approved").notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
}, (table) => [
  uniqueIndex("vegetable_catalog_filipino_name_unique").on(table.filipinoName),
  index("vegetable_catalog_search_text_idx").on(table.searchText),
  index("vegetable_catalog_category_idx").on(table.category),
]);
export const sellers_product = pgTable("sellers_product", {
  id: uuid("id").defaultRandom().primaryKey().notNull(),

  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  vegetableCatalogId: uuid("vegetable_catalog_id")
    .references(() => vegetable_catalog.id, { onDelete: "restrict" }),
  productName: text("product_name").notNull(),
  imagUrl: text("image_url"),
  /** Optional seller text shown on the buyer product page. */
  description: text("description"),
  storageTip: text("storage_tip"),
  bestFor: text("best_for"),
  productPrice: decimal("product_price", { precision: 10, scale: 2 }),
  basePrice: decimal("base_price", { precision: 10, scale: 2 }),
  /** Pesos taken off every 6 hours after the first Boost post, down to minimumPrice. */
  priceReductionAmount: decimal("price_reduction_amount", { precision: 10, scale: 2 }).default("0").notNull(),
  minimumPrice: decimal("minimum_price", { precision: 10, scale: 2 }),
  /** The seller can pause the automatic 6-hour drops without losing the amount or final price. */
  priceReductionEnabled: boolean("price_reduction_enabled").default(true).notNull(),
  // The seller allowed automatic follow-up posts and re-boosts for this listing. Off until they accept.
  autoPostEnabled: boolean("auto_post_enabled").default(false).notNull(),
  autoPostAcceptedAt: timestamp("auto_post_accepted_at", { withTimezone: true }),
  priceScheduleStartedAt: timestamp("price_schedule_started_at", { withTimezone: true }),
  priceReductionPeriodsApplied: integer("price_reduction_periods_applied").default(0).notNull(),
  productQty: decimal("product_qty", {
    precision: 10,
    scale: 2,
  }),
  originalQty: decimal("original_qty", { precision: 10, scale: 2 }),
  lowStockThreshold: decimal("low_stock_threshold", { precision: 10, scale: 2 }),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  isMarketable: boolean("is_marketable").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  productType: product_type_enum().notNull(),
  scalingType: scaling_type_enum().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
}, (table) => [
  index("sellers_product_marketplace_visibility_idx")
    .on(table.isActive, table.isMarketable, table.publishedAt),
  index("sellers_product_user_id_created_at_idx")
    .on(table.userId, table.createdAt),
]);

export const buyer_saved_products = pgTable("buyer_saved_products", {
  id: uuid("id").defaultRandom().primaryKey().notNull(),
  buyerId: text("buyer_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  productId: uuid("product_id")
    .notNull()
    .references(() => sellers_product.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("buyer_saved_products_buyer_product_unique").on(table.buyerId, table.productId),
  index("buyer_saved_products_buyer_created_idx").on(table.buyerId, table.createdAt),
]);

export const seller_follows = pgTable("seller_follows", {
  id: uuid("id").defaultRandom().primaryKey(),
  buyerId: text("buyer_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  sellerId: text("seller_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("seller_follows_buyer_seller_unique").on(table.buyerId, table.sellerId),
  index("seller_follows_seller_created_idx").on(table.sellerId, table.createdAt),
]);

export const seller_listing_events = pgTable("seller_listing_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  productId: uuid("product_id").notNull().references(() => sellers_product.id, { onDelete: "cascade" }),
  sellerId: text("seller_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  shopName: text("shop_name").notNull(),
  productName: text("product_name").notNull(),
  eventType: text("event_type").default("new_listing").notNull(),
  metadata: jsonb("metadata").$type<{
    oldPrice?: string;
    newPrice?: string;
    priceReductionPercent?: number;
    stock?: string;
  }>().default(sql`'{}'::jsonb`).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
}, (table) => [
  index("seller_listing_events_product_idx").on(table.productId, table.eventType),
  index("seller_listing_events_pending_idx").on(table.processedAt, table.createdAt),
]);

export const buyer_listing_notices = pgTable("buyer_listing_notices", {
  id: uuid("id").defaultRandom().primaryKey(),
  buyerId: text("buyer_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  eventId: uuid("event_id").notNull().references(() => seller_listing_events.id, { onDelete: "cascade" }),
  readAt: timestamp("read_at", { withTimezone: true }),
  /** Set when the follower's email about this update was sent. */
  emailSentAt: timestamp("email_sent_at", { withTimezone: true }),
  emailAttempts: smallint("email_attempts").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("buyer_listing_notices_buyer_event_unique").on(table.buyerId, table.eventId),
  index("buyer_listing_notices_buyer_created_idx").on(table.buyerId, table.createdAt),
]);

export const notification_devices = pgTable("notification_devices", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  platform: notification_device_platform_enum("platform").notNull(),
  pushToken: text("push_token").notNull(),
  deviceId: text("device_id"),
  isEnabled: boolean("is_enabled").default(true).notNull(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).defaultNow().notNull(),
  invalidatedAt: timestamp("invalidated_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
}, (table) => [
  uniqueIndex("notification_devices_push_token_unique").on(table.pushToken),
  index("notification_devices_user_enabled_idx").on(table.userId, table.isEnabled),
]);

export const notification_outbox = pgTable("notification_outbox", {
  id: uuid("id").defaultRandom().primaryKey(),
  recipientUserId: text("recipient_user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  type: notification_type_enum("type").notNull(),
  aggregationKey: text("aggregation_key").notNull(),
  dedupeKey: text("dedupe_key").notNull(),
  referenceId: text("reference_id"),
  itemCount: integer("item_count").default(1).notNull(),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
  status: notification_outbox_status_enum("status").default("pending").notNull(),
  attemptCount: integer("attempt_count").default(0).notNull(),
  availableAt: timestamp("available_at", { withTimezone: true }).defaultNow().notNull(),
  lockedAt: timestamp("locked_at", { withTimezone: true }),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  failedAt: timestamp("failed_at", { withTimezone: true }),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
}, (table) => [
  uniqueIndex("notification_outbox_dedupe_unique").on(table.dedupeKey),
  index("notification_outbox_pending_idx").on(table.status, table.availableAt, table.createdAt),
  index("notification_outbox_recipient_idx").on(table.recipientUserId, table.createdAt),
]);

export const listing_cycles = pgTable("listing_cycles", {
  id: uuid("id").defaultRandom().primaryKey(),
  productId: uuid("product_id").notNull().references(() => sellers_product.id, { onDelete: "cascade" }),
  vegetableCatalogId: uuid("vegetable_catalog_id")
    .references(() => vegetable_catalog.id, { onDelete: "restrict" }),
  scalingType: scaling_type_enum("scaling_type").notNull(),
  vegetableKey: text("vegetable_key").notNull(),
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
  originalQty: decimal("original_qty", { precision: 10, scale: 2 }).notNull(),
}, (table) => [
  index("listing_cycles_product_started_idx").on(table.productId, table.startedAt),
  index("listing_cycles_catalog_started_idx").on(table.vegetableCatalogId, table.startedAt),
  index("listing_cycles_catalog_unit_started_idx").on(table.vegetableCatalogId, table.scalingType, table.startedAt),
  index("listing_cycles_vegetable_started_idx").on(table.vegetableKey, table.startedAt),
]);

export const seller_boost_reason_enum = pgEnum("seller_boost_reason", [
  "initial",
  "price_reduction",
]);
export const seller_boost_status_enum = pgEnum("seller_boost_status", [
  "prompt",
  "queued",
  "sent",
  "failed",
  "dismissed",
]);

export const seller_visibility_boosts = pgTable("seller_visibility_boosts", {
  id: uuid("id").defaultRandom().primaryKey(),
  listingCycleId: uuid("listing_cycle_id").notNull().references(() => listing_cycles.id, { onDelete: "cascade" }),
  productId: uuid("product_id").notNull().references(() => sellers_product.id, { onDelete: "cascade" }),
  sellerId: text("seller_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  reason: seller_boost_reason_enum("reason").notNull(),
  reductionPeriod: integer("reduction_period").default(0).notNull(),
  boostKey: text("boost_key").notNull(),
  status: seller_boost_status_enum().default("queued").notNull(),
  retryCount: integer("retry_count").default(0).notNull(),
  leaseUntil: timestamp("lease_until", { withTimezone: true }),
  nextAttemptAt: timestamp("next_attempt_at", { withTimezone: true }).defaultNow().notNull(),
  readAt: timestamp("read_at", { withTimezone: true }),
  followUpDueAt: timestamp("follow_up_due_at", { withTimezone: true }),
  followUpAttempts: integer("follow_up_attempts").default(0).notNull(),
  priceBefore: decimal("price_before", { precision: 10, scale: 2 }),
  priceAfter: decimal("price_after", { precision: 10, scale: 2 }),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  lastError: text("last_error"),
  priceDropSetupAt: timestamp("price_drop_setup_at", { withTimezone: true }),
  priceDropSetupNotifiedAt: timestamp("price_drop_setup_notified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (table) => [
  uniqueIndex("seller_visibility_boosts_key_unique").on(table.boostKey),
  index("seller_visibility_boosts_due_idx").on(table.status, table.nextAttemptAt),
  index("seller_visibility_boosts_follow_up_idx").on(table.followUpDueAt),
  index("seller_visibility_boosts_setup_idx").on(table.priceDropSetupAt),
  index("seller_visibility_boosts_seller_created_idx").on(table.sellerId, table.createdAt),
  index("seller_visibility_boosts_seller_read_created_idx").on(table.sellerId, table.readAt, table.createdAt),
]);

export const product_stock_adjustments = pgTable("product_stock_adjustments", {
  id: uuid("id").defaultRandom().primaryKey(),
  productId: uuid("product_id").notNull().references(() => sellers_product.id, { onDelete: "restrict" }),
  sellerId: text("seller_id").notNull().references(() => user.id, { onDelete: "restrict" }),
  delta: decimal("delta", { precision: 11, scale: 2 }).notNull(),
  beforeQty: decimal("before_qty", { precision: 10, scale: 2 }).notNull(),
  afterQty: decimal("after_qty", { precision: 10, scale: 2 }).notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("product_stock_adjustments_product_created_idx").on(table.productId, table.createdAt)]);

export const order_status = pgEnum("order_status", [
  "pending",
  "completed",
  "cancelled",
  "expired",
  "declined",
]);

export const checkouts = pgTable(
  "checkouts",
  {
    id: uuid("id").defaultRandom().primaryKey().notNull(),
    buyersId: text("buyers_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    idempotencyKey: text("idempotency_key").notNull(),
    requestFingerprint: text("request_fingerprint").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("checkouts_buyer_key_unique").on(
      table.buyersId,
      table.idempotencyKey,
    ),
  ],
);

export const orders = pgTable("orders", {
  id: uuid("id").defaultRandom().primaryKey().notNull(),
  checkoutId: uuid("checkout_id").references(() => checkouts.id, {
    onDelete: "restrict",
  }),
  buyersId: text("buyers_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  sellersId: text("sellers_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  status: order_status().notNull().default("pending"),
  cancelledBy: text("cancelled_by"),
  cancellationReason: text("cancellation_reason"),
  totalAmount: decimal("total_amount").notNull(),
  /** The reserved pickup range. The QR works from the moment of the reservation until pickupEnd + 15 minutes (= expiresAt). */
  pickupStart: timestamp("pickup_start", { withTimezone: true }),
  pickupEnd: timestamp("pickup_end", { withTimezone: true }),
  confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
  /** "manual" when the seller confirmed, "auto" after the 3-hour wait. */
  confirmationMode: text("confirmation_mode"),
  packedAt: timestamp("packed_at", { withTimezone: true }),
  readyAt: timestamp("ready_at", { withTimezone: true }),
  declinedAt: timestamp("declined_at", { withTimezone: true }),
  noShowAt: timestamp("no_show_at", { withTimezone: true }),
  /** False for extra orders from one buyer: more than 5 to the same seller in 7 days. They add 0 points and are left out of seller counts and rankings. */
  countsForRanking: boolean("counts_for_ranking").default(true).notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  cancelledAt: timestamp("cancelled_at", { withTimezone: true }),
  expiredAt: timestamp("expired_at", { withTimezone: true }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
}, (table) => [
  index("orders_buyers_id_created_at_idx").on(table.buyersId, table.createdAt),
  index("orders_sellers_id_created_at_idx").on(table.sellersId, table.createdAt),
  index("orders_status_expires_at_idx").on(table.status, table.expiresAt),
]);

export const seller_scan_grace = pgTable("seller_scan_grace", {
  orderId: uuid("order_id").primaryKey().references(() => orders.id, { onDelete: "cascade" }),
  sellerId: text("seller_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  graceUntil: timestamp("grace_until", { withTimezone: true }).notNull(),
});

export const order_inquiries = pgTable("order_inquiries", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  buyerId: text("buyer_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  sellerId: text("seller_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  reply: text("reply"),
  repliedAt: timestamp("replied_at", { withTimezone: true }),
  deadlineStage: smallint("deadline_stage").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [uniqueIndex("order_inquiries_one_open_per_order").on(table.orderId)
  .where(sql`${table.repliedAt} is null`)]);

export const order_reviews = pgTable("order_reviews", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id").notNull().unique().references(() => orders.id, { onDelete: "cascade" }),
  buyerId: text("buyer_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  sellerId: text("seller_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  /** Service stars (pickup, communication, accuracy). The seller's trust rating is the average of this column. */
  rating: smallint("rating").notNull(),
  /** Product stars for the whole order. Null on old reviews. Never feeds seller trust or ranking. */
  productRating: smallint("product_rating"),
  review: text("review"),
  /** Set by the review-bomb check. An ignored rating stays on file but never counts. */
  ignoredAt: timestamp("ignored_at", { withTimezone: true }),
  /** Private storage key of the optional photo. */
  photoKey: text("photo_key"),
  sellerResponse: text("seller_response"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  /** Set when the buyer edits inside the edit window. */
  updatedAt: timestamp("updated_at", { withTimezone: true }),
});

export const order_reports = pgTable("order_reports", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  reporterId: text("reporter_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  subjectId: text("subject_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  details: text("details").notNull(),
  /** submitted | pending_corroboration | in_review | confirmed | rejected | resolved | dismissed | disputed | overturned */
  status: text("status").default("submitted").notNull(),
  resolution: text("resolution"),
  adminNotes: text("admin_notes"),
  assignedAdminId: text("assigned_admin_id").references(() => user.id, { onDelete: "set null" }),
  reviewedBy: text("reviewed_by").references(() => user.id, { onDelete: "set null" }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
}, (table) => [
  uniqueIndex("order_reports_order_reporter_unique").on(table.orderId, table.reporterId),
  index("order_reports_subject_status_idx").on(table.subjectId, table.status),
]);

export const order_report_evidence = pgTable("order_report_evidence", {
  id: uuid("id").defaultRandom().primaryKey(),
  reportId: uuid("report_id").notNull().references(() => order_reports.id, { onDelete: "cascade" }),
  objectKey: text("object_key").notNull().unique(),
  contentType: text("content_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("order_report_evidence_report_created_idx").on(table.reportId, table.createdAt)]);

export const product_inquiries = pgTable("product_inquiries", {
  id: uuid("id").defaultRandom().primaryKey(),
  productId: uuid("product_id").notNull().references(() => sellers_product.id, { onDelete: "cascade" }),
  buyerId: text("buyer_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  sellerId: text("seller_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  question: text("question").notNull(),
  reply: text("reply"),
  repliedAt: timestamp("replied_at", { withTimezone: true }),
  deadlineStage: smallint("deadline_stage").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("product_inquiries_one_open_per_buyer_product_idx")
    .on(table.productId, table.buyerId)
    .where(sql`${table.repliedAt} is null`),
  index("product_inquiries_seller_created_idx").on(table.sellerId, table.createdAt),
  index("product_inquiries_buyer_product_idx").on(table.buyerId, table.productId, table.createdAt),
]);

export const conversation_context_enum = pgEnum("conversation_context", ["product", "order", "seller"]);
export const conversation_status_enum = pgEnum("conversation_status", ["open", "closed"]);

export const conversations = pgTable("conversations", {
  id: uuid("id").defaultRandom().primaryKey(),
  contextType: conversation_context_enum("context_type").notNull(),
  contextKey: text("context_key").notNull().unique(),
  buyerId: text("buyer_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  sellerId: text("seller_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => sellers_product.id, { onDelete: "set null" }),
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "cascade" }),
  status: conversation_status_enum().default("open").notNull(),
  lastMessageAt: timestamp("last_message_at", { withTimezone: true }).defaultNow().notNull(),
  /** Set while a buyer message in a direct chat is waiting for the seller's reply. Drives the 12h/24h/48h trust timers. */
  awaitingReplySince: timestamp("awaiting_reply_since", { withTimezone: true }),
  deadlineStage: smallint("deadline_stage").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
}, (table) => [
  index("conversations_awaiting_reply_idx").on(table.awaitingReplySince).where(sql`${table.awaitingReplySince} is not null`),
  index("conversations_buyer_last_message_idx").on(table.buyerId, table.lastMessageAt),
  index("conversations_seller_last_message_idx").on(table.sellerId, table.lastMessageAt),
  index("conversations_product_idx").on(table.productId),
  index("conversations_order_idx").on(table.orderId),
]);

export const conversation_participants = pgTable("conversation_participants", {
  id: uuid("id").defaultRandom().primaryKey(),
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  lastReadAt: timestamp("last_read_at", { withTimezone: true }),
  archivedAt: timestamp("archived_at", { withTimezone: true }),
  blockedAt: timestamp("blocked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("conversation_participants_conversation_user_unique").on(table.conversationId, table.userId),
  index("conversation_participants_user_idx").on(table.userId, table.lastReadAt),
]);

export const conversation_messages = pgTable("conversation_messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id, { onDelete: "cascade" }),
  senderId: text("sender_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  clientMessageId: text("client_message_id").notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("conversation_messages_client_id_unique").on(table.conversationId, table.clientMessageId),
  index("conversation_messages_conversation_created_idx").on(table.conversationId, table.createdAt),
]);

export const trust_events = pgTable("trust_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventKey: text("event_key").notNull().unique(),
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "cascade" }),
  subjectId: text("subject_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  classification: text("classification").notNull(),
  sourceId: uuid("source_id"),
  /** Points this event adds. Null on old rows, which use the weight of their kind. */
  weight: integer("weight"),
  /** Plain-words reason shown to the person. */
  reason: text("reason"),
  policyVersion: text("policy_version").notNull().default("v1-warning-only"),
  invalidatedAt: timestamp("invalidated_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index("trust_events_monitor_subject_idx").on(table.subjectId, table.classification, table.invalidatedAt),
  index("trust_events_monitor_global_idx").on(table.classification, table.invalidatedAt),
]);

export const trust_notices = pgTable("trust_notices", {
  id: uuid("id").defaultRandom().primaryKey(),
  noticeKey: text("notice_key").notNull().unique(),
  recipientId: text("recipient_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  /** Full plain-words message: what happened, the rule, points, level, how long, how to avoid it, how to dispute. */
  detail: text("detail"),
  attempts: integer("attempts").default(0).notNull(),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const trust_corrections = pgTable("trust_corrections", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventId: uuid("event_id").notNull().unique().references(() => trust_events.id, { onDelete: "cascade" }),
  requesterId: text("requester_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  outcome: text("outcome").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const trust_actions = pgTable("trust_actions", {
  id: uuid("id").defaultRandom().primaryKey(),
  actionKey: text("action_key").notNull().unique(),
  subjectId: text("subject_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  actionType: text("action_type").notNull(),
  /** notice | warning | pause_24h | pause_3d | block. Null on old rows. */
  level: text("level"),
  weightedPoints: integer("weighted_points").notNull(),
  policyVersion: text("policy_version").notNull(),
  reason: text("reason").notNull(),
  sourceEventId: uuid("source_event_id").references(() => trust_events.id, { onDelete: "set null" }),
  sourceOrderId: uuid("source_order_id").references(() => orders.id, { onDelete: "set null" }),
  startsAt: timestamp("starts_at", { withTimezone: true }).defaultNow().notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
  revokedBy: text("revoked_by").references(() => user.id, { onDelete: "set null" }),
  revocationReason: text("revocation_reason"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index("trust_actions_subject_active_idx").on(table.subjectId, table.actionType, table.revokedAt, table.endsAt),
  index("trust_actions_source_order_idx").on(table.sourceOrderId),
]);

export const ordered_items = pgTable("ordered_items", {
  id: uuid("id").defaultRandom().primaryKey().notNull(),

  ordersId: uuid("orders_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id")
    .notNull()
    .references(() => sellers_product.id, { onDelete: "restrict" }),
  productName: text("product_name"),
  scalingType: scaling_type_enum("scaling_type"),
  quantity: decimal("quantity", {
    precision: 10,
    scale: 2,
  }),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(),
  subtotal: decimal("subtotal", {
    precision: 20,
    scale: 2,
  }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
}, (table) => [
  index("ordered_items_orders_id_idx").on(table.ordersId),
  index("ordered_items_product_id_idx").on(table.productId),
]);

export const fb_post_logs = pgTable("fb_post_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  productId: uuid("product_id").notNull().references(() => sellers_product.id, { onDelete: "cascade" }),
  postType: text("post_type").notNull(),
  facebookPostId: text("facebook_post_id"),
  caption: text("caption"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  postedAt: timestamp("posted_at", { withTimezone: true }).defaultNow().notNull(),
  status: text("status").notNull(),
}, (table) => [
  index("fb_post_logs_product_idx").on(table.productId, table.postedAt),
]);

export const instagram_post_logs = pgTable("instagram_post_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  productId: uuid("product_id").notNull().references(() => sellers_product.id, { onDelete: "cascade" }),
  postType: text("post_type").notNull(),
  instagramPostId: text("instagram_post_id"),
  postUrl: text("post_url"),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  postedAt: timestamp("posted_at", { withTimezone: true }).defaultNow().notNull(),
  status: text("status").notNull(),
}, (table) => [
  index("instagram_post_logs_product_idx").on(table.productId, table.postedAt),
]);

export const seller_notifications = pgTable("seller_notifications", {
  id: uuid("id").defaultRandom().primaryKey(),
  sellerId: text("seller_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => sellers_product.id, { onDelete: "cascade" }),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default(sql`'{}'::jsonb`),
  dedupeKey: text("dedupe_key").notNull(),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  uniqueIndex("seller_notifications_dedupe_unique").on(table.dedupeKey),
  index("seller_notifications_seller_created_idx").on(table.sellerId, table.createdAt.desc()),
]);

export const seller_notification_settings = pgTable("seller_notification_settings", {
  sellerId: text("seller_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
  stockPrice: boolean("stock_price").default(true).notNull(),
  boost: boolean("boost").default(true).notNull(),
  account: boolean("account").default(true).notNull(),
  nightMode: boolean("night_mode").default(false).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

// ---------------------------------------------------------------------------
// Pickup scheduling, QR pickup, declines, no-shows and trust disputes
// ---------------------------------------------------------------------------

export const seller_opening_hours = pgTable("seller_opening_hours", {
  id: uuid("id").defaultRandom().primaryKey(),
  sellerId: text("seller_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  /** 0 = Sunday ... 6 = Saturday (Manila). */
  weekday: smallint("weekday").notNull(),
  isClosed: boolean("is_closed").default(false).notNull(),
  /** Minutes after midnight, Manila time. */
  opensMinute: smallint("opens_minute").notNull(),
  closesMinute: smallint("closes_minute").notNull(),
}, (table) => [uniqueIndex("seller_opening_hours_day_unique").on(table.sellerId, table.weekday)]);

export const seller_away_periods = pgTable("seller_away_periods", {
  id: uuid("id").defaultRandom().primaryKey(),
  sellerId: text("seller_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
  endedAt: timestamp("ended_at", { withTimezone: true }),
  reason: text("reason"),
}, (table) => [index("seller_away_periods_seller_idx").on(table.sellerId, table.startedAt)]);

export const order_status_history = pgTable("order_status_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  status: text("status").notNull(),
  actorId: text("actor_id"),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("order_status_history_order_idx").on(table.orderId, table.createdAt)]);

export const order_qr_scans = pgTable("order_qr_scans", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "cascade" }),
  sellerId: text("seller_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  /** ok | invalid | expired | not_yet_valid | wrong_seller | cancelled | completed | not_confirmed | decline_open */
  result: text("result").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("order_qr_scans_order_idx").on(table.orderId, table.createdAt)]);

export const order_declines = pgTable("order_declines", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id").notNull().unique().references(() => orders.id, { onDelete: "cascade" }),
  buyerId: text("buyer_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  sellerId: text("seller_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  reasonValid: boolean("reason_valid").notNull(),
  details: text("details"),
  items: jsonb("items").$type<{ itemId: string; quantity: number }[]>().notNull(),
  isFull: boolean("is_full").notNull(),
  photoKey: text("photo_key").notNull(),
  photoHash: text("photo_hash").notNull(),
  /** True when the same picture was already used on another decline. The system then closes it as false or reused. */
  photoReused: boolean("photo_reused").default(false).notNull(),
  declinedAt: timestamp("declined_at", { withTimezone: true }).defaultNow().notNull(),
  sellerDueAt: timestamp("seller_due_at", { withTimezone: true }).notNull(),
  sellerResponse: text("seller_response"),
  sellerPhotoKey: text("seller_photo_key"),
  sellerNote: text("seller_note"),
  sellerRespondedAt: timestamp("seller_responded_at", { withTimezone: true }),
  /** pending_seller | seller_fault | buyer_invalid | buyer_false_photo | disputed | overturned */
  status: text("status").default("pending_seller").notNull(),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
}, (table) => [index("order_declines_status_idx").on(table.status, table.sellerDueAt)]);

export const buyer_no_shows = pgTable("buyer_no_shows", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id").notNull().unique().references(() => orders.id, { onDelete: "cascade" }),
  buyerId: text("buyer_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  markedBy: text("marked_by").notNull(),
  /** Which missed pickup this is for the buyer. Every one adds 2 points. */
  sequence: integer("sequence").notNull(),
  weight: integer("weight").notNull(),
  excused: boolean("excused").default(false).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("buyer_no_shows_buyer_idx").on(table.buyerId, table.createdAt)]);

export const order_excuses = pgTable("order_excuses", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id").notNull().unique().references(() => orders.id, { onDelete: "cascade" }),
  buyerId: text("buyer_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  details: text("details"),
  /** pending | confirmed | rejected */
  status: text("status").default("pending").notNull(),
  decidedBy: text("decided_by"),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [index("order_excuses_buyer_idx").on(table.buyerId, table.createdAt)]);

export const order_reschedules = pgTable("order_reschedules", {
  id: uuid("id").defaultRandom().primaryKey(),
  orderId: uuid("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  proposedBy: text("proposed_by").notNull(),
  reason: text("reason").notNull(),
  oldStart: timestamp("old_start", { withTimezone: true }).notNull(),
  oldEnd: timestamp("old_end", { withTimezone: true }).notNull(),
  newStart: timestamp("new_start", { withTimezone: true }).notNull(),
  newEnd: timestamp("new_end", { withTimezone: true }).notNull(),
  /** pending | accepted | rejected | withdrawn */
  status: text("status").default("pending").notNull(),
  respondedAt: timestamp("responded_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (table) => [
  index("order_reschedules_order_idx").on(table.orderId, table.createdAt),
  uniqueIndex("order_reschedules_one_pending").on(table.orderId).where(sql`${table.status} = 'pending'`),
]);

export const trust_disputes = pgTable("trust_disputes", {
  id: uuid("id").defaultRandom().primaryKey(),
  eventId: uuid("event_id").notNull().references(() => trust_events.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  /** upheld | rejected | unresolved. The system decides when the dispute is sent. */
  status: text("status").notNull(),
  decision: text("decision"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("trust_disputes_one_per_event").on(table.eventId),
  index("trust_disputes_status_idx").on(table.status, table.createdAt),
]);

export const seller_flags = pgTable("seller_flags", {
  id: uuid("id").defaultRandom().primaryKey(),
  sellerId: text("seller_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  /** under_watch | needs_review | repeat_returns */
  kind: text("kind").notNull(),
  detail: text("detail"),
  openedAt: timestamp("opened_at", { withTimezone: true }).defaultNow().notNull(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("seller_flags_one_open").on(table.sellerId, table.kind).where(sql`${table.closedAt} is null`),
  index("seller_flags_open_idx").on(table.kind, table.closedAt),
]);

export const seller_media = pgTable(
  "seller_media",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sellerId: text("seller_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** image | video */
    mediaType: text("media_type").notNull(),
    objectKey: text("object_key").notNull().unique(),
    contentType: text("content_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("seller_media_seller_order_idx").on(table.sellerId, table.sortOrder, table.createdAt),
  ],
);

export const listing_media = pgTable(
  "listing_media",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => sellers_product.id, { onDelete: "cascade" }),
    sellerId: text("seller_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** image | video */
    mediaType: text("media_type").notNull(),
    objectKey: text("object_key").notNull().unique(),
    contentType: text("content_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("listing_media_product_order_idx").on(table.productId, table.sortOrder, table.createdAt),
    index("listing_media_seller_idx").on(table.sellerId, table.createdAt),
  ],
);

export const carts = pgTable(
  "carts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    buyerId: text("buyer_id")
      .notNull()
      .unique()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
);

export const cart_items = pgTable(
  "cart_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    cartId: uuid("cart_id")
      .notNull()
      .references(() => carts.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => sellers_product.id, { onDelete: "cascade" }),
    sellerId: text("seller_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    quantity: decimal("quantity", { precision: 10, scale: 2 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("cart_items_cart_product_unique").on(table.cartId, table.productId),
    index("cart_items_cart_seller_idx").on(table.cartId, table.sellerId),
  ],
);

export const product_reviews = pgTable(
  "product_reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    orderItemId: uuid("order_item_id")
      .notNull()
      .unique()
      .references(() => ordered_items.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => sellers_product.id, { onDelete: "cascade" }),
    buyerId: text("buyer_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    sellerId: text("seller_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    rating: smallint("rating").notNull(),
    review: text("review"),
    sellerResponse: text("seller_response"),
    ignoredAt: timestamp("ignored_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("product_reviews_product_created_idx").on(table.productId, table.createdAt),
    index("product_reviews_order_buyer_idx").on(table.orderId, table.buyerId),
  ],
);

export const product_review_media = pgTable(
  "product_review_media",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    reviewId: uuid("review_id")
      .notNull()
      .references(() => product_reviews.id, { onDelete: "cascade" }),
    objectKey: text("object_key").notNull().unique(),
    contentType: text("content_type").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("product_review_media_review_order_idx").on(table.reviewId, table.sortOrder, table.createdAt),
  ],
);

export * from "./schema-admin";
