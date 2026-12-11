# V10 Data and Android Packaging Audit

**Reviewed ref:** \`v10/phase-1-foundation\`  
**Review type:** Static source/configuration review  
**Status:** Initial audit complete; runtime build and test execution not performed in this review  
**Purpose:** Establish a safe V10-to-V3 migration baseline and choose an Android packaging direction.

## 1. Executive findings

V10 is a real local-first React/Vite workspace foundation, not an empty mockup. It already has core life/work records, a flexible database feature, basic search, IndexedDB persistence, JSON export/restore, a PWA shell and optional manual Supabase transfer.

It is not yet a complete second brain or portable archive. There is no canonical source-memory model, provenance pipeline, event-based timeline, attachment archive, versioned workspace schema migration system or verified device-to-device restore drill.

The current frontend is a web app/PWA. The reviewed V10 package does not include Capacitor, an Android project or native build configuration.

## 2. V10 canonical data inventory

The main \`State\` type is declared in \`v10/src/App.tsx\`. The workspace is stored under key \`mission-os-v10-workspace\`.

| Collection / field | Current shape | Migration direction |
|---|---|---|
| \`tasks\` | id, title, notes, status, priority, due, projectId, created, optional completedAt | Preserve IDs and fields; formalize status/date validation; retain project reference |
| \`projects\` | id, name, description, status, color, created | Preserve IDs; add V3 metadata/provenance without rewriting old values |
| \`goals\` | id, title, description, targetDate, status, created, nested milestones | Preserve goal and milestone IDs; later decide whether milestones become canonical records with a compatibility migration |
| \`entries\` | id, title, content, type, date, tags | Map to journal/capture records; preserve original type/date/content and add provenance only when known |
| \`pages\` | id, title, content, updated, favorite, optional blocks, parentId, linkedPageIds | Preserve page IDs, blocks, parent and links; reconcile legacy content with block content carefully |
| \`habits\` | id, name, frequency, doneDates | Preserve historical check-in dates; don't infer missed days or cadence that isn't recorded |
| \`trackers\` | id, name, unit, target, entries(date,value) | Preserve values and dates; keep missing values distinct from zero |
| \`databases\` | id, name, description, properties, records, view, optional savedViews, created | Preserve database/property/record IDs and relation definitions; run graph integrity checks during migration |
| \`xp\` | number | Preserve as a legacy progress value; do not make it a source of truth for life history |

### Relationships already represented

- Task → project via \`projectId\`.
- Goal → nested milestone objects.
- Page → parent page via \`parentId\`.
- Page ↔ related pages via \`linkedPageIds\`.
- Custom database relation properties → another database and record IDs.
- Rollups → relation/property metadata.

These relationships are not yet a unified cross-record graph. Page links are page-to-page only; tasks/projects/learning/journal/source records do not share a general relation model.

### Not represented as first-class records

- Source/conversation imports and import batches.
- Provenance and evidence locations.
- AI extraction candidates or AI interpretations.
- Canonical activity events and a complete personal timeline.
- Attachments or binary file references in the workspace state.
- Per-record connector privacy settings.
- Focus-session records and durable review records.
- Cross-type relations between journal, learning, decisions, projects and tasks.

Do not fabricate historical events or source metadata while migrating. If the old data does not contain a date or source, preserve that absence.

## 3. Persistence audit

### Confirmed implementation

File: \`v10/src/lib/storage.ts\`

- IndexedDB database: \`mission-os-local\`.
- IndexedDB version: \`1\`.
- Object store: \`workspace\`.
- The app stores its workspace as one value under the workspace key.
- IndexedDB is the preferred persistence path.
- A best-effort localStorage mirror is written after successful IndexedDB saves.
- localStorage is used as a fallback when IndexedDB is unavailable or fails.
- Legacy localStorage data is copied into IndexedDB without deleting the old copy.
- Writes are serialized through a promise queue to reduce stale-write races.

### Risks and gaps

1. There is no explicit workspace schema version in the persisted state and no formal sequence of data migrations.
2. The IndexedDB database version is fixed at 1; object-store upgrade logic exists, but application-level schema evolution is not defined.
3. A broad IndexedDB catch falls back to localStorage. The UI should clearly distinguish a true fallback from a successful durable IndexedDB save.
4. The legacy \`load()\` helper catches JSON parsing errors and returns an empty state. Corrupt local data should instead trigger a visible recovery path and must not be silently treated as a clean workspace.
5. The entire workspace is one persistence value. Large attachments and granular record updates are not supported by the current model.
6. No attachment store or file-byte export path was found in the reviewed workspace model.

**Migration safeguard:** create a verified backup before changing storage keys, object-store structure, normalization or schema versions. Keep a recoverable copy of the original payload until migration verification passes.

## 4. Backup and restore audit

Files: \`v10/src/lib/backup.ts\`, \`v10/src/App.tsx\`

### Confirmed behavior

- Export serializes the current \`data\` state into a JSON file.
- Envelope: \`format: mission-os-backup\`, \`version: 1\`, \`exportedAt\`, and \`data\`.
- Current state includes tasks, projects, goals, entries, pages, habits, trackers, databases and XP.
- Import parses JSON and calls \`extractBackupPayload\`.
- The validator rejects non-object envelopes, unsupported declared formats/versions, non-array known collections and missing required \`tasks\` or \`pages\`.
- Import asks for confirmation and then replaces the current in-memory workspace.
- Missing optional collections are defaulted during normalization.
- Pages and database records/properties receive some legacy defaults during restore.

### Gaps and data-loss risks

- This is a JSON backup, not a portable archive with manifest, schema description, attachment bytes or integrity hashes.
- There is no selective export or redaction preview.
- There is no staged transaction, import batch, rollback or field-level conflict preview.
- Individual task/page/database record shapes are not comprehensively validated.
- \`validateDatabaseGraph\` exists in \`v10/src/lib/database.ts\`, but the reviewed App import path does not invoke it before replacing state.
- The validator permits unknown top-level payload properties, but the App restore normalization reconstructs the known \`State\` fields. Unknown fields are therefore not preserved through this UI restore path.
- A restore replaces current data; it does not merge.
- No attachment bytes are included because attachments are not represented in the reviewed State model.
- The JSON export/import path has unit coverage for envelope validation, but a full UI-level clean-profile restore was not verified here.

**Required next step:** expand backup/restore before introducing new data types. Build a representative fixture containing every collection and relation, then prove export → clean restore → structural comparison.

## 5. Search and knowledge audit

- Search is local and lexical, not semantic.
- Search currently covers task titles, project names, journal title/content, page title/content/blocks and custom database property values.
- It does not comprehensively search task notes, project descriptions, goals, habits, tracker history, source records or activity events.
- Knowledge pages support structured blocks, parent pages, favorites and links to other pages.
- Journal entries have a flexible \`type\` string but no dedicated learning/decision/source schema.
- No evidence-grounded AI retrieval or extraction pipeline was found in the reviewed V10 files.

**Migration direction:** preserve exact search as the dependable baseline, broaden coverage across canonical records, then add optional semantic retrieval as a replaceable layer.

## 6. Timeline and provenance audit

The reviewed V10 state has no canonical activity-event collection. Some entities have timestamps (\`created\`, \`updated\`, \`date\`, \`completedAt\`), but these do not form a complete history of edits, state changes or project activity.

The V3 timeline must therefore be built prospectively from new activity events plus existing canonical records. Do not pretend V10 can reconstruct events that were never stored.

No source-item, source-URI, evidence-span, import-batch or AI-processing provenance fields were found in the current State types.

## 7. Custom database integrity

File: \`v10/src/lib/database.ts\`

The code includes:
- Rollup calculation for count, sum and average.
- Validation for duplicate database/property/record IDs.
- Validation for missing relation databases/properties, invalid rollup targets and dangling relation record IDs.

Unit tests cover these helpers and a JSON round-trip fixture. However, the restore UI does not currently call the graph validator before accepting imported databases. Add validation to import preview and post-migration verification.

## 8. Cloud transfer audit

Files: \`v10/src/components/CloudSettings.tsx\`, \`v10/src/lib/supabase.ts\`, \`v10/supabase/migrations/*\`, \`v10/.env.example\`

- Supabase support is conditional on \`VITE_SUPABASE_URL\` and \`VITE_SUPABASE_ANON_KEY\`.
- The checked-in environment file contains placeholders, not live credentials.
- The SQL migration creates a per-user JSONB workspace row with row-level security policies.
- Upload/download are manual.
- Upload checks the acknowledged remote timestamp and uses a compare-and-swap update filter to block stale writes.
- Realtime signals remote changes; it does not silently replace local data.
- The README explicitly says this is not bidirectional merging and does not provide end-to-end encryption.

This is optional cloud transfer/sync code, not the required local export/import mechanism. Keep it unchanged during the audit. Any later decision to disable, retain opt-in or remove it must include a data-preservation plan.

## 9. PWA and Android readiness

### Existing web/PWA foundation

- React 18, TypeScript and Vite.
- Vite base path is \`./\`, which is useful for subpath hosting and embedded web builds.
- Web manifest, SVG icons and service worker exist.
- Service worker caches the app shell and same-origin static assets for offline navigation.
- IndexedDB stores user records separately from the service-worker cache.
- CSS includes responsive mobile layout rules.
- Google Fonts are loaded from an external URL and may fall back to system fonts offline.

### Android packaging status

- No Capacitor dependency was found in \`v10/package.json\`.
- No Android project/build files were found in the reviewed V10 paths.
- No native device plugin layer was found.
- The app uses browser APIs including localStorage, IndexedDB, Blob, URL, window and document.

V10 is therefore PWA-ready, but an APK build has not been established.

### Route A: Capacitor wrapper (recommended first APK)

Capacitor is designed to be added to an existing modern JavaScript app with a package.json, a built web-assets directory and a root index.html. It can package the existing built Vite app inside an Android WebView while preserving the current React UI and most existing code. It is the lowest-rewrite path for an early personal APK. See the [official Capacitor installation guide](https://capacitorjs.com/docs/getting-started) and [Android guide](https://capacitorjs.com/docs/android).

Before shipping, verify:
- IndexedDB persistence across app restarts and app upgrades on the target Android WebView.
- Export/download and restore through Android file-picker/share flows.
- Safe app-back navigation and keyboard behavior.
- Offline launch and service-worker behavior inside the packaged app.
- App icon, splash screen, status/navigation bars and orientation.
- Backup/restore on a second installation.
- Android build reproducibility and signing-key handling.

Capacitor packaging does not magically make the UI native. It is a practical first delivery route, not the final native architecture.

### Route B: Newly native rebuild (not a direct converter)

Newly (formerly Natively) builds React Native/Expo applications and provides APK builds. Its official FAQ says it generates a React Native/Expo codebase; its website-to-APK guidance says it does not import or wrap an existing website. Therefore it should be treated as a native rebuild using Mission OS as the product/specification reference, not as a one-click conversion of this Vite repository.

That rebuild would need to port:
- The screen/component layer from React DOM to React Native components.
- Browser persistence to an appropriate native/local storage strategy.
- File export/import and attachment handling.
- Navigation, dialogs, keyboard, accessibility and Android back behavior.
- Offline caching and any web-specific assumptions.

Newly advertises source export and GitHub connection, which helps retain code ownership, but it is a separate codebase until deliberately synchronized. Check current pricing and import capabilities before paying or connecting a production repository.

Official references:
- [Newly FAQ](https://newly.app/faq)
- [Newly website-to-APK guidance](https://newly.app/website-to-apk)
- [Newly APK builder](https://newly.app/apk-builder)

### Recommendation

Keep V10 as the source of truth while we first prove backup/restore. For the first installable Android build, prefer a Capacitor wrapper because it preserves the current application and avoids rewriting every screen. Keep the PWA available. Evaluate a separate Newly/React Native rebuild only if we later decide native UI and deeper device integration justify the porting cost.

Do not pay for a rebuild or replace the current GitHub codebase as part of this audit.

## 10. Test inventory and verification limits

Confirmed V10 test files:
- \`v10/tests/storage.test.ts\`: localStorage migration, IndexedDB preference, round-trip persistence and fallback.
- \`v10/tests/backup.test.ts\`: backup envelope validation, legacy shape, invalid format/version/collections and non-mutation.
- \`v10/tests/database.test.ts\`: rollups, graph integrity, dangling relations and a JSON export/restore fixture.

Configuration:
- \`npm test\` runs Vitest.
- Vitest uses jsdom and includes \`tests/**/*.test.ts\`.
- \`npm run build\` runs TypeScript project build then Vite.
- \`npm run test:e2e\` invokes Playwright.

This review inspected source/configuration only. It did not run npm install, the TypeScript build, Vitest, Playwright, Android Gradle or a device test. No green build/test result is claimed.

## 11. V10 → V3 migration matrix

| V10 source | Preserve | V3 transformation | Risk / validation |
|---|---|---|---|
| tasks | IDs, text, status, priority, due, projectId, timestamps | Canonical task + future activity events | Validate project references and date semantics |
| projects | IDs, descriptions, status, color, created | Canonical project with linked tasks/pages/decisions | Preserve unknown status values during migration |
| goals + milestones | Goal IDs, milestone IDs, text, done state | Goal and possibly canonical milestone records | Preserve nested structure until migration is tested |
| entries | IDs, content, type, date, tags | Journal/capture records with provenance marked unknown unless supplied | Do not infer source or author metadata |
| pages | IDs, title, content, blocks, parent, links, favorite | Knowledge pages and explicit page relations | Resolve dangling/cyclic parent/link references; retain legacy content |
| habits | IDs, cadence string, all doneDates | Habit definitions + historical check-ins | Preserve all dates; don't invent skipped days |
| trackers | IDs, units, targets, dated values | Tracker definitions + metric entries | Preserve units and date/value pairs exactly |
| databases | Database/property/record IDs, values, saved views, relation metadata | Structured databases + relation graph | Run graph validator; report dangling IDs |
| XP | Numeric value | Legacy progress metadata | Preserve without treating it as historical truth |
| localStorage / IndexedDB | Original raw payload and storage key | Versioned migration input | Backup first; verify source/destination counts and hashes |
| Supabase payload | Remote JSON workspace if configured | Optional legacy cloud source | User-controlled export/review before any replacement |

### Unknown and future fields

Migration code must preserve unrecognized fields in a recoverable legacy envelope until classified. It must not silently drop fields while normalizing records. Every migration should record source schema, target schema, timestamp, item counts, warnings and rollback information.

## 12. Prioritized remediation

### P0: protect existing data
1. Create a real backup fixture from every V10 collection.
2. Add a corruption/recovery state instead of silently loading an empty workspace after parse failure.
3. Add a versioned workspace schema and explicit migration registry.
4. Validate record shapes and database relations before restore.
5. Test export/restore in a clean profile and compare IDs, values and relations.

### P1: establish the V3 data model
1. Extract domain types from the large \`App.tsx\` into stable modules.
2. Add canonical relationships and activity-event types.
3. Add source-item/provenance records and import batches.
4. Define privacy metadata and connector filtering before adding external AI.

### P2: improve retrieval and capture
1. Expand exact search across all canonical record families.
2. Add one-step capture for text and files.
3. Add source-aware import and provenance display.
4. Add reviewed extraction candidates only after P0 and P1.

### P3: Android packaging
1. Preserve and test the PWA.
2. Add Capacitor in an isolated branch after backup/restore tests.
3. Verify WebView persistence and file transfer on a physical Android device.
4. Build APK in reproducible CI and document signing/upgrade behavior.
5. Consider native React Native migration separately if product needs justify it.

## 13. Audit conclusion

V10 should be evolved, not discarded. The most urgent engineering work is not AI or native UI: it is protecting existing records and making backup/restore trustworthy. Once that safety rail exists, Mission OS can gain provenance, a real timeline, cross-record knowledge links and a reliable Android delivery path without losing its current foundation.
