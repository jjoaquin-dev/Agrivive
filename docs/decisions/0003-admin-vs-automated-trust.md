# 0003. Admin moderation and automated trust coexist

Up: [Decisions](README.md)

- Status: accepted
- Date: 2026-12-03
- Area: trust, admin (`backend/src/utils/trust/`, `backend/src/modules/admin/`)

## Context

Automated trust scoring can pause accounts, and admins can also act on reports. Users must be able to recover from automated pauses but not from admin decisions.

## Decision

Automated trust blocks keep `user.account_status = 'active'` with `is_active = false` and an open `trust_actions` row; the user can recover with email OTP. Admin moderation sets `user.account_status` to `suspended`, `blocked`, or `deactivated`, which self-service OTP recovery refuses to lift. Admin moderation requires a report in `in_review`.

## Consequences

Recovery code must check `account_status` before lifting a pause.
