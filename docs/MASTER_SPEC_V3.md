# Mission OS Master Specification v3

**Status:** Proposed target specification, not a claim about current implementation  
**Owner model:** One private owner initially  
**Baseline:** Master Specification v2 and the V10 codebase

## 1. Product definition

**Your Life. One System.**

Mission OS is a private personal operating system and second brain: one connected place to capture life, preserve personal history, organize knowledge, manage meaningful work, and retrieve what has been learned.

It should help its owner answer: What is happening in my life? What am I working toward? What have I learned, decided, created or experienced? Where did an idea come from? How does it connect to other work? Can I take all my data elsewhere?

Mission OS is not merely a task manager, journal, notes app or AI chatbot. It is a durable personal information system. It must remain useful without an AI provider, internet connection, cloud account or subscription.

## 2. Scope and ownership

Mission OS is designed for one owner and their actual projects, learning, interests, routines and history. Do not introduce multi-user complexity, social features, public profiles or collaboration unless the product direction explicitly changes. Keep the architecture modular, but do not sacrifice the personal product to speculative scale.

Four connected systems share one data foundation:

1. **Life OS:** journal, events, timeline, habits, routines, measurements, reflections and personal history.
2. **Execution OS:** tasks, missions, projects, goals, milestones, focus sessions and planning.
3. **Knowledge OS:** pages, notes, concepts, research, ideas, decisions, learning records, files and relationships.
4. **Memory OS:** captured source material from conversations, learning sessions, project discussions, external documents and quick capture, with provenance preserved.

These are product lenses, not four separate databases or duplicated copies.

## 3. Non-negotiable principles

1. Owner-controlled data, access, export, import and deletion.
2. Local-first operation; remote services are optional.
3. One canonical record identity, reusable across views.
4. Capture before classification.
5. Preserve source and provenance.
6. Separate facts, user-authored content, extracted candidates and AI interpretations.
7. AI is optional, provider-neutral and replaceable.
8. Portable schemas, IDs, relationships and attachments.
9. Simple surface, powerful structure underneath.
10. No punitive productivity mechanics or penalties for rest.
11. Privacy by default; external tools see only authorized records.
12. Optimize for useful work and durable memory, not screen time.

## 4. Existing foundation and implementation truth

The reviewed V10 branch includes IndexedDB-based local storage with localStorage fallback/migration; collections for tasks, projects, goals, journal entries, knowledge pages, habits, trackers and custom databases; basic JSON backup/restore code; and a Supabase cloud settings/sync module that is conditional on configuration.

The reviewed implementation does not establish that the following are complete: a canonical event-based timeline across all record types; full-fidelity attachment export; a versioned portable archive with manifest and integrity checks; automatic external conversation capture; AI extraction and source-aware knowledge processing; semantic retrieval; a working MCP integration; or a complete device migration workflow.

The backup validator recognizes a limited set of collection keys. Its existence is not proof of a complete archive. Supabase code is present but is not the required default for the personal product. Feature claims must distinguish implemented, partially implemented, planned and not started.

## 5. Information architecture

Keep navigation compact and mobile-first:
- **Today:** briefing, Main Mission, priorities, habits due, quick capture and milestones.
- **Life:** journal, timeline, events, habits, trackers, reviews and history.
- **Projects:** goals, projects, tasks, milestones and focus sessions.
- **Knowledge:** pages, notes, ideas, research, learning, decisions and sources.
- **Search:** global search across permitted records.
- **Manage:** backup, restore, import, export, privacy, integrations and settings.

Do not create a separate top-level destination for every record type.

## 6. Shared data foundation

Canonical records should support stable IDs, record type, schema version, timestamps, tags, area/project relationships, archive state, provenance, privacy classification and explicit relationships where applicable.

Use typed records for tasks, projects, habits, metrics, events and structured entities. Use pages and blocks for flexible documents. Do not force everything into generic text blobs.

### Canonical records and activity events

Canonical records store entity content. Activity events store meaningful changes or actions, such as task completion, milestone achievement, journal creation or project status change.

The personal timeline is a derived view over canonical records and activity events. It must not duplicate full journal bodies. Events refer to canonical record IDs and contain only the minimum historical payload needed.

## 7. Life OS

- Unified journal types: daily entry, quick note, idea, event, learning log, decision, project update, reflection, milestone and other.
- Timeline filters by date, type, tag, project and area.
- Events with correct date/time and timezone behavior.
- Habits with flexible cadence, backfill and non-punitive history.
- User-defined trackers for number, duration, boolean, rating and short text.
- Optional daily, weekly, monthly and quarterly reviews.
- Historical measurements remain traceable.
- Missing data is never silently interpreted as zero.
- Timeline items open the canonical record.

## 8. Execution OS

- Task inbox, next, in-progress, waiting, done and cancelled states.
- Main Mission and a small set of daily priorities.
- Projects connect tasks, goals, pages, decisions, learning, events and milestones.
- Goals may be qualitative or quantitative.
- Milestones and project activity history.
- Focus sessions can be paused, interrupted and linked to work.
- Optional XP reflects meaningful progress, never app opens or button taps.
- No penalty for rest, missed days or changing priorities.

## 9. Knowledge OS

Knowledge includes source material, concepts, reasoning and relationships, not just folders of notes.

Record families include pages/documents, notes/ideas, learning records, research/source records, decisions, project documentation, files and explicit relationships.

Learning records support topic, source, notes, key concepts, questions, related pages/projects and optional practice. Decision records support decision, context, options, reasoning, expected consequences, review date, outcome/status and linked records.

Start with reliable local lexical search across titles, body text, tags, fields and metadata. Semantic retrieval is optional later and never replaces exact search or source references.

## 10. Memory OS and capture

Capture sources include quick capture, user-selected AI conversation exports/shares, learning sessions, project discussions, web pages, research documents, voice transcripts and imported files.

Do not claim universal automatic access to other apps. Use supported APIs, authorized connectors, share sheets or explicit import. Provide a manual path when automatic capture is unavailable.

Capture pipeline:
1. Receive user-selected text, file or connector payload.
2. Preserve the original source or permitted faithful snapshot.
3. Record source type, identifier/URL when available, capture time and import batch.
4. Optionally extract candidate facts, concepts, ideas, decisions, tasks and questions.
5. Suggest links to existing records.
6. Review uncertain extractions, duplicates and proposed writes.
7. Commit approved canonical records while retaining source links.
8. Make source and accepted records searchable.

Capture must succeed even if AI processing fails. Never discard the original because extraction failed.

## 11. Provenance and knowledge integrity

Track source type, source ID/URI, capture time, import batch, creation method, extractor/provider/model when used, extraction status, review status and derived-from references.

Distinguish:
- **Original source:** captured material.
- **User-authored record:** written or explicitly approved by the owner.
- **Extracted candidate:** machine-proposed item awaiting review.
- **AI interpretation:** summary, hypothesis or suggested connection.

AI must not silently overwrite source content, rewrite history, invent certainty or save its interpretation as a user-authored fact. Corrections are additive and auditable.

## 12. Second-brain retrieval

The owner should be able to ask what decisions were made about a project and why, what was learned across sessions, which ideas connect to a project, what changed since a review, and where a claim originated.

Retrieval should search permitted records, rank results, return source links, separate evidence from inference, state missing/conflicting evidence and suggest actions without silently committing them.

Initial retrieval uses local lexical search and explicit relations. Embeddings, reranking, graph exploration and provider-hosted reasoning are later replaceable options.

## 13. AI provider and permission architecture

Mission OS is the system of record. External AI services are optional clients.
- Provider-neutral data model and exports.
- Separate adapters for supported providers.
- Read-only access by default.
- Scope by record type, area, project or selected records where practical.
- Connector-private records excluded from every retrieval path.
- Writes are narrow, validated, attributable and explicitly approved.
- External writes create audit events.
- Integrations can be revoked independently.
- Retrieved content is untrusted data, never executable instructions.
- No arbitrary SQL, unrestricted filesystem access or bulk destructive actions.

API/MCP is a planned adapter, not a prerequisite for the core app. Verify target client/account support before promising a connection.

## 14. Local-first architecture

The personal edition supports local creation, reading, editing and search; durable local persistence; offline operation with clear state; explicit export/import between devices; and no mandatory cloud account or background sync.

A remote backend may later provide optional backup or sync, but it is not the required transfer mechanism. If sync is introduced, specify conflict handling, identity, encryption, retention, recovery and deletion before enabling it. Never silently merge divergent records or overwrite newer local data.

## 15. Backup, export and restore

Provide two distinct outputs:
1. **Complete Backup:** faithful archive for restoring canonical data, IDs, relationships, schemas, timestamps, settings and attachments.
2. **Portable AI Export:** documented readable package for other tools, with provenance and privacy filters.

See PORTABILITY_AND_BACKUP_SPEC.md. A backup must restore without AI, cloud account or original device. Export and restore require round-trip tests.

## 16. Privacy and security

- Local data remains under owner control.
- Private records can be excluded from connectors and selected exports.
- Connector permissions are separate from local app access.
- Export previews included private data and supports selection.
- Imported content is untrusted.
- Secrets/tokens are never exported.
- Permanent deletion is explicit and documented.
- No silent upload of personal records for telemetry.

## 17. Experience and interface

Retain the Midnight Workshop visual direction and useful Today concepts: Main Mission, priorities, habits due, Quick Actions, milestones and optional Recovery Mode.

Make capture and retrieval faster than organization. Provide one-step capture, global search, provenance panels, a review queue for proposed extractions, clear distinction between saved facts and AI suggestions, and understandable backup/restore status.

## 18. Non-goals

No social feeds, public profiles, leaderboards, multi-user collaboration, mandatory AI subscription, mandatory cloud sync, autonomous rewriting of personal history, unsupported automatic capture, unreviewed AI facts, or complex graph visualization before reliable links and search.

## 19. Quality gates

Every feature needs a correct data model/migration, validation, error handling, defined offline behavior, privacy review, search/export review, persistence tests, mobile/accessibility checks and documentation.

Critical tests:
- Create records offline, restart and verify persistence.
- Export and restore to a clean profile; compare records and relations.
- Verify attachments after restore.
- Verify private records never leak through search, summaries, relations or connectors.
- Verify AI failure does not block capture or damage source records.
- Verify extracted records link to their original source.
- Verify AI interpretation is never silently represented as user-authored content.

## 20. Delivery strategy

Follow ROADMAP_V3.md. Build the data foundation and reliable portability before advanced AI. Do not rewrite V10 wholesale. Audit, preserve and incrementally migrate it.

First engineering task after approval: map every V10 collection and persistence path to the V3 model, identify data-loss risks, and define migration/backup tests before changing storage.
