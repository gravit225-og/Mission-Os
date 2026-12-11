# Phase 0: V10 Data and Persistence Audit

**Reviewed ref:** \`v10/phase-1-foundation\`  
**Audit status:** Source inspection complete for the paths listed below; runtime build and test execution not performed in this audit.  
**Purpose:** Establish a safe V10 baseline before V3 data-model or storage changes.

## 1. Executive summary

V10 has a useful local-first foundation. It stores the complete workspace as one application state object, persists that object primarily in IndexedDB, keeps a best-effort localStorage mirror, supports JSON export/restore, and includes an optional manually operated Supabase transfer panel.

The current workspace contains eight main collections plus XP. It does **not** yet have first-class source-capture records, activity-event records, attachment records, or a separate provenance/AI-extraction model. The current journal and page system is useful but is not yet the full Memory OS described in V3.

The most important safety conclusion is that the existing backup is a JSON snapshot of the current V10 state, not yet the V3 complete portable archive. Before changing storage, preserve and round-trip representative V10 data, especially custom database relations and page blocks.

## 2. Reviewed source paths

- \`v10/package.json\`
- \`v10/src/App.tsx\`
- \`v10/src/lib/storage.ts\`
- \`v10/src/lib/backup.ts\`
- \`v10/src/lib/database.ts\`
- \`v10/src/lib/supabase.ts\`
- \`v10/src/components/CloudSettings.tsx\`
- \`v10/src/styles.css\`
- \`v10/vite.config.ts\`
- \`v10/tsconfig.json\`
- \`v10/index.html\`
- \`v10/public/manifest.webmanifest\`
- \`v10/public/sw.js\`
- \`v10/tests/storage.test.ts\`
- \`v10/tests/backup.test.ts\`
- \`v10/tests/database.test.ts\`
- \`v10/vitest.config.ts\`
- \`v10/playwright.config.ts\`

This is a source-level audit of the reviewed branch, not a live inspection of the owner's personal workspace data.

## 3. V10 collection inventory and V3 mapping

| V10 collection | Fields / nested data observed | Current role | V3 treatment |
|---|---|---|---|
| \`tasks\` | id, title, notes, status, priority, due, projectId, created, completedAt | Missions/tasks | Preserve IDs and fields; add schema version, provenance and event history through migration |
| \`projects\` | id, name, description, status, color, created | Project records | Preserve; later add links to goals, pages, decisions, learning and sources |
| \`goals\` | id, title, description, targetDate, status, created, nested milestones | Goals and milestones | Preserve nested milestone IDs; consider first-class milestone records only through explicit migration |
| \`entries\` | id, title, content, type, date, tags | Journal, notes, ideas, learning, decisions, reflections, events, project updates | Preserve original content and IDs; enrich typed fields and provenance without silently rewriting history |
| \`pages\` | id, title, content, updated, favorite, blocks, parentId, linkedPageIds | Knowledge pages and page links | Preserve block order/types, parent links and related-page links; later add source and project relations |
| \`habits\` | id, name, frequency, doneDates[] | Habit definitions and check-in history | Preserve all dates; migrate to typed cadence/log model only with tests |
| \`trackers\` | id, name, unit, target, entries[{date,value}] | Custom measurements | Preserve historical entries and values; later support richer typed metrics |
| \`databases\` | id, name, description, properties[], records[], view, savedViews[], created | Flexible user databases | Preserve database/property/record IDs, typed values, relation and rollup configuration, saved views |
| \`xp\` | numeric total | Progress indicator | Preserve as optional progress metadata; never make it a dependency for core data |

The top-level \`State\` type in \`App.tsx\` is exactly these eight collections plus \`xp\`. No top-level \`sourceItems\`, \`activityEvents\`, \`attachments\`, or \`extractionCandidates\` fields were found in the reviewed app state.

### Database nested structures

- Property types: text, number, date, select, checkbox, relation and rollup.
- Relation properties store target database IDs.
- Relation values store arrays of target record IDs.
- Rollups store relation-property IDs, aggregate type and target property ID.
- Records store values keyed by property ID.
- Saved views include name, filter, sort property/direction and table/board mode.

These IDs are important. A migration that regenerates them would break relations and rollups.

## 4. Persistence path

### Primary store

\`storage.ts\` uses IndexedDB:
- Database: \`mission-os-local\`
- Database version: 1
- Object store: \`workspace\`
- App key: \`mission-os-v10-workspace\`

The complete workspace is stored as one value under the app key, rather than as one IndexedDB row per task/page/etc.

### Legacy and recovery behavior

- App startup calls \`loadWorkspace(KEY, load)\`.
- If IndexedDB has the workspace, it wins.
- If the IndexedDB key is absent, \`load()\` reads the localStorage key and the result is copied into IndexedDB.
- The localStorage copy is intentionally not deleted during migration.
- Successful IndexedDB saves also attempt a best-effort localStorage mirror.
- If IndexedDB saving fails, code attempts to remove a stale IndexedDB value and save the latest state to localStorage.
- Writes are serialized through a promise queue.

### Risks and follow-up

1. A malformed localStorage JSON value is silently converted to an empty state by \`load()\`. The raw localStorage value is not deleted, but the app does not surface a recovery warning.
2. If both IndexedDB and localStorage are unavailable/full, saving fails and the UI reports a storage error. Export should be encouraged before storage migration.
3. The state is one snapshot. There is no record-level transaction/event log.
4. Storage tests exercise the generic storage helper with a test key; they do not prove a full real-device migration of an actual Mission OS profile.
5. IndexedDB behavior inside a future Capacitor Android WebView must be tested on-device. Browser storage is app-container data and should not be treated as a substitute for an exported backup.

## 5. Backup and restore audit

### Current export

\`App.tsx\` serializes:

- format: \`mission-os-backup\`
- version: \`1\`
- exportedAt timestamp
- data: complete current \`State\` object

This includes tasks, projects, goals, entries, pages, habits, trackers, databases and XP.

### Current validation

\`backup.ts\`:
- checks the envelope is an object;
- rejects an unrecognized format when \`format\` is present;
- rejects versions other than 1 when version is present;
- checks known optional collections are arrays;
- requires \`tasks\` and \`pages\`;
- returns the payload without mutating it.

It does not validate every nested record, uniqueness of IDs, database relation integrity, attachment bytes, provenance, or unknown-field compatibility.

### Current restore

The app:
- parses the selected JSON file;
- normalizes missing collections to empty arrays;
- repairs missing page block arrays from legacy page content;
- normalizes some database arrays/properties;
- preserves finite numeric XP or defaults it to zero;
- asks for confirmation;
- replaces the current in-memory workspace.

Restore is replacement, not a merge/import. There is no preview, staged transaction, rollback batch, field-level conflict view, schema migration registry or post-restore integrity report.

### Important limitations

- No attachment/file-byte collection is present in the reviewed state.
- No manifest, schema document, checksum list or archive container.
- No selective export.
- No portable AI export.
- No round-trip test covering every collection and every nested structure was found in the reviewed test files.
- Export is useful as a basic safety copy, but it does not yet satisfy the V3 Complete Backup release gate.

## 6. Custom database integrity

\`database.ts\` contains \`calculateRollup\` and \`validateDatabaseGraph\`. The latter detects duplicate database/property/record IDs, missing relation targets/properties, invalid rollup targets and dangling relation record IDs.

The reviewed App import path does not call \`validateDatabaseGraph\` before replacing workspace state. The tests validate the helper and a representative JSON round-trip, but helper existence alone does not prove all imported workspaces are checked.

**Migration requirement:** validate the graph before and after restore; preserve every database, property and record ID; report dangling relations without silently deleting them.

## 7. Current product surfaces

- Mission Control dashboard.
- Missions/tasks.
- Projects.
- Goals with nested milestones.
- Calendar, currently driven by task due dates.
- Journal, with typed entries.
- Knowledge pages with blocks, parent pages and related-page links.
- Trackers and habits.
- Reviews with basic factual counts.
- Flexible databases with CSV import/export.
- Settings and data with JSON export/restore, local storage status and clear-data action.
- Optional CloudSettings panel.

The Journal view is the current closest thing to a timeline, but it displays journal entries. Calendar displays dated tasks. A unified activity timeline across task completion, habit logs, project changes, goals, events and measurements is not implemented in the reviewed app.

Search currently includes task titles, project names, journal title/content, page title/content/blocks and custom database record property values. It does not search every field/collection: goals, habits, trackers, source records and activity events are not included.

## 8. Supabase / cloud path

The Supabase client is enabled only when \`VITE_SUPABASE_URL\` and \`VITE_SUPABASE_ANON_KEY\` are present.

The reviewed CloudSettings component supports:
- email/password sign-in and sign-up;
- manual upload of the current workspace;
- manual download that replaces local state after confirmation;
- remote-change notifications through Realtime;
- compare-and-swap timestamp checks to block some concurrent overwrites;
- sign-out.

It is not automatic multi-device merging or continuous sync. The component itself warns that it does not provide end-to-end encryption and recommends keeping JSON backups. The app displays local-only mode when Supabase is not configured.

**V3 direction:** do not expand this path as the device-transfer solution. Do not delete it during Phase 0. After backup/restore is reliable, decide whether the existing cloud module remains opt-in, is disabled by default or is removed in a separate approved change.

## 9. PWA and Android packaging readiness

The reviewed V10 app is a React 18 + TypeScript + Vite app. Vite builds to its standard static output and uses relative base \`./\`. It already has:
- web app manifest;
- standalone display mode;
- app icons;
- service worker and app-shell caching;
- mobile CSS breakpoints at 1100px, 760px, 700px, 600px and 390px.

No Capacitor dependency, Capacitor config or Android project was found in the reviewed paths.

This is a strong candidate for a Capacitor wrapper because the existing web build can be reused. Android-specific work is still required: native project setup, app identity/icon/splash, safe-area and keyboard checks, back-button behavior, file import/export behavior, storage persistence tests and signed APK build.

The service worker and remote Google Fonts should be tested in the Android WebView. Do not assume PWA behavior and Capacitor behavior are identical.

## 10. Existing test coverage found

### \`storage.test.ts\`
Tests legacy localStorage-to-IndexedDB migration without deleting the legacy copy, IndexedDB precedence, round-trip save/recovery mirror and localStorage fallback.

### \`backup.test.ts\`
Tests V1 envelope, legacy raw shape, invalid envelopes, wrong format/version, invalid collection type, required tasks/pages and non-mutation.

### \`database.test.ts\`
Tests rollups, missing configuration, numeric behavior, relation graph issues, dangling relations, duplicate IDs, healthy graph and a representative relation/rollup JSON round-trip.

### Gaps

- No full App startup/restore integration test was verified.
- No complete backup round-trip across every State field was verified.
- No attachment tests.
- No source/provenance tests.
- No unified timeline tests.
- No Android/Capacitor device tests.
- Test suite has not been executed as part of this source audit.

## 11. V10 → V3 migration matrix

| Area | Preserve | Transform/add | Risk / required test |
|---|---|---|---|
| Tasks | IDs, all task fields, completedAt | Add provenance and activity events | Verify completed timestamps and project links |
| Projects | IDs, status, description, color, created | Link to goals/pages/sources | Verify all task projectId references |
| Goals | IDs, target date, status, nested milestone IDs | Optional first-class milestone relation | Verify no milestone loss |
| Journal entries | IDs, original title/content/type/date/tags | Add typed learning/decision/event fields and provenance | Keep original body/date unchanged |
| Pages | IDs, title, blocks, block order/types, content, favorites, parent/links | Add source/project relations | Verify block text and all links |
| Habits | IDs, frequency, every doneDate | Add explicit cadence/log model | Compare date sets exactly |
| Trackers | IDs, units, targets, every entry | Add metric definition/value types | Compare numeric values and dates |
| Databases | Database/property/record IDs, values, relation/rollup config, views | Add schema version and integrity metadata | Run graph validation before/after |
| XP | Current numeric value | Keep optional/non-core | Verify value preserved |
| Local storage | Existing IndexedDB DB/store/key and localStorage mirror | Versioned migrations and recovery UI | Test old profile, malformed data and interrupted migration |
| JSON backup | Current V1 read compatibility | V3 versioned archive and migration reader | V1 fixture restore to V3, then V3 export/restore |
| Supabase | Existing code and user-controlled remote payload | Separate opt-in decision | No destructive changes until remote payload handling is understood |

## 12. Prioritized risks

**P0: protect existing data**
1. Capture representative V10 fixtures for all collections and nested relations.
2. Test export → clean restore → structural comparison.
3. Test IndexedDB and localStorage recovery paths.
4. Preserve V1 backup compatibility in future readers.

**P1: correctness and integrity**
5. Validate custom database relations/rollups during restore.
6. Surface malformed localStorage instead of silently showing an empty workspace.
7. Add explicit restore preview and post-restore report.
8. Verify page links, nested pages and milestones survive.

**P2: V3 capability**
9. Add canonical source records and provenance.
10. Add activity events and derived timeline.
11. Add search coverage for all relevant record families.
12. Add attachment-aware Complete Backup.

## 13. Recommended next implementation slice

Do not rewrite storage yet. First create a representative V10 fixture and a test-only round-trip harness covering all eight collections, XP, nested milestones, page blocks/links, tracker history, database relations/rollups and saved views.

Then implement the V1 backup reader compatibility test. Only after that should we define the V3 archive writer and migration.

## 14. Audit limitations

This document is based on source inspection of the reviewed ref. It does not claim that:
- the current branch builds successfully;
- the test suite passes;
- the app has been installed on an Android device;
- a real owner workspace has been exported or inspected;
- Supabase is configured or contains a remote workspace;
- a complete file-tree scan or runtime performance/security audit has been completed.

Those require separate verification steps.
