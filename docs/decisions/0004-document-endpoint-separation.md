# 0004. Applicant and reviewer document endpoints are separate

Up: [Decisions](README.md)

- Status: accepted
- Date: 2026-12-03
- Area: documents, admin (`backend/src/modules/documents/`, `backend/src/modules/admin/`)

## Context

Accreditation ID documents are private. Applicants manage their own files; reviewers need read access to files attached to an application, nothing more.

## Decision

Applicants use `/documents/*` behind `applicantGuard`, which rejects `admin` and `super_admin`. Reviewers open files only through `/admin/accreditation/:id/documents/:docId`.

## Consequences

No route lets an admin browse documents outside an application under review.
