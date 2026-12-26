# Phase 0.5 Storage Integrity Audit

## Scope

This audit covers the V10 browser persistence path, including IndexedDB reads/writes, the localStorage recovery mirror, backup validation, and the existing recovery UX.

## Findings and changes

### 1. Readable IndexedDB snapshots were trusted without structural validation

**Risk:** A value can be successfully read from IndexedDB while containing malformed workspace collections or database relationships. Before this audit, the load path returned that value directly.

**Change:** Added `validateStoredWorkspace` and wired it into the IndexedDB load path. It reuses backup envelope/collection identity checks and validates database, property, record, field-value, and relationship structure. Validation is non-mutating.

**Recovery behavior:** If validation fails, the stored IndexedDB snapshot is left untouched and the app falls back to the localStorage mirror. The existing recovery notice is surfaced. The app then writes changes to localStorage only while the selected persistence mode is localStorage, avoiding an automatic overwrite of the rejected primary snapshot.

### 2. Request success was treated as transaction success

**Risk:** An individual IndexedDB request can succeed before its containing transaction completes. A later transaction abort could therefore be missed.

**Change:** Read, write, and delete operations now await the transaction completion event as well as the request result where applicable.

### 3. A blocked database open could later succeed

**Risk:** An open request may report that it is blocked and later succeed after another tab closes. Rejecting the promise alone could leave the subsequently opened database connection unclosed.

**Change:** The open request now tracks settlement and closes a database connection if success arrives after the request has already been rejected as blocked.

### 4. Recovery writes could overwrite the primary store

**Risk:** A fallback-loaded workspace could be saved back into IndexedDB automatically, potentially replacing a malformed-but-readable snapshot before the user had a chance to export or inspect recovery data.

**Change:** Added a localStorage-preferred save mode. When the app is operating in localStorage recovery mode, subsequent writes update the mirror and do not open, delete, or overwrite the IndexedDB snapshot.

## Verification added

- Reject malformed but readable IndexedDB collection structures and fall back to the localStorage mirror.
- Confirm the rejected IndexedDB value remains unchanged after fallback.
- Confirm localStorage-preferred saves do not modify the primary IndexedDB snapshot.
- Reject malformed database record values and invalid relation graphs.
- Existing tests continue to cover missing IndexedDB, wrong object-store layout, legacy migration, backup validation, and persistence round-trips.

## Remaining risks / follow-up

- Validation currently concentrates on top-level workspace collection identities and custom database structures. It does not yet deeply validate every field in every task, goal, journal, page, habit, or tracker record.
- If both IndexedDB and localStorage are damaged or unavailable, the app still needs a guided recovery path using an earlier exported backup.
- There is no user-facing repair/rebuild workflow for a rejected IndexedDB snapshot. The current behavior is intentionally non-destructive fallback.
- Storage quota exhaustion, browser eviction, private browsing behavior, multi-tab write coordination, and interrupted writes across real mobile browsers need broader device testing.
- The repository currently has no committed `v10/package-lock.json`; CI dependency resolution therefore relies on semver ranges and can vary between runs. Dependency pinning and a separate npm vulnerability review should be handled as a dedicated follow-up rather than mixed into storage changes.

## Safety posture

No storage snapshot is automatically deleted or rewritten merely because validation fails. A rejected primary snapshot remains in IndexedDB while the app operates from the recovery mirror. No PR is merged by this audit.
