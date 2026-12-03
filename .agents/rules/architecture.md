---
trigger: model_decision
description: Full codebase file map, module layout, and map maintenance policy. Read before locating, creating, renaming, or moving files.
---

# Architecture Map

Up: [AGENTS.md](../../AGENTS.md) · System design: [docs/architecture.md](../../docs/architecture.md)

Look up file locations here before searching. Never guess paths.

This repository is a monorepo containing three core applications, shared deployment orchestration, and an Obsidian project vault:
1. `backend/`: Bun + Elysia + Drizzle (PostgreSQL) + Better Auth API.
2. `mobile/`: Expo SDK 58 / React Native seller-facing app (Expo Router).
3. `web/`: Next.js 16 (Turbopack) App Router buyer marketplace (Tailwind CSS, Base UI, Leaflet).
4. `Agrivive/`: Persistent Obsidian development knowledge vault.
5. `n8n/workflows/`: Automated marketing and social notification workflows.

## Zero-Guessing Codebase Architecture Map

Both Antigravity and Claude Code MUST use these exact paths. Never guess or speculate on file locations. Look up the destination in this map before performing reads or edits.

### 1. Backend (`backend/`)
- **Server Entry**: `backend/src/index.ts`
- **Database & Schema**: `backend/src/db/schema.ts`, `backend/src/db/schema-enums.ts`, `backend/src/db/schema-admin.ts`, and `backend/src/db/index.ts` (Migrations in `backend/drizzle/`)
- **Auth Configuration**: `backend/src/modules/auth/index.ts` (Better Auth plugins: bearer, emailOTP, twoFactor, expo; password reset email delivery; accreditation registration hook)
- **Shared Plugins**: `backend/src/plugins/` (`rate-limit.plugin.ts`, `security-headers.plugin.ts`, `validation.plugin.ts`). The `sessionAuth` macro (`role`, `adminGuard`, `applicantGuard`) lives in `backend/src/modules/auth/services/auth.session.ts`, not in plugins
- **Shared Utilities**: `backend/src/utils/`
  - `admin-permissions/`, `admin-access/`, `feature-flags/`, `audit-log/`: Super Admin & Admin 5-permission RBAC, target isolation guards, runtime feature flags (`accreditation`), and append-only audit log writer
  - `ahp-topsis/`: Multi-criteria vegetable visibility ranking algorithm
  - `email/`: Mailtrap & Resend transactional email delivery
  - `order-access/`, `order-amount/`, `order-qr/`, `order-read/`, `order-stock/`, `order-types/`: Shared reservation logic
  - `pickup/`: Verification and order completion utilities
  - `seller-notifications/`: Server-side push notification payloads & triggers
  - `trust/`: Trust scores, flags, and account recovery
  - `visibility-ranking/`: Ranking policy selection (`ahp-topsis` vs `visibility-v4`)
  - Also here: `visibility-score`, `boost-cooldown`, `price-reduction`, `push-notifications`, `advisory-alerts`, `groq`, `recaptcha`, `s3*`, `davao-location`, `media-safety`, `product-*`, `review-*`, `seller-*`, `user-*`, `vegetable-*`
  - `product-about/`: Cleans the three optional "About this item" lines (`description`, `storageTip`, `bestFor`) a seller adds to a product
  - `listing-media/`: Signs and resolves up to 9 combined photos/videos per vegetable listing (`listing_media` table)
  - `video-transcode/`: Normalizes uploaded phone videos (`normalizeUploadedVideo`) into H.264/AAC MP4 when `ffmpeg` is available
  - `product-review-format/`: Shapes per-item product reviews (`product_reviews`) and signed review photo arrays (`product_review_media`)
  - `live-events/`: Live updates hub for `/ws/live` (`index.ts` channels and dispatch, `listener.ts` Postgres `LISTEN agrivive_live`, `socket-user.ts` optional sign-in; a queued phone alert also wakes `backend/src/jobs/nudge-push-delivery.ts` so its push is sent when due)
- **Feature Modules** (`backend/src/modules/<module>/`):
  Each module follows the strict 3-folder layout:
  - `index/<feature>.ts`: Elysia route instances & header validation
  - `model/<feature>.ts`: Request body validation schemas & DTO types
  - `services/<feature>.ts`: Business logic & DB transactions (**strictly 1 exported function per file**)
  *Active modules*:
  - `accreditation/`: Buyer & Seller accreditation status (`GET /accreditation/me`) and application submission (`POST /accreditation/applications`)
  - `admin/`: Operational review, profile settings (`/admin/me`, `/admin/me/avatar`), & moderation (`/admin/features`, `/admin/performance`, `/admin/accreditation/*`, `/admin/reports/*`, `/admin/users/*`) gated by the 5 granular Admin permissions (implicitly held by `super_admin`)
  - `auth/`: User authentication, session refresh, email verification, password management, public `/auth/features`
  - `buyer/`: Buyer reservation creation, cancellation, DB cart (`/buyer/cart*`), per-product & seller reviews (`/buyer/products/:id/reviews`, `/buyer/orders/:id/seller-review`), and order queries
  - `conversations/`: In-app buyer-seller chat & WebSocket realtime messaging
  - `documents/`: Private S3 registration document upload & owner-only download (`/documents/*`; explicitly blocked for `admin` and `super_admin`)
  - `integrations/`: Protected n8n webhook callbacks & multi-media social publishing (`integrations.social-media-list.ts` + Facebook album/video & Instagram Carousel/Reels)
  - `marketplace/`: Public produce feed (with `recommended`, `lowest_price`, `newest`, `nearest` sorting), bulk card hydration (`marketplace.product.cards.ts`), stall geolocation, stall media/reviews, and ranking policies
  - `notifications/`: Notification dispatch and category queries; `index/notifications.live.ts` is the `/ws/live` WebSocket (order, product, notice and message events)
  - `pickup/`: QR verification and order handover
  - `seller/`: Seller scanning (`seller.scan-order.ts`), handover, stall media (`seller.media.ts`, up to 9 images/videos), listing media (`seller.product.media.ts`, up to 9 images/videos), and Davao City stall management
  - `stakeholder/`: Leftover analytics code, not part of the current system (no stakeholder role in use)
  - `super-admin/`: Single-authority Super Admin governance (`/super-admin/admins/*`, `/super-admin/promotable-buyers`, `/super-admin/features/:key`, `/super-admin/audit-logs`)
  - `trust/`: Trust recovery (`trust.recovery.ts`), seller standing, and moderation actions

### 2. Seller Mobile App (`mobile/`)
- **Root Layout & Navigation**:
  - `mobile/app/_layout.tsx`: Root auth guard, session initialization & font loader
  - `mobile/app/(auth)/_layout.tsx`: Auth navigation stack
  - `mobile/app/(app)/_layout.tsx`: Main app modal & navigation stack
  - `mobile/app/(app)/(tabs)/_layout.tsx`: Bottom tab bar (`home`, `orders` (Reservations), `inventory` (Listings), `messages`, `marketing` (Boost)); Profile opens from Home, not a tab
- **Screens (`mobile/app/`)**:
  - `(auth)/`: `login.tsx`, `register.tsx`, `onboarding.tsx`, `email-otp-login.tsx`, `verify-email.tsx`, `two-factor.tsx`, `account-recovery.tsx`, `forgot-password.tsx`, `password-setup.tsx`, `accreditation.tsx` (Seller ID upload & review status when `accreditation` flag is enabled; Admin/Super Admin sign-ins are rejected as website-only)
  - `(app)/(tabs)/`: `home.tsx`, `orders.tsx`, `inventory.tsx`, `messages.tsx`, `marketing.tsx` (no profile tab)
  - `(app)/`: `orders/[id].tsx`, `orders/scan.tsx`, `inventory/create.tsx`, `inventory/[id]/{index,edit,stock}.tsx`, `marketing/{index,started,[productId]}.tsx`, `conversations/[id].tsx`, `profile/{index,edit,security,setup}.tsx`, `activity.tsx`, `advisories.tsx`, `analytics.tsx`, `notifications.tsx`, `reviews.tsx`, `stall.tsx`, `trust.tsx`
- **Feature Modules (`mobile/src/features/<feature>/`)**:
  - `orders/`: Components (`OrderCard.tsx`, `OrderHandoverSheet.tsx`, `OrderItemsList.tsx`, `OrderStatusBadge.tsx`), types, formatters
  - `inventory/`: Components (`ProductCard.tsx`, `StockAdjustModal.tsx`, `ProductFormAbout.tsx` for the optional description, storage and best-for lines, `ProductMediaField.tsx` and `ProductMediaTile.tsx` for up to 9 combined photos/videos), catalog hooks, types
  - `notifications/`: Components (`NotificationTimelineCard.tsx`, `NotificationSettingsSheet.tsx`, `NotificationCategoryTabs.tsx`), hooks, mappers; `live/` (`liveSocket.ts`, `useLiveSocket.ts`): the `/ws/live` socket, turned into the same in-app signals a push sends
  - `profile/`: Components (`ProfileHeroCard.tsx`, `ProfileGalleryCard.tsx`, `SignInCodeCard.tsx`, `TotpStepper.tsx`, `ProfileSetupChecklist.tsx`), hooks, tokens
  - `auth/`: Components (`PasswordForm.tsx`, `GoogleSignInButton.tsx`), API endpoints
  - `trust/`: API (`recovery.ts`) and moderation cards
  - `marketing/`: Components (`AutoPriceDropSheet.tsx`, boost preview sheets), hooks
  - `advisories/`: Components (`WeatherHeroCard.tsx`, `UpcomingHolidaysCard.tsx`, `ContextualReminderCard.tsx`), hooks
  - `dashboard/`: Components (`DashboardHeader.tsx`, operations hub cards)
  - `stall/`: `StallHoursEditor.tsx`, `StallHoursSetupSection.tsx`, `StallMediaSection.tsx`, `StallInstagramGallery.tsx`, `StallMediaLightbox.tsx`
  - `conversations/`: Components (`MessagesHeader.tsx`, `MessagesChipRow.tsx`, `ConversationList.tsx`, `ConversationListItem.tsx`, `ConversationHeaderBar.tsx`, `ConversationActionSheet.tsx`, `ConversationContextBanner.tsx`, `ConversationBubble.tsx`, `ConversationComposer.tsx`, `ConversationQuickReplies.tsx`, `ConversationReservationCard.tsx`), hooks, utils
  - Also: `accreditation/`, `analytics/`, `reviews/`, `messages/`, `alerts/`, `app-start/`, `legal/`
- **Shared Components & Utilities**:
  - `mobile/src/components/`: `ButtonComponent.tsx`, `InputComponent.tsx`, `OtpInputComponent.tsx`, `PaginationControl.tsx`, `ConfirmDialogComponent.tsx`, `SlideModal.tsx` (bottom sheet: dim fades, only the sheet slides), `NotificationBellButton.tsx`, `MapPickerComponent.tsx` (with `map-picker/MapLocationSearch.tsx` Davao City Nominatim search)
  - `mobile/src/theme/index.ts`: Design system tokens (colors including status tints and the dim `overlay`, typography scale, spacing, radii, touch targets)
  - `mobile/src/utils/dates.ts`, `mobile/src/utils/money.ts`: the only date (Asia/Manila), relative-time and peso formatters; do not format dates or pesos inline
  - `mobile/src/features/auth/hooks/`: `useLogin`, `useRegister` (screens only draw; styles live in `*.styles.ts` next to their feature)
  - `mobile/src/context/AuthContext.tsx`: Session state, setup refresh & user profile
  - `mobile/src/api/client.ts`: Authenticated Better Auth API client (reads fall back to saved answers via `readCache.ts`; `readStatus.ts` drives the weak-signal notice), with `uploadMediaFile.ts` & `prepareMediaUpload.ts` streaming direct S3/multipart photo/video uploads via `expo-file-system` `UploadTask`
  - `mobile/src/utils/shrinkImage.ts`: shrinks photos before every upload

### 3. Buyer Web App (`web/`)
- **App Router Pages (`web/app/`)**:
  - `layout.tsx`, `page.tsx`: Root marketplace storefront
  - `marketplace/`: Product feed, filter bars, search, and produce detail views
  - `orders/`: Buyer order list, order details, and digital pickup pass
  - `(auth)/`: Web login, register, verification, and `reset-password/`
  - `accreditation/`: Buyer ID document upload & accreditation review status page
  - `admin/`: Website-only Admin & Super Admin governance workspace (`page.tsx`, `profile/`, `performance/`, `accreditation/`, `reports/`, `users/`, `admins/`, `features/`, `audit-logs/`)
  - `cart/`, `checkout/`, `favorites/`, `messages/`, `notifications/`, `password-setup/`, `profile/`, `sellers/` (`page.tsx` directory + `[id]/page.tsx` storefront): Buyer pages (`stakeholder/` is leftover, not in the current system)
  - `terms/`, `privacy/`, `cookies/`, `download-app/`: Legal & utility pages
- **Components & Library (`web/src/`)**:
  - `web/src/components/`: Marketplace headers, produce cards, Base UI primitives
  - `web/src/features/marketplace/components/`: product cards (`ProductCard.tsx`, `ProductCardMedia.tsx`, `ProductCardSellerRow.tsx`, `ProductCardMeta.tsx`, `ProductCardAction.tsx`), product page pieces `ProductDetail.tsx` (layout), `ProductMediaGallery.tsx` (multi-photo/video gallery with `GalleryVideoPlayer.tsx`), `ProductInfoCard.tsx` (buying card), `QuantityPicker.tsx` (quick-amount pills and stepper), `ProductAbout.tsx` ("About this item"), `MarketplaceBrowser.tsx` (`Products` / `Explore Map` tabs with `MarketplaceProductsTab.tsx` and `MarketplaceMapTab.tsx`), `SellersDirectory.tsx` & `SellerDirectoryCard.tsx` (`/sellers`), `SellerStorefront.tsx` (with redesigned `SellerStorefrontHeader.tsx`, `SellerStallMediaGallery.tsx`, `SellerProductsToolbar.tsx`, `SellerReviewsSection.tsx`, `ReviewSummaryCard.tsx`, and `ReviewFeedList.tsx`)
  - `web/src/features/`: Domain logic & data hooks (`checkout/`: `CheckoutView.tsx`, `CheckoutReview.tsx`, `CheckoutStallCard.tsx`, `CheckoutConfirmation.tsx`, `useCheckoutReview.ts`; `admin/`: `AdminAuthProvider.tsx`, `AdminShell.tsx`, Super Admin & Admin APIs and moderation modals; `accreditation/`: applicant upload form & API; `conversations/`: `BuyerConversations.tsx`, `ConversationList.tsx`, `ConversationThread.tsx`, `ConversationDetailsPanel.tsx`, `useBuyerConversations.ts`; `trust/`: Trust & Standing section of `/profile`, pause notice, dispute form)
  - `web/src/lib/`: API fetch utilities, auth helpers, `format.ts` (the only date, time and number formatters; Asia/Manila) and `money.ts` (peso); `liveEvents.ts` (shared `/ws/live` socket), `useLiveEvent.ts` (reload a list on a live event) and `usePolling.ts` (`live` option: reload on events, 60 s fallback)

### 4. Project Vault & History (`Agrivive/`)
- `Agrivive/04 Delivery/00-LATEST.md`: Current sprint snapshot (read this first)
- `Agrivive/04 Delivery/YYYY-MM-DD <Task>.md`: Historical task deliveries
- `Agrivive/docs/`: Test sheets, verification logs, and documentation indexes

### 5. AI Context, Specs & Decisions
- `AGENTS.md`: Always-on project rules and architecture overview (`CLAUDE.md` -> `.claude/CLAUDE.md` imports it)
- `.agents/agents/`: project subagent definitions (`architect/`, `backend-engineer/`, `devop-engineer/`, `mobile-engineer/`, `web-engineer/`, `template/`)
- `.agents/rules/`: `file-scope.md` (what to read per stage), `architecture.md` (this map), `backend.md`, `frontend.md`, `security.md`
- `.agents/skills/`: project workflows `feature-planning/`, `feature-implementation/`, `code-review/` (mirrored into `.claude/skills/` by symlink) plus installed third-party skills
- `docs/`: `overview.md` (product), `architecture.md` (system design), `decisions/` (ADRs, `README.md` is the index)
- `specs/phase-NN-<name>/spec.md`: Feature specs, one folder per phase (`specs/README.md` lists phases and the template)

---

## Strict Anti-Guessing & Map Maintenance Policy

1. **Check the Map First**: Both Antigravity and Claude Code must look up files in the **Codebase Architecture Map** before running searches. Never guess, assume framework boilerplate paths, or scan unrelated folders.
2. **Deterministic File Naming**:
   - In `backend`: A feature `X.Y` always lives across `index/X.Y.ts`, `model/X.Y.ts`, and `services/X.Y.ts`.
   - In `mobile`: A route `/path` strictly maps to `mobile/app/(app)/path.tsx` and its feature components to `mobile/src/features/<feature>/components/`.
3. **Mandatory Map Update on File Creation**:
   Whenever creating, renaming, moving, or deleting a route, screen, backend module, or major feature folder:
   - You **MUST** update this Codebase Architecture Map in `.agents/rules/architecture.md` before finishing your turn.
   - Keep module names, route paths, and feature directories completely in sync with reality.

Organize each module and shared utility as follows:

```text
backend/src/
  index.ts
  db/
  plugins/
  modules/
    <module>/
      index.ts
      index/<feature>.ts
      model/<feature>.ts
      services/<feature>.ts
  utils/
    <utility>/index.ts
```

- `index/` contains Elysia route instances and HTTP handlers. Each module's `index.ts` imports and combines its routes with chained `.use(...)` calls.
- `model/` contains request body validation schemas and DTO types passed from routes to services. Define header validation in the route's `index/<feature>.ts` file, not in a body model. Keep other existing feature schemas beside the routes that use them.
- `services/` contains database operations and business logic. For new or refactored services, put **one exported function in each service file**. Private helpers may stay with that function; reusable operations should have their own file.
- Use the same feature name across `index/`, `model/`, and `services/` for a route. For example, `buyer.order.create.ts` appears in all three directories. Internal services such as `buyer.order.reserve.ts`, `buyer.order.persist.ts`, and `buyer.order.expire.ts` need no route file.
- Keep role-specific features in their owning module: buyer order creation and cancellation in `buyer/`, seller scanning in `seller/`, and authentication in `auth/`.
- Put reusable cross-module code under `backend/src/utils/<utility>/index.ts`. The current order utilities cover access checks, amounts, QR payloads, reads, stock restoration, and shared types. Seller code should use shared utilities directly rather than importing buyer services.
- After moving or splitting a feature, update all imports and remove obsolete files and duplicate schemas. Check for references to old paths before finishing.

