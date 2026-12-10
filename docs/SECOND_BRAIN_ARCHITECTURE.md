# Second-Brain and Personal Memory Architecture

**Status:** Proposed V3 architecture  
**Parent:** MASTER_SPEC_V3.md

## 1. Core rule

**Preserve first. Interpret second. Commit only with clear provenance and appropriate approval.**

Mission OS must preserve what was captured, identify where it came from, and distinguish original material from user-authored records and machine-generated interpretations.

## 2. Five conceptual layers

1. **Sources:** conversations, files, web pages, voice transcripts, notes and learning sessions.
2. **Capture records:** snapshots of received material with source metadata.
3. **Canonical records:** owner-controlled pages, journal entries, ideas, decisions, learning logs, tasks, projects and events.
4. **Relationships:** explicit links between sources and canonical records.
5. **Retrieval/indexes:** search indexes, optional embeddings and derived summaries that can be rebuilt.

Indexes and AI summaries are derived data. They must never become the only copy.

## 3. Record families

### Source item
Represents captured material. Suggested fields: stable ID, source type, title, source URI or external ID when available, capture timestamp, content format, content or attachment reference, content hash for integrity/deduplication, import batch, privacy classification and retention state.

Preserve original content where permitted. If a source cannot be copied, store a user-visible reference and permitted metadata.

### Canonical knowledge record
An owner-maintained page, idea, concept, decision, learning log, research note or project note. It has a stable ID, type, title, content/typed fields, timestamps, tags, area/project links, provenance, privacy and archive state.

### Extraction candidate
A machine-proposed item that has not yet been approved. It includes source ID, candidate type, proposed fields, supporting excerpt/location, extractor/provider/model metadata, uncertainty explanation where meaningful, duplicate candidates, suggested links and review state (pending, accepted, edited or rejected).

Candidates must not appear as confirmed facts in normal knowledge views until accepted.

### Interpretation
An AI-generated summary, hypothesis or cross-record connection. It is labelled as interpretation, links to supporting records, records its creation/provider metadata when available, and can be refreshed or deleted without affecting source records.

## 4. Capture workflow

A. **Receive:** accept a user-selected payload through quick capture, paste/share, file import or supported connector.  
B. **Preserve:** create the source record before AI processing. Parsing failure must not erase it.  
C. **Describe:** record source type, identifier, capture time and import batch.  
D. **Classify:** optionally suggest topics, projects, dates and record types.  
E. **Extract:** propose explicit facts, concepts, ideas, decisions, tasks, questions, project updates and unresolved issues. Link candidates to evidence locations where practical.  
F. **Review:** show source context, proposed record, duplicate warnings and suggested links. Allow accept, edit, reject or defer.  
G. **Commit:** create canonical records with stable IDs and provenance. Never silently overwrite an existing record.  
H. **Retrieve:** search source and accepted records, clearly distinguishing their status.

Capture must work when AI is unavailable.

## 5. Duplicate detection

Use exact content hashes, source identifiers/URLs, normalized title/date/type matching, and optionally semantic similarity as a suggestion. Never merge records solely because AI labels them duplicates. Preserve source references after any approved merge.

## 6. Relationships

Initial relation types:
- derived_from
- supports
- contradicts
- related_to
- part_of
- documents
- depends_on
- follows_up
- applies_to_project
- learned_from

Relations are stable and exportable. AI-suggested relations remain pending or visibly unverified until approved.

## 7. Retrieval

### Initial release
- Full-text search across source titles/content and canonical records.
- Filters by source type, record type, project, tag and date.
- Results show provenance and open the original record.
- Related-record panels use explicit links.
- Search works locally without AI.

### Later intelligence layer
- Semantic retrieval and reranking.
- Evidence-grounded summaries across multiple records.
- Cross-project concept discovery.
- Repeated-question and unresolved-decision detection.

Generated answers link to supporting records, separate evidence from inference, state uncertainty/conflicts and never claim the workspace contains information that search did not find.

## 8. AI permissions

Default is no external AI access. When enabled, the owner chooses provider and scope. Read-only is default. Private-from-connector records are excluded. Permissions can be limited by project, area, type or selected records. Writes require narrow actions and explicit approval. External writes create audit events and provenance. Revocation prevents future access.

A provider adapter is not the canonical data store. Changing providers must not require rewriting records.

## 9. Privacy and retention

Capture is intentional and visible. Do not automatically ingest all conversations/files. Exclude secrets from extraction and exports. Define deletion behavior for source-derived records. Never expose private content through snippets, summaries, relation traversal or activity feeds.

## 10. MVP boundaries

Build manual quick capture and file/text import, source metadata/provenance, search across source and canonical records, and explicit links first. A human-reviewed extraction queue follows only after storage and backup are reliable.

Do not begin with autonomous ingestion, embeddings, agent swarms or graph UI.

## 11. Acceptance criteria

- Captured conversations survive restart and export/restore.
- Extracted records link to their source.
- AI failure does not lose source material.
- Candidates remain visibly unapproved until accepted.
- Rejection does not modify canonical data.
- Duplicate suggestions never silently merge records.
- Private records cannot be retrieved externally.
- AI interpretations are labelled and traceable.
