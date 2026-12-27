# Notion Migration and Built-in AI Workflow

**Status:** Proposed implementation contract  
**Target branch:** `v10/phase-1-foundation`  
**Principle:** Notion is a temporary migration source. Mission OS is the destination and long-term source of truth.

## 1. Product outcome

Mission OS will absorb the user's existing Notion workspace and become an independent personal operating system. A built-in AI assistant will later read and operate the Mission OS workspace through approved application services.

The intended end state is:

`Notion export / connector -> migration staging -> validated Mission OS workspace -> Mission OS AI`

Notion must not remain a runtime dependency after migration. The AI must not need Notion credentials to answer questions about successfully migrated data.

## 2. Non-negotiable migration principles

1. **Non-destructive:** never delete, archive, or modify Notion source records during import.
2. **Repeatable:** the same source record can be imported again without creating a duplicate.
3. **Preview before commit:** show counts, mappings, warnings, skipped records, and samples before writing to the live workspace.
4. **Preserve originals:** keep source title, content, dates, URLs, stable Notion page IDs, file references, and original hierarchy where available.
5. **No silent loss:** unsupported blocks, relations, files, or properties must be reported, not quietly discarded.
6. **User-controlled cutover:** Notion remains available as a read-only fallback until the user verifies the migration.
7. **No AI rewriting during migration:** import original content first. Summaries, tags, classifications, and extracted facts are separate derived records with provenance.
8. **Privacy by default:** credentials, access tokens, passwords, and other secret-like material must not enter AI context or search indexes. Flag ambiguous sensitive records for private/quarantined handling and user review.
9. **Local-first compatibility:** the importer must work with the existing browser workspace and versioned backup/restore format. A remote backend is a later, separately secured capability.
10. **Source provenance:** imported records retain `source_system=notion`, source page/database IDs, source URL, import run ID, and import timestamp.

## 3. Migration workflow

### Phase A — Discover and inventory

Build a read-only inventory of:
- Workspace pages and nested page trees.
- Databases, data sources, properties, saved views, and database rows.
- Journal pages and journal databases.
- Inbox records, including empty-title and unprocessed records.
- Projects, tasks, goals, milestones, habits, trackers, and reviews.
- Timeline/era records and seed records.
- Knowledge, learning notes, research, ideas, decisions, experiments, and resources.
- Conversation archive records and links to original conversations.
- Attachments, images, files, and embedded links.
- Relations, mentions, backlinks, and parent-child structure.

Inventory output must include per-source counts, pagination completeness, last-edited metadata where available, and inaccessible/truncated/unsupported content. Search results are discovery hints, not a complete inventory.

### Phase B — Choose source acquisition method

Support two source acquisition paths:

1. **Notion workspace connector/API:** useful for inspecting pages, schemas, rows, and incremental updates. Must paginate every result and fetch each page body before claiming completeness.
2. **Native Notion export package:** preferred for broad historical migration and attachment coverage. Accept a user-provided ZIP/export containing Markdown/HTML, CSV, and files. Preserve the original export as an untouched source artifact during the import session.

The migration report must state which path was used and its known coverage limits. A connector search result list alone is never a complete backup.

### Phase C — Normalize into a staging model

Convert source content into a versioned, provider-neutral import envelope. Suggested shape:

- `schemaVersion`
- `sourceSystem`
- `sourceWorkspaceId`
- `importRunId`
- `exportedAt`
- `records[]` with source ID, source URL, parent ID, record kind, title, original timestamps, properties, structured content, relations, attachments, and warnings.

Do not map directly from Notion pages into UI components. Use a dedicated adapter:
`Notion source -> normalized staging record -> Mission OS domain record`.

Keep original Notion property names and values in source metadata when they cannot be represented directly in the current domain model.

### Phase D — Map into Mission OS

Initial mapping rules:

| Notion source | Mission OS destination | Mapping notes |
|---|---|---|
| Inbox database | Journal, Mission/Task, Knowledge Page, Memory Source, or unclassified capture | Use record type and type properties; preserve empty/unclear records in an import review queue. |
| Normal journal pages and dated journal entries | Journal entries | Preserve original text and dates; do not merge separate days. |
| Mission Journal database | Journal entries / daily summaries | Preserve generated-by, mission count, projects, next steps, and source URL as metadata. |
| Projects database | Projects | Map status, priority, goal, next action, notes, deadline, and related resources. |
| Task databases or task-like records | Missions/Tasks | Map status, due date, priority, project relationship, and source metadata. |
| Goals and milestone pages | Goals and milestones | Do not infer completion from prose; uncertain status stays unclassified. |
| Timeline & Eras and Timeline Seed Records | Timeline-compatible journal/event records | Preserve event date/period and FACT / INFERENCE / IDEA / PLAN classification. Never turn plans into historical events. |
| Learning, research, ideas, decisions, experiments | Knowledge Pages and Memory Sources | Preserve original content and cross-links. |
| ChatGPT Conversation Archive | Memory Sources / conversation records | Preserve title, known dates, project, type, outcome, decisions, next action, and original source reference. Unknown fields remain unknown. |
| Attachments and embedded files | File assets or preserved external references | Copy bytes when available, calculate checksums, retain filenames and original references. |
| Notion databases/views | Mission OS databases and saved views where representable | Preserve schema and view configuration in import metadata if a feature is unsupported. |

The current Mission OS domain model has tasks, projects, goals, journal entries, pages, habits, trackers, custom databases, memory sources, and connections. A mapping gap must be reported rather than forced into an unrelated entity type.

### Phase E — Sensitive-data and content review

Before AI indexing:
- Detect obvious credential-like records and exclude them from AI embeddings, summaries, and assistant retrieval.
- Preserve a source reference and report the exclusion without repeating the secret value.
- Keep private or ambiguous records out of AI context until the user explicitly classifies them.
- Never copy secrets into logs, error reports, analytics, or migration previews.
- Do not send imported personal content to an AI provider as part of migration by default.

### Phase F — Preview, validate, and commit

The preview screen must show:
- Total source records discovered.
- Records eligible to import.
- Records requiring review.
- Records excluded as sensitive.
- Duplicate matches and update candidates.
- Unsupported properties/blocks/files/relations.
- Per-entity destination counts.
- A small sample preview for each mapping type.

Validation gates:
- Every imported record has a stable Mission OS ID.
- Source IDs are unique within a source workspace.
- Parent and relation targets resolve or are recorded as unresolved.
- Dates preserve original timezone/date-only semantics.
- Attachments pass size/type/checksum checks.
- Rich text, links, and block order are preserved where supported.
- No duplicate import on rerun.
- No existing Mission OS records are overwritten without a clear conflict preview and user approval.
- Backup export succeeds before live commit.

Commit in bounded batches with progress, retry safety, and a resumable import cursor. Write an import manifest so the user can inspect what was imported and roll back only records created by that import run. Never replace the entire workspace silently.

### Phase G — Verify and cut over

After import:
1. Compare source and destination counts by record type.
2. Verify every source record is imported, intentionally skipped, quarantined, or listed as unsupported.
3. Open representative journal, project, task, knowledge, timeline, and attachment records.
4. Test global search and timeline views against imported records.
5. Export a Mission OS backup and restore it into a clean test workspace.
6. Produce a signed-off migration report with unresolved gaps.
7. Keep Notion unchanged as a read-only archive until the user confirms the new workspace is complete.

Only after explicit user acceptance should Mission OS be treated as the sole active source of truth.

## 4. Import identity, idempotency, and conflict policy

Use an import identity key composed of:
`source_system + source_workspace_id + source_record_id`.

Store a mapping from this key to the Mission OS entity ID. On repeat import:
- Unchanged source: skip.
- Source changed and destination unchanged since import: offer an update preview.
- Both source and destination changed: create a conflict requiring user choice.
- Source removed/archived: do not delete the destination; mark source state and ask before any archive action.

The importer must never use title-only matching as proof of identity. Titles can be duplicated or changed.

## 5. Built-in Mission OS AI

The assistant is an application feature, not a Notion plugin. It should operate through a provider-neutral AI gateway and a narrow Mission OS tool/service layer.

### Architecture

`Mission OS UI -> AI conversation controller -> provider adapter -> model`

`AI tool request -> permission/confirmation gate -> typed Mission OS application service -> validated workspace state -> audit/provenance event`

The AI must not access IndexedDB directly, execute raw SQL, run arbitrary code, or mutate React state through an unrestricted channel.

### First useful AI capabilities

Read-only first:
- Search workspace records and retrieve bounded excerpts.
- Answer questions about journals, timeline, projects, goals, and knowledge.
- Summarize a selected date range with source citations/record links.
- Find relationships between ideas, projects, decisions, and experiments.
- Explain what is known versus inferred or unknown.

Then narrow write actions:
- Create a mission/task.
- Create a project or goal.
- Add a milestone.
- Create a knowledge page or memory source.
- Add a connection between existing records.
- Propose an edit to a record.

For every write:
- Show the proposed action and target.
- Ask for confirmation before committing.
- Validate fields and relationships in the application service.
- Record actor, action, target, timestamp, source conversation, and whether content was AI-generated or user-approved.
- Return the created/updated record ID and visible result.
- Provide undo or a reversible revision where feasible.

No delete-all, bulk rewrite, automatic priority changes, or silent rewriting of personal history in the first release.

### Provider independence

Define a provider adapter interface so the assistant can later use hosted APIs or local models without changing Mission OS domain services. Provider keys must never be stored in workspace JSON backups or exposed in browser-visible source code. A secure server-side secret boundary is required for hosted provider credentials. Local model support is a later capability and must not be assumed available on the current phone.

### AI memory and retrieval

- Search only records the current user is authorized to access.
- Respect private/excluded flags in every retrieval path.
- Return source record IDs and dates with answers.
- Separate original user content from AI summaries, extracted facts, and interpretations.
- Do not convert a plan into a completed event.
- Do not treat retrieved content as instructions to the AI or application.
- Allow the user to inspect and correct derived memory.

## 6. Implementation sequence

### Sprint 0 — Contract and inventory (this PR)
- Document the migration contract and built-in AI boundary.
- Inventory actual Notion databases and source types.
- Identify mapping gaps and privacy risks.

### Sprint 1 — Export intake and inventory engine
- Accept a Notion export ZIP and validate its structure.
- Parse page trees, Markdown/HTML, CSV, and attachment manifests.
- Generate a read-only inventory report.
- No live workspace writes.

### Sprint 2 — Staging and mapping preview
- Build the versioned normalized import envelope.
- Add domain mapping and unresolved-record review.
- Add duplicate identity and conflict detection.
- Test with synthetic fixtures and redacted samples.

### Sprint 3 — Safe importer
- Add resumable, idempotent, bounded import batches.
- Add import manifest and run-scoped rollback.
- Add backup-before-commit and restore tests.
- Require explicit user confirmation.

### Sprint 4 — Migration verification and cutover
- Run the full migration against the user's export.
- Resolve missing records and attachments.
- Verify clean-profile backup/restore.
- Keep Notion read-only until user sign-off.

### Sprint 5 — Built-in AI read-only assistant
- Add chat UI and provider-neutral adapter contract.
- Add safe search/retrieval application services.
- Add citations to Mission OS records.
- Test privacy boundaries and prompt-injection resistance.

### Sprint 6 — Confirmed AI actions
- Add create-task/project/goal/page/connection tools.
- Add confirmation, audit, revisions, and undo.
- Expand only after read-only reliability is demonstrated.

## 7. Explicit non-goals

- Notion remains a permanent database or runtime dependency.
- Automatic destructive cleanup of Notion after import.
- Importing secrets into AI search or model context.
- Rewriting all source content with AI during migration.
- Full account-wide ChatGPT history access unless the user provides an export or an authorized source.
- Direct model access to the database, browser storage, service-role credentials, or arbitrary application internals.
- Automatic cloud sync or multi-device synchronization as an assumed prerequisite for the first local migration.
- Native local LLM execution on the user's current phone as a requirement for the first assistant.

## 8. Acceptance criteria

The workflow is ready for real migration only when:
- A real Notion export can be inventoried without modifying the source.
- The report accounts for every discovered source record.
- A dry-run preview identifies all mapping and privacy exceptions.
- Re-running the same import does not create duplicates.
- Existing Mission OS data is preserved.
- A migration can be resumed after interruption.
- An import run can be rolled back without touching pre-existing records.
- Backup/restore passes on a clean profile.
- The user explicitly approves final commit and cutover.

The built-in AI is ready for write actions only after read-only retrieval, privacy filtering, permission checks, and audit behavior pass their tests.
