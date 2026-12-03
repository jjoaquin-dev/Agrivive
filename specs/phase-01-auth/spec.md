# Phase 01: Authentication & Role-Based Access Control

Up: [Specs](../README.md) · Product: [docs/overview.md](../../docs/overview.md)

- **Status:** `draft`
- **Decisions:** Pending ADR approval
- **Agents needed:** `architect` | `backend-engineer` | `web-engineer` | `mobile-engineer` (lazy-load only what is needed)

## Problem & Goal

- **Problem:** Agrivive requires a secure authentication and onboarding system that supports four distinct roles with different permissions, registration requirements, account approval workflows, and access controls.
- **Goal:** Implement a secure, role-based authentication system with manual registration, OAuth, OTP verification, seller document verification, and hierarchical administration.

## Actors & Permissions

- **Primary actors:** `buyer` | `seller` | `admin` | `super_admin` | `system`
- **Excluded actors:** `stakeholder` (leftover role; not used).
- **Auth / Guard:** `sessionAuth` (`role`, `adminGuard`, `applicantGuard`) / public registration endpoints.

### 1. SUPER ADMIN (Web)

- Can view all system-wide metrics and analytics.
- Full CRUD for admin accounts:
  - Create admin accounts.
  - View admin accounts.
  - Update admin account information.
  - Deactivate / reactivate admin accounts.
  - Revoke admin access.
- Can assign admin permissions to another account.
- Can modify and revoke assigned permissions.
- Can authorize or revoke an admin's ability to control OTP registration features.
- Has unrestricted access to administrative functions.
- Cannot be restricted by normal admin permission scopes.

### 2. ADMIN (Web)

- Responsible for seller legitimacy and document verification.
- Can review submitted seller documents.
- Can approve or reject seller applications.
- Can activate or deactivate seller accounts.
- Can view market-related metrics only.
- Cannot access system-wide administrative metrics.
- Cannot create, modify, or revoke other admin accounts.
- Cannot assign permissions to other accounts.
- Can activate/deactivate seller OTP registration ONLY when the super admin has explicitly granted the corresponding permission.
- If the super admin revokes this permission, the admin immediately loses access to the OTP feature controls.

**Seller registration modes controlled by the OTP feature:**

- **OTP ENABLED:** Sellers can register using OTP verification without the document-based approval workflow.
- **OTP DISABLED:** Sellers must submit the required legal identification documents and wait for admin verification before receiving seller dashboard access.

### 3. SELLER (Mobile)

Seller registration supports manual registration and OAuth registration.

Regardless of registration method, OAuth users MUST complete seller onboarding before accessing the seller dashboard.

**Seller onboarding requirements:**

- Basic information:
  - Required personal/account information.
- Stall location:
  - Must provide a stall location using OpenStreetMap.
  - Integrate Nominatim for location search: https://nominatim.openstreetmap.org/ui/search.html
  - Restrict searchable and selectable locations to Davao City.
  - Automatically place a map pin when a location is selected.
  - Provide a button to use the device's current location.
  - Allow manual pin placement and adjustment.
- Profile picture:
  - Allow profile picture upload.
  - Upload can be skipped.
- Stall media:
  - Stall images and videos are required.
  - Maximum of 9 media files combined.
- Stall operating hours:
  - Option for `24 hours`.
  - Option for `Custom weekdays`.
  - Custom schedule must support individual weekday operating hours.
- Registration method:
  - Manual registration.
  - OAuth registration.
- Registration must respect the currently active seller registration mode (OTP or document-based verification).

**Seller access rules:**

- Sellers must complete onboarding before accessing the dashboard.
- When OTP is disabled, sellers must receive admin approval before dashboard access.
- Rejected or pending applications cannot access seller dashboard features.
- Deactivated sellers cannot access protected seller functionality.

### 4. BUYER (Web)

Buyer registration supports manual registration and OAuth registration.

**Buyer registration requirements:**

- Basic information only.
- OTP confirmation is mandatory when creating an account.
- Manual registration must verify the provided contact information through OTP.
- OAuth registration must still satisfy the required OTP confirmation.
- No seller document verification is required.
- No seller onboarding is required.

**Buyer access rules:**

- Must complete registration and required verification before accessing buyer functionality.
- Deactivated accounts cannot access protected buyer functionality.

## Scope

- **In scope:**
  - Four-role authentication and authorization.
  - Manual registration and login.
  - OAuth registration and login.
  - Better Auth integration.
  - OTP verification and registration feature toggles.
  - Hierarchical super admin and admin permissions.
  - Admin account CRUD.
  - Seller document submission and verification.
  - Seller approval/rejection workflow.
  - Seller onboarding on mobile.
  - Buyer registration on web.
  - OpenStreetMap integration.
  - Nominatim location search restricted to Davao City.
  - Current device location and manual map pin placement.
  - Seller profile picture upload (optional).
  - Seller stall media upload (maximum 9).
  - Seller operating hours configuration.
  - Session management and protected routes.
  - Account activation/deactivation.
  - Secure role and permission enforcement on the backend.
  - Registration and approval status management.

- **Out of scope:**
  - Product inventory management.
  - Buyer shopping cart and checkout.
  - Payment and QR code generation.
  - Seller messaging.
  - Buyer reviews and ratings.
  - Seller notifications and following.
  - Market analytics implementation beyond authentication-related access restrictions.
  - Super admin and admin dashboard analytics implementation.

## Acceptance Criteria

### Authentication

- [ ] All four roles can authenticate using their authorized registration/login flows.
- [ ] Manual registration works correctly.
- [ ] OAuth registration works correctly.
- [ ] OAuth seller registration redirects to mandatory onboarding.
- [ ] OAuth buyer registration still requires OTP confirmation.
- [ ] Sessions are securely created, validated, and terminated.
- [ ] Backend authorization does not rely solely on frontend role checks.

### Super Admin

- [ ] Super admin can view system-wide metrics.
- [ ] Super admin can create admin accounts.
- [ ] Super admin can view and update admin accounts.
- [ ] Super admin can activate and deactivate admin accounts.
- [ ] Super admin can revoke admin access.
- [ ] Super admin can assign and revoke individual admin permissions.
- [ ] Super admin can authorize or revoke OTP feature management permissions.

### Admin

- [ ] Admin can review seller documents.
- [ ] Admin can approve or reject seller applications.
- [ ] Admin can activate and deactivate seller accounts.
- [ ] Admin can only access market-related metrics.
- [ ] Admin cannot access super admin functionality.
- [ ] Admin cannot modify another admin's permissions or account.
- [ ] Admin can control seller OTP registration only when explicitly authorized.
- [ ] Revoked OTP management permission immediately prevents further OTP configuration changes.

### Seller

- [ ] Seller can register manually.
- [ ] Seller can register through OAuth.
- [ ] Seller must complete onboarding regardless of registration method.
- [ ] Seller can submit basic information.
- [ ] Seller can search and select locations within Davao City only.
- [ ] Seller can use current device location.
- [ ] Seller can manually position and adjust the stall pin.
- [ ] Seller can skip profile picture upload.
- [ ] Seller can upload a maximum of 9 combined stall images/videos.
- [ ] Seller can select 24-hour or custom weekday operating hours.
- [ ] Seller cannot access the dashboard before satisfying the active registration requirements.
- [ ] Document-based sellers cannot access the dashboard before admin approval.
- [ ] Deactivated sellers cannot access protected seller functionality.

### Buyer

- [ ] Buyer can register manually.
- [ ] Buyer can register through OAuth.
- [ ] Buyer must provide basic information.
- [ ] Buyer must complete OTP confirmation.
- [ ] Buyer does not need document verification or seller onboarding.

### Security

- [ ] All protected endpoints enforce server-side role and permission checks.
- [ ] Users cannot elevate their own roles or permissions.
- [ ] Admin permissions cannot exceed super admin authorization.
- [ ] OTP verification codes have expiration and retry limits.
- [ ] Sensitive authentication operations are rate-limited.
- [ ] Uploaded documents and media are validated.
- [ ] Deactivated accounts cannot continue accessing protected resources through existing sessions.

## Files (Scope Boundary)

- **Change:**
  - `backend/src/` — authentication, authorization, account management, seller verification, and onboarding modules.
  - `backend/drizzle/` — schema migrations only; never rewrite existing migration files.
  - `web/src/` — buyer, admin, and super admin authentication and interfaces.
  - `mobile/src/` — seller authentication and onboarding interfaces.

- **Create:**
  - `backend/src/modules/auth/`
  - `backend/src/modules/users/`
  - `backend/src/modules/roles/`
  - `backend/src/modules/permissions/`
  - `backend/src/modules/admin/`
  - `backend/src/modules/seller-verification/`
  - `backend/src/modules/seller-onboarding/`
  - `backend/src/modules/otp/`
  - `backend/drizzle/` — new migration files only.
  - `web/src/features/auth/`
  - `web/src/features/admin/`
  - `web/src/features/super-admin/`
  - `mobile/src/features/auth/`
  - `mobile/src/features/seller-onboarding/`

*Final paths must be validated against `.agents/rules/architecture.md` before implementation. Do not introduce folders outside the approved architecture.*

## Contracts

### API & Typing (`backend-engineer` -> `web-engineer` / `mobile-engineer`)

Proposed endpoint contracts. Architect must approve naming and DTO structure before implementation.

**Authentication**
- `POST /auth/sign-up/email` — manual registration.
- `POST /auth/sign-in/email` — manual login.
- `POST /auth/sign-in/social` — OAuth authentication.
- `POST /auth/otp/send` — request OTP.
- `POST /auth/otp/verify` — verify OTP.
- `POST /auth/sign-out` — terminate session.
- `GET /auth/session` — retrieve authenticated user and role.

**Super Admin**
- `POST /admin/accounts` — create admin account.
- `GET /admin/accounts` — list admin accounts.
- `GET /admin/accounts/:id` — retrieve admin account.
- `PATCH /admin/accounts/:id` — update admin account.
- `PATCH /admin/accounts/:id/status` — activate/deactivate admin.
- `DELETE /admin/accounts/:id` — revoke/remove admin account.
- `PUT /admin/accounts/:id/permissions` — assign or replace admin permissions.
- `GET /admin/accounts/:id/permissions` — retrieve assigned permissions.

**Admin Feature Controls**
- `GET /admin/settings/otp` — retrieve OTP configuration.
- `PATCH /admin/settings/otp` — update OTP registration feature, subject to super admin permission.

**Seller**
- `POST /seller/applications` — submit seller application.
- `GET /seller/applications/me` — retrieve own application status.
- `PATCH /seller/applications/me` — update permitted onboarding information.
- `POST /seller/applications/:id/approve` — approve application.
- `POST /seller/applications/:id/reject` — reject application.
- `PATCH /seller/accounts/:id/status` — activate/deactivate seller.

**Buyer**
- Buyer registration uses the authentication registration and OTP contracts above.

**Headers:**
- Session cookie authentication for protected requests.
- Appropriate CSRF protection for cookie-authenticated mutations.
- Multipart form data for supported media/document uploads.

**Response DTO requirements:**
- Authentication responses must include the authenticated user's identity, role, and required account/onboarding status.
- Seller application responses must include verification status and onboarding completion status.
- Permission responses must expose only permissions the requesting account is authorized to view.
- Error responses must use consistent error codes and HTTP statuses.

**Expected error statuses:**
- `400` — invalid request.
- `401` — unauthenticated or invalid verification.
- `403` — insufficient role or permission.
- `404` — account or application not found.
- `409` — duplicate account or conflicting registration state.
- `422` — validation or incomplete onboarding.
- `429` — OTP or authentication rate limit exceeded.

- `/ws/live` event: Not applicable in this phase.

### Schema & Migration (`backend-engineer`)

- **Migration needed:** `yes`

**Proposed tables / columns:**

- `users`
  - Identity and basic account information.
  - Role: `buyer`, `seller`, `admin`, `super_admin`.
  - Account status and timestamps.

- `admin_permissions`
  - Permission definitions and identifiers.

- `admin_account_permissions`
  - Admin-to-permission assignments.
  - Granting super admin.
  - Granting admin.
  - Revocation timestamps and audit information.

- `seller_applications`
  - Application status.
  - Onboarding completion.
  - Verification status.
  - Rejection reason.
  - Reviewing admin.
  - Submission and review timestamps.

- `seller_documents`
  - Document type.
  - Secure file reference.
  - Document verification status.

- `seller_profiles`
  - Stall name and profile picture.
  - Stall location coordinates.
  - Stall address.
  - Onboarding information.

- `seller_media`
  - Media type.
  - Media URL/reference.
  - Seller ownership.
  - Upload ordering.

- `seller_operating_hours`
  - Weekday.
  - Opening time.
  - Closing time.
  - Closed-day status.
  - 24-hour operating mode.

- `system_settings`
  - Seller OTP registration enabled/disabled.
  - Feature configuration.
  - Last updated by.
  - Update timestamp.

- `audit_logs`
  - Administrative actions.
  - Permission assignments and revocations.
  - Account status changes.
  - OTP configuration changes.
  - Seller application decisions.

**Important constraints:**

- Never allow a regular admin to grant themselves permissions.
- OTP feature management must be controlled by an explicit super admin permission.
- Seller registration mode must be checked server-side.
- Seller media must enforce the maximum of 9 files combined.
- Existing database migrations must never be rewritten.
- Use transactions for sensitive account and permission changes.

### Web / Mobile UI & State (if applicable)

**Web**
- Buyer login and registration.
- Buyer OTP verification.
- Admin login.
- Admin seller verification dashboard.
- Admin OTP feature controls (permission-dependent).
- Super admin dashboard.
- Super admin admin-account management.
- Super admin permission assignment interface.

**Mobile**
- Seller login and registration.
- OAuth callback and onboarding redirect.
- Basic information form.
- Profile picture upload with skip option.
- Stall media upload (maximum 9).
- OpenStreetMap stall location selector.
- Nominatim Davao City location search.
- Current location button.
- Manual pin placement.
- Operating hours selector.
- Document submission when OTP is disabled.
- Application status and approval screen.

- **Store (Zustand):** Separate feature-specific stores only when shared client state is needed. Avoid duplicating server session state unnecessarily.
- **Animations (GSAP, isolated):** `web/src/components/animations/...`
- **User action modals:**
  - Admin account deactivation.
  - Admin access revocation.
  - Admin permission assignment/revocation.
  - Seller application approval/rejection.
  - Seller account deactivation.
  - OTP feature activation/deactivation.
- **Mobbin / Design ref:** `.agents/design/DESIGN.md` tokens + any Mobbin layout notes.

## Verification

- Backend: `bunx tsc --noEmit` and `bun build src/index.ts --outdir dist --target bun`
- Web: `bun run typecheck` and `bun run build`
- Mobile: `bun run typecheck` and `node ./node_modules/expo/bin/cli export --platform android`

**Additional security verification:**
- [ ] Test every role against every protected endpoint.
- [ ] Test unauthorized permission escalation.
- [ ] Test admin access after permission revocation.
- [ ] Test seller access in both OTP-enabled and document-based modes.
- [ ] Test OAuth onboarding redirection.
- [ ] Test OTP expiration, retry limits, and rate limiting.
- [ ] Test Davao City geographic restrictions.
- [ ] Test media upload limits and file validation.
- [ ] Test existing session invalidation after account deactivation.
- [ ] Test audit logging for sensitive administrative actions.

## Open Questions

1. **Seller OTP mode:** When OTP is enabled, does OTP verification automatically approve seller registration, or should sellers still undergo a lightweight admin approval?
2. **Seller documents:** Which identification documents are accepted (government ID, business permit, barangay clearance, etc.)?
3. **Buyer OTP:** Should buyer OTP verification use email, mobile number, or allow both?
4. **OAuth providers:** Which providers should be supported? Google only, or Google and Apple?
5. **Admin deletion:** Should deleting an admin permanently delete the account, or should revocation be soft deletion with retained audit history?
6. **Seller rejection:** Can rejected sellers edit and resubmit their application?
7. **Location restriction:** Should the Davao City boundary be enforced using geographic coordinates (polygon/geofencing), rather than relying only on Nominatim search results?
8. **Profile picture:** Is skipping the seller profile picture allowed permanently, or should sellers be prompted to add one later?
9. **Seller media:** Must sellers upload at least one stall image/video, or is zero media permitted?
10. **Admin metrics:** Which market metrics can regular admins access, and should those metrics exclude system-wide account/security statistics?
11. **OTP permissions:** Should the super admin grant OTP management as a separate permission that can be assigned or revoked per admin account?
