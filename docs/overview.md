# Agrivive Overview

Up: [AGENTS.md](../AGENTS.md) · Next: [architecture.md](architecture.md) · Source paper: `JARA-AGRIVIVE` (Google Doc)

Read this when planning. It defines what Agrivive is, what is in the research paper vs. the prototype, and what is out of scope. Full product notes live in the vault (`Agrivive/01 Foundation/`, `Agrivive/02 Product/`).

## Product Context (`JARA-AGRIVIVE`)

Agrivive is a cross-platform marketplace information system for **marketable surplus vegetable transactions** in Davao City (Academic Year 2026–2027), validated with sellers and buyers from Bankerohan Public Market, Agdao Public Market, and the Davao Food Terminal Complex.

In this study, **surplus vegetables** are seller-declared, marketable vegetables intended for human consumption that exceed confirmed or expected demand and remain unsold within their intended selling period. **Sellers** collectively cover vegetable suppliers, supplier-vendors, and retail vendors; **buyers** cover households and food-related businesses.

**Core loop:** seller posts surplus → AHP–TOPSIS Multi-Criteria Decision Visibility Engine ranks listings and routes top un-locked items to `n8n` for promotional posts → buyer searches/filters, views seller location (Leaflet), and reserves a quantity → system issues a 24-hour QR pickup pass (`qrcode.react`) → seller scans the QR code on the mobile app at self-pickup → real-time stock (`available`, `reserved`, `sold`) updates → Descriptive Sales Trend Analytics and weighted trust-point standing update.

## Users and Apps (Paper vs. Prototype)

> **Important distinction:** `Admin` and `Super Admin` **do not exist in the paper** (`JARA-AGRIVIVE`); they exist **only in the prototype** to operate accreditation, moderation, feature flags, and audit governance.

| Role | Exists in | App | Main jobs |
| :--- | :--- | :--- | :--- |
| **Seller** | Paper & Prototype | `mobile/` | List surplus produce, manage stock (`available`/`reserved`/`sold`), scan pickup QR, boost listings (`n8n`), chat, view descriptive analytics and advisories (Nager.Date holidays, Open-Meteo weather) |
| **Buyer** | Paper & Prototype | `web/` | Browse and multi-criteria filter, view seller map, reserve, present 24-hour pickup QR pass, chat, rate/review, report suspected fraud |
| **Admin** | Prototype only | `web/app/admin/` | Review accreditation, handle reports, warn, suspend, or block users (per granted permissions) |
| **Super Admin** | Prototype only | `web/app/admin/` | Manage admins and their 5 permissions, runtime feature flags, and append-only audit logs (single account) |

## Objectives (`JARA-AGRIVIVE`)

### General Objective
Create a rating, review, and reporting mechanism that applies weighted trust-point scoring to verified transaction events, supporting transaction monitoring and accountability.

### Specific Objectives
1. **Visibility ranking & boost:** Implement an AHP–TOPSIS Multi-Criteria Decision Visibility Engine that ranks active seller listings and routes top un-locked listings to `n8n` for automated promotional content.
2. **Real-time stock & QR handover:** Track listing quantities (`available`, `reserved`, `sold`) in real time and confirm pickups by scanning reservation QR codes on the mobile app.
3. **Descriptive analytics & advisories:** Generate seller analytics dashboards (sell-through rates, frequently posted surplus vegetables, completed transactions) using Descriptive Sales Trend Analytics, plus Nager.Date Philippine holiday reminders and Open-Meteo current-day weather advisories (informational only).
4. **Seller trust & disputes:** Apply weighted trust-point scoring to seller cancellations of confirmed orders, non-responses, low service ratings, and confirmed reports, letting sellers view standing and dispute wrong events.
5. **24-hour QR reservations & pickup:** Generate 24-hour QR-code reservations (`qrcode.react`) and display seller locations (`Leaflet`) on the buyer web app for self-pickup coordination.
6. **Buyer feedback & accountability:** Allow buyers to rate/review completed orders and report suspected fraud, applying weighted trust-point scoring to missed pickups, late cancellations, and confirmed fake reports.

## Functional Requirements (`FR-01` – `FR-15`)

| FR No. | Role | Module | Requirement |
| :--- | :--- | :--- | :--- |
| `FR-01` | All users | Auth & Access | Account creation, OTP verification, secure logout, and role-based access control. |
| `FR-02` | Seller | Registration | Manage account info and verify email via OTP. |
| `FR-03` | Seller | Listing & Inventory | Create, update, archive listings; track `available`, `reserved`, `sold`, and remaining quantities. |
| `FR-04` | Seller | Comms & Notifications | Receive buyer messages and reservation notices. |
| `FR-05` | Seller | Marketing Visibility | View listing visibility levels, promotional captions, and shareable links. |
| `FR-06` | Seller | Reservation & QR | View reservations, scan/validate QR codes, and confirm handover. |
| `FR-07` | Seller | Analytics & Advisories | View sell-through rates, surplus records, Nager.Date holiday advisories, and Open-Meteo weather advisories (informational only; does not assess product condition or spoilage). |
| `FR-08` | Seller | Trust & Accountability | View and respond to buyer ratings, reviews, and feedback. |
| `FR-09` | Buyer | Discovery & Filtering | Browse listings and filter by product type, price range, and location. |
| `FR-10` | Buyer | Comms & Subscriptions | Message sellers on listings; subscribe to sellers for promotions and price-change alerts. |
| `FR-11` | Buyer | Reservation | Select available quantities and confirm or cancel eligible reservations. |
| `FR-12` | Buyer | QR Reservation | Generate a 24-hour QR code and view its status and remaining validity. |
| `FR-13` | Buyer | Location & Pickup | View seller location, distance, and pickup instructions. |
| `FR-14` | Buyer | Ratings & Reporting | Rate products/sellers and submit reviews, feedback, or fraud reports. |
| `FR-15` | Public / Stakeholders *(paper)* | Aggregated Data | View summarized, non-personally identifiable marketplace data (`stakeholder` routes are leftover and inactive in the current prototype). |

## Non-Functional Requirements (`NFR-01` – `NFR-22`)

| Category | IDs | Summary |
| :--- | :--- | :--- |
| **Performance** | `NFR-01`–`NFR-04` | Acceptable response times for primary pages, search/filter, QR scan validation, and descriptive analytics summaries. |
| **Security** | `NFR-05`–`NFR-08` | Auth + OTP before protected actions, role-based authorization on UI/API, secure password hashing, HTTPS in deployment. |
| **Usability** | `NFR-09`–`NFR-11` | Responsive mobile (`>= 360px`) and web (`>= 1366×768`), clear actionable error messages, consistent navigation. |
| **Reliability** | `NFR-12`–`NFR-14` | Persist confirmed records across refresh/logout/reconnect; prevent negative stock; keep totals accurate across reserve/cancel/expire/pickup. |
| **Availability** | `NFR-15` | Accessible during beta testing outside announced maintenance or hosting/third-party outages. |
| **Compatibility** | `NFR-16`–`NFR-17` | Android 10+ for seller mobile app; current stable Chrome, Edge, Firefox, Safari for buyer web app. |
| **Maintainability** | `NFR-18`–`NFR-19` | Modular mobile/web/backend/DB/analytics/automation layers; documented env & config values for deployment and testing. |
| **Data Integrity** | `NFR-20`–`NFR-22` | Validate fields/types/prices/coordinates/uploads before saving; prevent duplicate QR/reservation confirmation; execute stock transitions as atomic DB transactions. |

## Capabilities

| Area | Source of truth |
| :--- | :--- |
| Identity, sign-in, accreditation | `specs/phase-01-auth/spec.md` |
| Admin and Super Admin governance (prototype) | `specs/phase-02-admin/spec.md` |
| Listings, search, visibility (AHP–TOPSIS boost ranking) | `Agrivive/03 Intelligence/Weighted Surplus Visibility.md`, `Agrivive/03 Intelligence/Marketing Boost.md` |
| Reservations and 24-hour QR self-pickup | `Agrivive/02 Product/Reservation and QR Pickup.md` |
| Ratings, reports, weighted trust-point scoring & disputes | `Agrivive/03 Intelligence/Trust and Flagging.md` |
| Seller descriptive analytics and holiday/weather advisories | `Agrivive/03 Intelligence/Seller Analytics.md`, `Agrivive/03 Intelligence/Contextual Advisories.md` |

Requirement IDs (`FR-01` to `FR-30`) are listed in `Agrivive/02 Product/Feature Map.md`.

## Out of Scope

- Meat, poultry, seafood, processed food, and non-agricultural goods.
- Online payments, payment verification, refunds, or dispute settlement (payment occurs at pickup).
- Delivery services, route optimization, or built-in navigation (self-pickup only; external map links are fine).
- Automated produce condition or spoilage detection, computer-vision scanning, laboratory inspection, or official food-safety certification (listings rely on seller-declared details and photos; Open-Meteo weather advisories are informational only and never auto-modify listings).
- Price enforcement, guaranteed sales, or predictive demand forecasting.

## Claims to Avoid

The AHP–TOPSIS visibility score is a **promotion priority**, not a produce condition or quality score. Descriptive analytics summarize in-platform records and do not predict purchases or independently prove fraud. Synthetic content must be visibly labeled `"Sample data"`.
