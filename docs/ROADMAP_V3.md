# Mission OS V3 Roadmap

**Status:** Proposed dependency-aware roadmap  
**Baseline:** V10 implementation and Master Specification v3

## Delivery rules

- Audit and preserve before replacing.
- Build vertical slices: data model, persistence, UI, tests, documentation.
- Keep a working app throughout.
- Use real persisted data, not disconnected mock dashboards.
- Keep core local-first and AI-independent.
- Mark work not started, in progress, partially implemented or verified complete.
- Do not infer completion from a component or type existing.

## Phase 0 — Baseline audit and preservation

1. Inventory every V10 collection, type and storage path.
2. Trace create/read/update/delete flows.
3. Audit IndexedDB, localStorage fallback and migrations.
4. Audit backup/export/import paths and omitted fields/attachments.
5. Audit Supabase configuration and sync conflict behavior.
6. Add regression fixtures for representative data.
7. Map V10 entities to V3 canonical records.
8. Document migration risks and rollback.

**Exit:** every persisted collection and backup path is mapped; sample data can be exported/restored under the current format.

## Phase 1 — Local-first data foundation

- Define canonical IDs, schema versions and metadata.
- Define activity event and relationship models.
- Keep IndexedDB persistence reliable.
- Define deterministic migrations from V10.
- Add storage health and recoverable errors.

**Exit:** core records survive restart and migration tests pass.

## Phase 2 — Complete Backup and Restore

- Versioned archive manifest/schema.
- Export all canonical collections and relationships.
- Include attachments and source records.
- Integrity checks.
- Preview, conflict detection and import report.
- Safe staged import/rollback.
- Clean-profile round-trip tests.

**Exit:** a representative full workspace restores with IDs, relations, content and attachments verified.

## Phase 3 — Unified capture and timeline

- One-step quick capture for text, idea, journal, event and learning.
- Source metadata and provenance.
- Canonical activity events for meaningful actions.
- Timeline as a derived view, not duplicate content.
- Filters by type/date/project/tag.

**Exit:** quick capture works and timeline links to canonical records.

## Phase 4 — Knowledge foundation

- Improve page/document model.
- Learning and decision record fields.
- Explicit relations/backlinks across pages, projects, tasks, events and sources.
- Global search across titles, body and typed fields.
- Provenance panels.
- Exact-import/source-ID duplicate detection.

**Exit:** owner can find a record, inspect its source and navigate explicit connections.

## Phase 5 — Memory capture pipeline

- Import pasted/shared conversation text and files.
- Source item records and import batches.
- Preserve originals and metadata.
- Parsing status/error recovery.
- Search sources.
- Include source records in backup/restore.
- Review queue shell for later extraction.

**Exit:** selected conversations and project/learning materials can be captured, searched, exported and restored without AI.

## Phase 6 — AI-assisted knowledge processing

Only after Phases 1–5 pass:
- Provider-neutral extraction interface.
- Candidate facts, concepts, ideas, decisions, tasks and questions.
- Source evidence attached to every candidate.
- Suggested links and duplicates.
- Review before canonical writes.
- AI interpretations separately labelled.
- Provider/model processing metadata.
- Provider failure never blocks capture.

**Exit:** suggestions can be accepted, edited or rejected without silent source/history changes.

## Phase 7 — Second-brain retrieval

- Local lexical search remains baseline.
- Evidence-grounded multi-record summaries.
- Source links; evidence separated from inference.
- Optional semantic retrieval behind replaceable adapter.
- Cross-project/learning connections.
- Explain why a result appears where practical.

**Exit:** answers link to relevant records and state uncertainty/missing evidence.

## Phase 8 — Optional external AI connector

- Stable versioned API.
- Read-only access first.
- Privacy enforced across every retrieval route.
- Scopes, revocation and audit logs.
- Verify target client/account support before promising a connection.
- Narrow write tools only after read-only security passes.

**Exit:** external AI accesses only approved records.

## Phase 9 — UX and release hardening

- Simplify navigation around Today, Life, Projects, Knowledge and Search.
- Improve mobile capture/retrieval.
- Clear backup status without nagging.
- Accessibility/responsive tests.
- Large workspace performance.
- Corrupt import/recovery tests.
- File parsing/archive extraction security review.
- Release and recovery guides.

**Exit:** core journeys, privacy, portability and recovery tests pass.

## Deferred until justified

Autonomous/background capture, multi-device live sync, collaboration, multi-user workspaces, advanced graph UI, autonomous agents, provider-specific memory stores and complex formula/rollup systems.

## First engineering deliverable

Create a V10-to-V3 data inventory/migration matrix: collection, storage key, schema/type, backup inclusion, relationships, privacy behavior, migration rule and required tests. This is the safety rail for subsequent work.


## Phase 0 audit result

The initial static review is recorded in [V10 Data and Android Packaging Audit](V10_DATA_AUDIT.md).

Confirmed: V10 has IndexedDB/localStorage persistence, eight principal collections plus XP, basic JSON backup/restore, database relation helpers/tests, PWA assets and optional manual Supabase transfer.

Still required before storage migration: run the build and test suite, create a representative all-collections fixture, test a clean-profile restore, add corrupt-data recovery, validate imported relation graphs and define the versioned schema migration registry.

The audit did not execute npm, browser or Android builds. Do not mark runtime verification complete until those checks are run.
