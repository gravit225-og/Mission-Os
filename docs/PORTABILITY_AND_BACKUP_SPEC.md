# Portability, Backup, Import and Restore Specification

**Status:** Proposed V3 requirement  
**Parent:** MASTER_SPEC_V3.md

## 1. Goal

The owner can move a complete Mission OS workspace to another device or compatible tool without a cloud account, AI provider or original installation.

**Portability is not cloud sync.** Export creates a user-controlled package. Import restores it. Optional remote backup/sync is a separate feature with separate risks.

## 2. Two export products

### Complete Backup
A faithful Mission OS restore archive. Preserve canonical records and stable IDs; record types/schema versions; pages and structured blocks; database definitions/properties/views/values; relations/backlinks; journal/events/activity; tasks/projects/goals/milestones/habits/trackers; timestamps/timezones; safe settings; source records/provenance; attachments and original imported files; and supported archive/trash state.

Never include passwords, access tokens, API keys or signing secrets.

### Portable AI Export
A readable package for other tools/AI providers. Include a README, manifest, schema description, structured JSON records, Markdown page renderings, CSV database exports with relation metadata, selected source text and attachments, and integrity metadata where supported.

This is a convenience format, not a substitute for Complete Backup. Markdown/CSV may be lossy and must be labelled.

## 3. Proposed package layout

    mission-os-export/
      README.md
      manifest.json
      schema.json
      workspace.json
      records/
        pages.json
        journal.json
        tasks.json
        projects.json
        goals.json
        habits.json
        trackers.json
        databases.json
        source_items.json
        activity_events.json
        relationships.json
      pages/
      databases/
      sources/
      attachments/
      integrity.json

The final layout may vary, but must be documented, deterministic and versioned.

## 4. Manifest requirements

Include format identifier/version, app/export version, creation timestamp, workspace stable ID, export scope/filters, included record types/counts, attachment count/size, schema version, migration notes, integrity algorithm/hashes when available, complete-vs-selective flag and warnings about omitted/lossy data.

Do not expose private owner identifiers or device secrets unless required for restore.

## 5. Export modes

- Full workspace backup.
- Selected areas or projects.
- Selected databases.
- Date range.
- Selected record types.
- Selected sources and attachments.
- Portable AI export with optional redaction.

Before export, show what will be included, especially private journal/source content and attachments. Allow private categories to be excluded.

## 6. Import/restore workflow

1. Select archive/file.
2. Validate format, size and integrity.
3. Read manifest/schema without modifying local data.
4. Preview record counts, attachments, date range, source workspace, version and warnings.
5. Map legacy/unknown record types and schema versions.
6. Detect exact duplicates and likely conflicts.
7. Choose restore into an empty workspace or import as a separate batch where supported.
8. Show planned result.
9. Import through a recoverable transaction/staged batch.
10. Verify counts, attachment integrity and relationship integrity.
11. Present a completion report.

Failed import must not leave the workspace half-corrupted. Prefer staging and atomic commit, or maintain an import journal that supports rollback.

## 7. Identity and conflicts

- Preserve stable IDs for full restore.
- Re-importing the same backup must not silently duplicate records.
- Same ID with different content is a conflict, not an automatic overwrite.
- Never resolve conflicts solely by newest timestamp.
- Show field-level differences where practical.
- Preserve source IDs and provenance.
- For merge imports, use an explicit mapping table preserving original IDs.

## 8. Schema evolution

Every archive declares format/schema version. Migrations are explicit, deterministic and tested. Preserve unknown fields when safe. Unknown record types remain recoverable as raw data and are reported. Backward compatibility is claimed only after restore tests pass.

## 9. Attachments

Complete Backup includes original attachment bytes, filenames, media types, sizes and references. Prevent path traversal and unsafe extraction. Verify hashes after import. Report missing/corrupt/unsupported files. Markdown exports may reference attachments but do not replace originals.

## 10. Encryption and privacy

Never export credentials/tokens. Offer encrypted backup only when key management/recovery are properly designed. Explain that a lost password may make an encrypted archive unrecoverable. Use a maintained documented standard, not a proprietary format. Warn before creating an unencrypted archive containing private data.

## 11. Cloud sync distinction

V10 contains an optional Supabase cloud settings/sync module. V3 does not make it the default transfer mechanism.

For now, local persistence and explicit export/restore are required. Do not expand cloud sync before portability is proven. Audit whether the existing module should remain opt-in, be disabled by default or be removed after migration analysis. Do not delete it or existing user data without an approved migration plan.

Future sync requires a separate specification for encryption, conflicts, device identity, offline queues, retention, deletion propagation and recovery.

## 12. Required tests

- Export and restore into a clean profile.
- Compare record counts and stable IDs.
- Compare relations, backlinks and page block structure.
- Compare database schemas and property values.
- Verify included attachments by hash.
- Import same archive twice and verify duplicate handling.
- Import an older supported schema and verify migration.
- Simulate corruption and interrupted import.
- Verify secrets are absent.
- Verify selective export excludes excluded private records/files.
- Restore with network disabled and no AI provider.

## 13. Release gate

Complete Backup is not complete until an end-to-end restore drill passes on a separate clean installation/profile. A generated JSON file alone does not satisfy this requirement.
