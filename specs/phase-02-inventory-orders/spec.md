# Phase 02: Inventory Management & Orders

Up: [Specs](../README.md) · Product: [docs/overview.md](../../docs/overview.md)

- **Status:** `draft`
- **Decisions:** Pending ADR approval
- **Agents needed:** `architect` | `backend-engineer` | `web-engineer` | `mobile-engineer` | `devop-engineer` (lazy-load only what is needed)

## Problem & Goal

- **Problem:** Sellers need a reliable inventory management system for their vegetable listings, pricing, and stock. Buyers need a marketplace where they can discover nearby sellers, explore their stalls, purchase individual products or multiple products through a cart, follow sellers, communicate, and review their purchases.
- **Goal:** Implement a complete marketplace inventory and ordering system connecting seller inventory, buyer discovery, stall profiles, cart, seller-specific orders and QR verification, messaging, following, and reviews.

## Actors & Permissions

- **Primary actors:** `seller` | `buyer` | `system` (worker / n8n)
- **Excluded actors:** `admin` | `super_admin` | `stakeholder` (not involved in this phase).
- **Auth / Guard:** `sessionAuth` (`role`, `sellerGuard`, `buyerGuard`) / public marketplace listing reads where applicable.

### SELLER (Mobile)

**Inventory management**
- Create vegetable listings using approved active catalog items.
- Upload a maximum of 9 combined photos and videos per vegetable listing.
- Configure unit, quantity, pricing, optional price drops, minimum price, and low-stock threshold.
- Configure listing description/about information and marketability.
- View, edit, share, archive, and restore listings.
- Adjust stock with a required reason.
- View the last 20 stock adjustments.
- View active, archived, low-stock, and out-of-stock summary counts.
- Cannot modify another seller's inventory.

**Order management**
- Receive buyer orders.
- View orders associated with their own stall.
- Scan seller-specific generated order QR codes.
- Verify the corresponding buyer order.
- Update order status according to the approved fulfillment workflow.
- Cannot scan or process another seller's order QR.

**Buyer communication**
- Message buyers.
- Receive and respond to buyer messages.
- Access conversations associated with their seller account.
- Cannot access another seller's private conversations.

### BUYER (Web)

**Marketplace navigation**

Buyer marketplace has two primary tabs:

1. **Products**
2. **Explore Map**

**1. Products**

- Display products listed by all eligible sellers.
- Show product images and videos.
- Display product name, description, price, unit, available quantity, and seller information.
- Support product search.
- Support category filtering.
- Support price sorting.
- Support newest-first sorting.
- Prioritize nearby products based on buyer location when location-based discovery is enabled.
- Display seller/stall information associated with each product.
- Clicking a product opens its complete product detail page.

**Product prioritization and sorting:**
- Category-based browsing.
- Lowest price first.
- Nearest sellers first.
- Newest listings first.

These must be supported as selectable filters/sorting options rather than silently combining all priorities into one ranking algorithm.

**2. Explore Map**

- Display seller stalls on an interactive OpenStreetMap.
- Show seller stall locations using map pins.
- Support clustered pins when multiple stalls are nearby.
- Display nearby stalls.
- Allow distance-based filtering.
- Clicking a stall pin opens the corresponding stall preview.
- Stall preview displays seller name, stall name, profile picture, and relevant stall information.
- Buyer can open the complete seller stall profile from the preview.

**Seller Stall Profile / Market**

When a buyer opens a seller profile, redirect to that seller's stall page.

The stall page must display:

- Stall name.
- Seller profile picture.
- Seller information.
- Stall description and details.
- Stall location and map information.
- Operating hours.
- All seller stall registration images and videos.
- Seller's vegetable listings.
- Product images and videos.
- Product names and descriptions.
- Product prices and available stock.
- Product categories.
- Seller rating and reviews.
- Follow seller action.
- Message seller action.

**Stall product browsing:**
- Newest listings first.
- Lowest price first.
- Category-based filtering.

The buyer must be able to navigate from a product to its seller's stall profile and from a stall profile to any of its produce listings.

**Following sellers**

- Buyer can follow a seller.
- Buyer can unfollow a seller.
- Buyer can view followed sellers.
- Buyers receive notifications about relevant followed-seller updates.
- Notifications may include new listings, restocks, and price drops.
- Notification delivery must respect user preferences.

**Cart**

- Buyer can add products to cart.
- Buyer can remove products from cart.
- Buyer can update quantities.
- Cart must show product details, seller/stall association, unit price, and subtotal.
- Cart must validate current stock before order submission.
- Products from different sellers must be separated into their respective seller orders during checkout.

**Individual product ordering**

- Buyer can order an individual product directly without using the cart.
- Order creation validates listing availability and stock.
- Each seller/stall receives its own corresponding order.
- Each seller-specific order generates its own unique QR code.
- The corresponding seller scans their QR code to verify the order.
- A seller cannot use their QR code to process another seller's order.
- QR verification must validate order ownership and order status.

**Product details**

- Display all product information configured by the seller.
- Display product images and videos.
- Display product description/about information.
- Display price and unit.
- Display available stock.
- Display seller/stall information.
- Provide add-to-cart action.
- Provide individual order action.
- Provide message seller action.
- Provide product rating after an eligible purchase.

**Ratings and reviews**

- Buyer can rate purchased products.
- Buyer can rate the seller.
- Product rating and seller rating must be stored separately.
- Product reviews may include text and photos.
- Seller ratings must be associated with the seller, not individual listings.
- Only eligible buyers can submit reviews.
- Prevent duplicate reviews for the same eligible purchase unless editing is explicitly supported.

**Messaging**

- Buyer can message sellers.
- Buyer can access their conversations.
- Buyer can send and receive messages.
- Seller can respond through the mobile application.
- Conversations must be associated with the appropriate buyer and seller.
- Buyers cannot access another buyer's conversations.

### SYSTEM (Worker / n8n)

- Apply due price drops.
- Queue public listing notices.
- Queue price-drop and restock notices.
- Generate stock-level alerts.
- Process reservation expiration.
- Release expired reservation holds.
- Generate and manage seller-specific order QR codes.
- Process relevant buyer notifications.
- Notify followers about eligible seller updates.
- Maintain inventory and listing-cycle consistency.
- Maintain order and reservation consistency.
- Ensure background jobs are idempotent.

## Scope

- **In scope:**
  - Seller inventory management.
  - Maximum 9 combined photos/videos per vegetable listing.
  - Cursor-based listing pagination.
  - Server-side listing summary counts.
  - Listing filtering and search.
  - Approved vegetable catalog selection.
  - Listing photo/video upload and optimization.
  - Listing quantity and unit configuration.
  - Listing pricing and automatic price drops.
  - Minimum price enforcement.
  - Low-stock thresholds.
  - Listing marketability.
  - Listing cycles.
  - Stock adjustment history.
  - Transaction-safe stock adjustments.
  - Stock-level alerts.
  - Listing archive and restore.
  - Pending reservation protection.
  - Buyer Products tab.
  - Buyer Explore Map tab.
  - Interactive OpenStreetMap marketplace.
  - Nearby seller discovery.
  - Seller stall previews.
  - Complete seller stall profiles.
  - Seller stall images and videos.
  - Seller produce browsing.
  - Category filtering and price/newest sorting.
  - Location-based product prioritization.
  - Seller following and notifications.
  - Buyer shopping cart.
  - Individual product ordering.
  - Seller-specific order grouping.
  - Seller-specific QR generation and scanning.
  - Order and reservation management.
  - Buyer-seller messaging.
  - Product ratings and reviews.
  - Seller ratings and reviews.
  - Automatic price-drop processing.
  - Public listing notices.
  - Restock notifications.
  - Live inventory notifications.

- **Out of scope:**
  - Admin functionality.
  - Super admin functionality.
  - Authentication and onboarding.
  - Seller document verification.
  - Vegetable catalog administration.
  - Payment gateway integration.
  - QR payment processing.
  - AHP-TOPSIS inventory analytics.
  - Facebook promotional automation implementation beyond integration with the existing boost workflow.

## Acceptance Criteria

### 1. Seller — Load Listings

- [ ] Seller opens the Listings tab.
- [ ] Backend loads 20 listings per request by default.
- [ ] Listing retrieval supports cursor pagination.
- [ ] Backend returns server-computed summary counts.
- [ ] Summary includes active, archived, low-stock, and out-of-stock totals.
- [ ] Backend verifies seller ownership.
- [ ] Backend applies due price drops.
- [ ] App filters loaded listings by tab, category, and search.
- [ ] App supports local page sizes of 5, 10, and 20 items.
- [ ] Live stock signals reload page 1 when screen is focused and 20 or fewer listings are loaded.

### 2. Seller — Create Listing

- [ ] Seller can select an approved active vegetable from the catalog.
- [ ] Seller can upload listing photos and videos.
- [ ] Maximum of 9 combined photos/videos per vegetable listing.
- [ ] Uploaded media is validated and optimized.
- [ ] Seller can configure unit and quantity.
- [ ] Seller can configure listing price.
- [ ] Seller can configure optional price drops.
- [ ] Seller can configure minimum price.
- [ ] Seller can configure low-stock threshold.
- [ ] Seller can provide listing about/description information.
- [ ] Seller can configure marketability.
- [ ] Backend verifies seller authorization and listing permission.
- [ ] Backend serializes listing creation per seller where required.
- [ ] Successful creation starts a listing cycle.
- [ ] Public listing notices are queued.
- [ ] A live notification is created.
- [ ] Marketable listings trigger auto-post permission and boost introduction.
- [ ] Non-marketable listings skip boost prompts and open listing detail.

### 3. Seller — View, Edit, and Share

- [ ] Seller can view listing details.
- [ ] Listing details display the last 20 stock adjustments.
- [ ] Seller can edit catalog item, photos/videos, threshold, about fields, marketability, and pricing.
- [ ] Media count cannot exceed 9 combined files.
- [ ] Sharing works only when listing is active, marketable, and stock is above zero.
- [ ] Pricing edits reset the price-drop schedule.
- [ ] Lowering the listing price queues a price-drop notice.
- [ ] Seller cannot edit another seller's listing.

### 4. Seller — Adjust Stock

- [ ] Seller submits signed quantity changes with a reason.
- [ ] Zero quantity changes are rejected.
- [ ] Negative resulting stock is rejected.
- [ ] Stock cannot exceed `99999999.99`.
- [ ] Restocking an active listing from zero starts a new listing cycle.
- [ ] New listing cycles reset publish time and price schedule.
- [ ] Restocking queues a restock notice.
- [ ] Adding stock above zero increases original quantity on the listing and current cycle.
- [ ] Every successful adjustment creates an immutable adjustment record.
- [ ] Stock drops on active listings trigger stock-level alerts.
- [ ] Concurrent stock adjustments cannot produce incorrect quantities.

### 5. Seller — Archive and Restore

- [ ] Seller can archive eligible listings.
- [ ] Archiving fails when pending buyer reservations hold the listing.
- [ ] Successful archiving sets the listing inactive.
- [ ] Seller can restore eligible archived listings.
- [ ] Restoration requires stock above zero.
- [ ] Restoration requires valid pricing.
- [ ] Restoration requires marketability enabled.
- [ ] Successful restoration sets the listing active.
- [ ] Restoration resets the price schedule.
- [ ] Restoration starts a new listing cycle.
- [ ] Restoration queues public listing notices.

### 6. Buyer — Products

- [ ] Buyer can open the Products tab.
- [ ] Products tab displays eligible products from all sellers.
- [ ] Each product displays its image/media, name, price, unit, and seller information.
- [ ] Buyer can search products.
- [ ] Buyer can filter by vegetable category.
- [ ] Buyer can sort by lowest price.
- [ ] Buyer can sort by newest added.
- [ ] Buyer can prioritize nearby sellers.
- [ ] Buyer can open individual product details.
- [ ] Product details display all seller-configured information.
- [ ] Product details display available stock.
- [ ] Product details display all listing images and videos.
- [ ] Buyer can navigate to the corresponding seller stall profile.

### 7. Buyer — Explore Map

- [ ] Buyer can open the Explore Map tab.
- [ ] Map displays seller stall locations.
- [ ] Map uses OpenStreetMap.
- [ ] Nearby stalls are displayed with appropriate pins.
- [ ] Nearby pins can be clustered.
- [ ] Buyer can filter stalls by distance.
- [ ] Clicking a pin opens the corresponding seller stall preview.
- [ ] Stall preview displays relevant seller information.
- [ ] Buyer can open the complete stall profile.
- [ ] Location-based results respect Davao City marketplace boundaries.

### 8. Buyer — Seller Stall Profile

- [ ] Clicking a seller profile redirects to the seller's stall page.
- [ ] Stall page displays seller name and profile picture.
- [ ] Stall page displays stall name and information.
- [ ] Stall page displays stall location.
- [ ] Stall page displays operating hours.
- [ ] Stall page displays all seller stall registration images and videos.
- [ ] Stall page displays the seller's vegetable listings.
- [ ] Buyer can browse the seller's products.
- [ ] Buyer can sort by newest and lowest price.
- [ ] Buyer can filter by category.
- [ ] Buyer can follow the seller.
- [ ] Buyer can message the seller.
- [ ] Buyer can view seller ratings and reviews.

### 9. Buyer — Following Sellers

- [ ] Buyer can follow a seller.
- [ ] Buyer can unfollow a seller.
- [ ] Buyer can view followed sellers.
- [ ] Buyer receives notifications for relevant followed-seller updates.
- [ ] New listings can trigger follower notifications.
- [ ] Restocks can trigger follower notifications.
- [ ] Price drops can trigger follower notifications.
- [ ] Duplicate notifications are prevented.
- [ ] Notification preferences are respected.

### 10. Buyer — Cart and Orders

- [ ] Buyer can add products to cart.
- [ ] Buyer can remove products from cart.
- [ ] Buyer can update cart quantities.
- [ ] Cart displays product, seller, price, quantity, and subtotal.
- [ ] Cart validates stock before checkout.
- [ ] Buyer can order an individual product directly.
- [ ] Buyer can order multiple products through the cart.
- [ ] Products from different sellers are separated into seller-specific orders.
- [ ] Each seller-specific order has its own order identifier.
- [ ] Each seller-specific order generates its own unique QR code.
- [ ] The correct seller can scan and verify their corresponding QR code.
- [ ] A seller cannot process another seller's QR code.
- [ ] QR codes cannot be reused for an already completed or invalid order.
- [ ] Duplicate order submissions cannot create duplicate orders.
- [ ] Order status is updated consistently.

### 11. Buyer — Product and Seller Ratings

- [ ] Buyer can rate an eligible purchased product.
- [ ] Buyer can submit a product review.
- [ ] Buyer can optionally attach photos to product reviews.
- [ ] Buyer can rate the seller separately.
- [ ] Product ratings are associated with the product/listing.
- [ ] Seller ratings are associated with the seller.
- [ ] Only eligible buyers can submit purchase-based ratings.
- [ ] Duplicate reviews are prevented according to the approved review policy.
- [ ] Ratings are displayed on the appropriate product and seller profiles.

### 12. Buyer / Seller — Messaging

- [ ] Buyer can message a seller.
- [ ] Seller can message a buyer.
- [ ] Buyer can access their conversations.
- [ ] Seller can access their conversations.
- [ ] Messages are associated with the correct buyer and seller.
- [ ] Real-time message delivery works.
- [ ] Message history persists.
- [ ] Users cannot access conversations they do not belong to.

### 13. System — Automation

- [ ] Due price drops are applied automatically.
- [ ] Price drops cannot go below minimum price.
- [ ] Public listing notices are queued.
- [ ] Price-drop and restock notices are queued.
- [ ] Low-stock and out-of-stock alerts are generated.
- [ ] Reservation expiration is processed.
- [ ] Expired reservation holds are released.
- [ ] Seller-specific QR generation is reliable.
- [ ] Notifications are idempotent.
- [ ] Background jobs cannot duplicate price changes, orders, or notifications.

## Files (Scope Boundary)

- **Change:**
  - `backend/src/` — inventory, listings, stock adjustments, listing cycles, orders, reservations, marketplace, messaging, following, and reviews.
  - `backend/drizzle/` — schema migrations only; never rewrite existing `backend/drizzle/` files.
  - `mobile/src/` — seller inventory, listing management, seller orders, QR scanning, and messaging.
  - `web/src/` — buyer marketplace, Explore Map, stall profiles, cart, orders, reviews, and messaging.

- **Create:**
  - `backend/src/modules/inventory/`
  - `backend/src/modules/listings/`
  - `backend/src/modules/stock-adjustments/`
  - `backend/src/modules/listing-cycles/`
  - `backend/src/modules/orders/`
  - `backend/src/modules/reservations/`
  - `backend/src/modules/marketplace/`
  - `backend/src/modules/cart/`
  - `backend/src/modules/stall-profiles/`
  - `backend/src/modules/seller-following/`
  - `backend/src/modules/reviews/`
  - `backend/src/modules/messaging/`
  - `backend/src/modules/notifications/` (reuse existing infrastructure if available).
  - `mobile/src/features/inventory/`
  - `mobile/src/features/listings/`
  - `mobile/src/features/orders/`
  - `mobile/src/features/qr-scanner/`
  - `mobile/src/features/messaging/`
  - `web/src/features/marketplace/`
  - `web/src/features/explore-map/`
  - `web/src/features/stall-profiles/`
  - `web/src/features/cart/`
  - `web/src/features/orders/`
  - `web/src/features/reviews/`
  - `web/src/features/messaging/`
  - `backend/drizzle/` — new migration files only.

*Final paths must be validated against `.agents/rules/architecture.md`. Reuse existing modules where they already exist. Do not create duplicate infrastructure or arbitrary folders.*

## Contracts

### API & Typing (`backend-engineer` -> `web-engineer` / `mobile-engineer`)

Proposed endpoint contracts. Architect must approve naming and DTO structure before implementation.

**Seller Inventory**

- `GET /seller/listings` — cursor-paginated listings and summary counts.
- `POST /seller/listings` — create listing.
- `GET /seller/listings/:id` — retrieve listing details and latest 20 stock adjustments.
- `PATCH /seller/listings/:id` — update listing information.
- `POST /seller/listings/:id/share` — retrieve shareable listing information.
- `POST /seller/listings/:id/stock-adjustments` — submit signed stock change and reason.
- `GET /seller/listings/:id/stock-adjustments` — retrieve stock adjustment history.
- `POST /seller/listings/:id/archive` — archive listing.
- `POST /seller/listings/:id/restore` — restore listing.

**Catalog**

- `GET /catalog/vegetables` — retrieve approved active vegetable catalog items.

**Buyer Marketplace**

- `GET /marketplace/products` — retrieve products across eligible sellers.
- `GET /marketplace/products/:id` — retrieve complete product details.
- `GET /marketplace/stalls` — retrieve seller stalls for map discovery.
- `GET /marketplace/stalls/:id` — retrieve complete stall profile.
- `GET /marketplace/stalls/:id/products` — retrieve a seller's produce listings.

**Following**

- `POST /buyers/following/:sellerId` — follow seller.
- `DELETE /buyers/following/:sellerId` — unfollow seller.
- `GET /buyers/following` — retrieve followed sellers.

**Cart**

- `GET /buyer/cart` — retrieve cart.
- `POST /buyer/cart/items` — add product.
- `PATCH /buyer/cart/items/:id` — update quantity.
- `DELETE /buyer/cart/items/:id` — remove product.

**Orders**

- `POST /buyer/orders` — create individual product order or cart checkout.
- `GET /buyer/orders` — retrieve buyer orders.
- `GET /buyer/orders/:id` — retrieve order details.
- `POST /buyer/orders/:id/cancel` — cancel eligible order.
- `GET /seller/orders` — retrieve seller-specific orders.
- `GET /seller/orders/:id` — retrieve seller order details.
- `PATCH /seller/orders/:id/status` — update eligible order status.
- `GET /seller/orders/:id/qr` — retrieve seller-specific order QR.
- `POST /seller/orders/verify-qr` — scan and verify seller-specific order QR.

**Reviews**

- `POST /buyer/products/:id/reviews` — submit product review.
- `POST /buyer/sellers/:id/reviews` — submit seller review.
- `GET /marketplace/products/:id/reviews` — retrieve product reviews.
- `GET /marketplace/stalls/:id/reviews` — retrieve seller reviews.

**Messaging**

- `GET /conversations` — retrieve authenticated user's conversations.
- `POST /conversations` — create or retrieve buyer-seller conversation.
- `GET /conversations/:id/messages` — retrieve message history.
- `POST /conversations/:id/messages` — send message.

**Request / Response requirements**

- All seller listing mutations enforce ownership.
- Listing media supports a maximum of 9 combined photos/videos.
- Listing pagination supports cursor, limit, and filters.
- Marketplace search supports category, price, newest, and distance-based filtering.
- Location-based results use verified coordinates and distance calculations.
- Stall profiles expose only public seller information.
- Cart operations validate current listing availability.
- Checkout creates seller-specific orders when multiple sellers are involved.
- Every seller-specific order receives a unique QR verification token.
- QR verification must validate seller ownership, order status, and token validity.
- Reviews must be associated with eligible purchases.
- Messaging must enforce conversation membership.
- Mutating operations must support appropriate idempotency protection.

**Expected error statuses**

- `400` — invalid request.
- `401` — unauthenticated.
- `403` — unauthorized ownership or role.
- `404` — listing, seller, order, or conversation not found.
- `409` — conflicting reservation, insufficient stock, duplicate review, or invalid order state.
- `422` — invalid price, quantity, media, or business rule violation.
- `429` — rate limit exceeded.

**WebSocket / Live Signals**

- `/ws/live` events:
  - `inventory.stock_updated`
  - `inventory.low_stock`
  - `inventory.out_of_stock`
  - `listing.price_dropped`
  - `listing.restocked`
  - `listing.archived`
  - `listing.restored`
  - `order.created`
  - `order.status_updated`
  - `order.reservation_created`
  - `order.reservation_cancelled`
  - `seller.followed`
  - `seller.new_listing`
  - `message.received`
  - `notification.created`

Payloads must contain relevant resource identifiers, timestamps, and minimal information required by authorized clients. Never broadcast private buyer or seller information publicly.

### Schema & Migration (`backend-engineer`)

- **Migration needed:** `yes`

- **Tables / columns:**

**`listings`**
- Seller ID.
- Vegetable catalog ID.
- Unit.
- Original quantity.
- Current quantity.
- Listing price.
- Minimum price.
- Low-stock threshold.
- Description/about fields.
- Marketability.
- Active/archived status.
- Publish timestamp.
- Price-drop schedule.
- Creation and update timestamps.

**`listing_media`**
- Listing ID.
- Media reference.
- Media type (`image` / `video`).
- Ordering.
- Media metadata.

Constraint: Maximum 9 combined media records per listing.

**`listing_cycles`**
- Listing ID.
- Cycle number.
- Original quantity.
- Current cycle quantity.
- Publish timestamp.
- Price schedule.
- Cycle status.

**`stock_adjustments`**
- Listing ID.
- Seller ID.
- Signed quantity change.
- Previous quantity.
- Resulting quantity.
- Adjustment reason.
- Timestamp.

**`seller_stall_media`**
- Seller ID.
- Media reference.
- Media type.
- Ordering.

**`seller_followers`**
- Buyer ID.
- Seller ID.
- Follow timestamp.

**`carts`**
- Buyer ID.
- Creation and update timestamps.

**`cart_items`**
- Cart ID.
- Listing ID.
- Seller ID.
- Quantity.
- Creation and update timestamps.

**`orders`**
- Buyer ID.
- Seller ID.
- Order status.
- Total amount.
- Unique order identifier.
- Creation and update timestamps.

Each seller must receive a separate order record when a checkout contains products from multiple sellers.

**`order_items`**
- Order ID.
- Listing ID.
- Seller ID.
- Ordered quantity.
- Unit price snapshot.
- Subtotal.
- Item status.

**`reservations`**
- Order item ID.
- Listing ID.
- Buyer ID.
- Reserved quantity.
- Reservation status.
- Expiration timestamp.
- Creation timestamp.

**`order_qr_tokens`**
- Order ID.
- Seller ID.
- Unique secure token or token hash.
- Token status.
- Expiration timestamp where applicable.
- Scanned timestamp.
- Verification metadata.

**`product_reviews`**
- Buyer ID.
- Product/listing ID.
- Order item ID.
- Star rating.
- Review text.
- Creation and update timestamps.

**`product_review_media`**
- Review ID.
- Media reference.
- Media type.

**`seller_reviews`**
- Buyer ID.
- Seller ID.
- Order ID.
- Star rating.
- Review text.
- Creation and update timestamps.

**`conversations`**
- Buyer ID.
- Seller ID.
- Related listing ID (optional).
- Creation and update timestamps.

**`messages`**
- Conversation ID.
- Sender ID.
- Message content.
- Message type.
- Read status.
- Creation timestamp.

**Notification infrastructure**
- Recipient ID.
- Notification type.
- Related listing/order/seller ID.
- Delivery status.
- Processing status.
- Idempotency key.

**Important constraints:**

- Stock cannot become negative.
- Stock cannot exceed `99999999.99`.
- Every successful stock change must have an adjustment record.
- Listing ownership must be validated.
- Listing media cannot exceed 9 combined files.
- Listing cycles must preserve historical records.
- Price drops cannot go below minimum price.
- Pending reservations must be protected against concurrent archival.
- Reservation and stock updates must use database transactions.
- Seller-specific orders must never be merged into a single seller-owned QR.
- QR verification must be single-use or otherwise protected against replay.
- Sellers can only verify their own orders.
- Historical order item prices must remain unchanged when listing prices change.
- Reviews must reference eligible purchases.
- Conversations must enforce buyer/seller membership.
- Background jobs must be idempotent.

### Web / Mobile UI & State (if applicable)

**Mobile — Seller**

Inventory:
- Listings tab.
- Listing summary counts.
- Active, archived, low-stock, and out-of-stock filters.
- Category and search filters.
- Local pagination: 5, 10, and 20 items.
- Cursor-based backend loading.
- Create listing form.
- Vegetable catalog selector.
- Maximum 9 combined photos/videos upload.
- Media preview, ordering, and removal.
- Pricing and price-drop configuration.
- Minimum price and low-stock threshold.
- Marketability selector.
- Listing details.
- Stock adjustment modal with reason.
- Stock adjustment history.
- Archive confirmation.
- Restore confirmation.
- Share listing action.
- Auto-post permission prompt.
- Boost introduction and preview.

Orders:
- Seller orders list.
- Order detail page.
- Buyer order information.
- Ordered products and quantities.
- Seller-specific QR scanner.
- Order verification result.
- Order status management.

Messaging:
- Conversations list.
- Buyer chat screen.
- Message history.
- Real-time incoming messages.
- Message input and sending state.

**Web — Buyer**

Marketplace navigation:
- Products tab.
- Explore Map tab.

Products:
- Product listing grid/list.
- Search.
- Category filters.
- Lowest price sorting.
- Newest sorting.
- Nearby sorting.
- Product detail page.
- Product image/video gallery.

Explore Map:
- OpenStreetMap.
- Clustered stall pins.
- Distance filtering.
- Stall preview.
- Navigation to stall profile.

Stall profile:
- Seller information.
- Stall name and details.
- Stall images/videos.
- Stall location and operating hours.
- Seller ratings.
- Seller produce listings.
- Category, newest, and lowest price filters.
- Follow/unfollow seller.
- Message seller.

Shopping:
- Shopping cart.
- Cart quantity management.
- Individual product order.
- Multi-product checkout.
- Seller-specific order grouping.
- Order details.
- Seller-specific QR display.
- Order status tracking.

Reviews:
- Product star rating.
- Product review text and optional photos.
- Seller star rating.
- Seller review text.

Messaging:
- Conversations list.
- Seller chat screen.
- Message history.
- Real-time incoming messages.
- Message input and sending state.

- **Store (Zustand):**
  - `mobile/src/features/inventory/stores/` — inventory filters, pagination, and selected listing.
  - `mobile/src/features/orders/stores/` — seller order UI state and QR verification state.
  - `web/src/features/marketplace/stores/` — marketplace filters, sorting, and selected discovery mode.
  - `web/src/features/cart/stores/` — cart interaction state.
  - `web/src/features/messaging/stores/` — conversation UI state.

  Avoid duplicating server-owned stock, order, and conversation data unnecessarily.

- **Animations (GSAP, isolated):** `web/src/components/animations/...`
- **User action modals:**
  - Stock adjustment.
  - Archive listing.
  - Restore listing.
  - Auto-post permission.
  - Order cancellation.
  - Reservation confirmation.
  - Seller order verification confirmation where appropriate.
  - Follow/unfollow feedback.
  - Review submission.

- **Mobbin / Design ref:**
  - `.agents/design/DESIGN.md`
  - Use **Mobbin MCP** and **Inspo MCP** for UI/UX research and reference gathering.
  - Study real marketplace, e-commerce, product discovery, map exploration, stall/store profile, cart, order tracking, messaging, and review interfaces.
  - Use references to understand layout patterns, navigation, information hierarchy, and interaction behavior.
  - Do not directly copy another application's UI.
  - Agrivive must maintain its own visual identity, typography, font choices, color palette, spacing tokens, and component system.
  - Use the project's established design tokens as the source of truth.
  - If the MCP reference tools are unavailable to the implementation agent, report the limitation instead of pretending references were inspected.

### Background Jobs / Automation (`system`)

- Apply due price drops.
- Validate minimum price before applying scheduled reductions.
- Queue public listing notices.
- Queue price-drop notices.
- Queue restock notices.
- Generate low-stock and out-of-stock alerts.
- Process reservation expiration.
- Release expired reservation holds.
- Generate seller-specific order QR tokens.
- Process follower notifications.
- Process order notifications.
- Ensure message and notification delivery reliability.
- Ensure all background jobs are idempotent.

## Verification

- Backend: `bunx tsc --noEmit` and `bun build src/index.ts --outdir dist --target bun`
- Web: `bun run typecheck` and `bun run build`
- Mobile: `bun run typecheck` and `node ./node_modules/expo/bin/cli export --platform android`

**Additional verification:**

- [ ] Test cursor pagination.
- [ ] Test server summary counts.
- [ ] Test listing creation and catalog eligibility.
- [ ] Test maximum 9 combined photos/videos.
- [ ] Test media upload validation and optimization.
- [ ] Test minimum price enforcement.
- [ ] Test automatic price drops.
- [ ] Test concurrent stock adjustments.
- [ ] Test stock quantity boundaries.
- [ ] Test listing cycle creation and historical preservation.
- [ ] Test stock adjustment history immutability.
- [ ] Test stock alerts.
- [ ] Test archive while reservations are pending.
- [ ] Test concurrent archive and reservation creation.
- [ ] Test restoration eligibility.
- [ ] Test notification idempotency.
- [ ] Test seller ownership enforcement.
- [ ] Test Products tab filtering and sorting.
- [ ] Test Explore Map pin clustering and distance filtering.
- [ ] Test Davao City marketplace location restrictions.
- [ ] Test seller stall profile and media display.
- [ ] Test buyer following and unfollowing.
- [ ] Test follower notification delivery.
- [ ] Test cart quantity and stock validation.
- [ ] Test individual product ordering.
- [ ] Test multi-seller cart checkout and seller-specific order grouping.
- [ ] Test unique QR generation for each seller order.
- [ ] Test QR ownership validation.
- [ ] Test QR replay prevention.
- [ ] Test product and seller review eligibility.
- [ ] Test duplicate review prevention.
- [ ] Test buyer-seller messaging permissions.
- [ ] Test real-time message delivery.
- [ ] Test reservation expiration and stock release.

## Open Questions

- What is the complete buyer order lifecycle: pending, accepted, ready for pickup, completed, and cancelled?
- Does creating an order immediately reserve/decrement stock, or does stock change only after seller confirmation?
- How long should pending reservations remain valid?
- Must sellers accept or reject every buyer reservation?
- Is the generated seller-specific QR code for order identification, pickup verification, or payment verification?
- Should a buyer's multi-seller cart checkout generate one parent checkout with multiple independent seller orders?
- Can buyers cancel an order after seller acceptance?
- Can sellers reject orders, and what happens to reserved stock?
- Should sellers receive notifications when buyers add products to their cart, or only when orders are submitted?
- What triggers automatic price drops, and what are the intervals and reduction amounts?
- Is marketability seller-controlled or system-computed?
- Does auto-post permission apply globally per seller, per listing, or per listing cycle?
- Should buyers be required to enable location to use nearby product sorting and Explore Map?
- Should the Explore Map show all Davao City stalls by default or only stalls within a selected distance?
- Should buyers see seller ratings and product ratings separately everywhere?
- Can buyers edit or delete reviews?
- Can buyers and sellers send images in messages, or text only?
- Should conversations be automatically created when an order is placed, or only when a buyer sends the first message?
- Should sellers receive follower notifications for every new listing, or should notifications be grouped?
- Should a listing photo be mandatory?
- Should archived listings remain visible in seller history indefinitely?
- Should low-stock alerts trigger once per threshold crossing or repeatedly?