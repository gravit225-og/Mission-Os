# Mission OS V1: December 31 Build Plan

**Status:** Sprint plan and codebase audit  
**Target:** A dependable, genuinely usable personal V1 by December 31, 2026  
**Planning window:** December 19–31, 2026  
**Base audited:** `feature/storage-integrity-audit` at `932610b4ba9b47a4390fc7bd82f7be569aff0109`


## Progress snapshot: December 24, 2026

The sprint has moved beyond the original schedule in several integration areas. This snapshot records implementation evidence, not a release declaration.

### Completed or implemented
- Repository/codebase audit and shared domain types.
- Unified Quick Capture for journal notes, ideas, learning, life events, missions, knowledge pages and source material.
- Life Timeline projection, search, filters and direct record navigation.
- First-class Memory source records with source type, reference URL, capture date, notes and tags.
- Explicit cross-pillar connections between missions, projects, goals, journal entries, knowledge pages and sources.
- Dedicated project, goal and knowledge record workspaces.
- Keyboard-accessible global search navigation.
- JSON backup/restore coverage for sources and relationships, including a clean-browser restore drill.
- Offline app-shell and local capture browser coverage.
- Storage validation, IndexedDB mirror recovery and guided backup restoration.
- Dependency remediation: Vitest and jsdom upgraded; the latest completed dependency audit reported zero vulnerabilities.
- Local-calendar date helper added to avoid UTC date-key drift for daily records; focused unit tests added. Latest full browser CI is still running for this change.

### Remaining before V1 release candidate
- Confirm the latest local-date commit passes all unit, build and desktop/mobile browser workflows.
- Complete a real-device Android smoke test for capture, navigation, search and backup/restore. Browser emulation is useful but is not a substitute for checking the actual phone.
- Resolve dependency reproducibility: `v10/package-lock.json` is not yet committed. Do not claim deterministic installs until this is addressed.
- Review the full V1 acceptance checklist against actual persisted workflows, especially task/project/goal relationships and editing/deletion edge cases.
- Run one final clean-profile backup/restore and offline smoke test on the release candidate.
- Freeze feature additions by December 30; prioritize data integrity, recovery and mobile blockers over polish.

**Current release status:** PR #8 remains a draft and is unmerged. A green CI run does not itself authorize merging or mean the product is released.

---
## 1. Executive assessment

Mission OS is not starting from zero. The V10 application already contains substantial working product surface:

- Mission Control dashboard
- Missions/tasks, projects, goals and milestones
- Calendar
- Journal / quick capture
- Knowledge pages with block content, page hierarchy and page links
- Habits and trackers
- Reviews / activity metrics
- Custom databases with properties, table/board views, relations, rollups, saved views and CSV import/export
- Global search across several record types
- JSON workspace backup/restore
- IndexedDB-first local persistence, localStorage fallback, PWA app shell
- Optional Supabase authentication and manual review-before-replace cloud transfer

Phase 0.5 protection work is currently represented by open PRs #3 and #4. Their latest reported CI passed (39 unit tests, 20 browser E2E tests, TypeScript/build and both workflows). They are not merged.

**The main gap is not a lack of screens. It is that the current application is still a collection of useful modules over one flat workspace object, rather than the complete connected Life / Execution / Knowledge / Memory system in the product vision.**

## 2. Current capability audit

| Vision pillar | Existing foundation | Main V1 gap |
|---|---|---|
| Life OS | Journal entries, habits, trackers, calendar, reviews | Canonical timeline/activity history, richer event capture, consistent date/time model |
| Execution OS | Tasks, projects, goals, milestones, dashboard | Daily priorities/Main Mission semantics, robust relationships and unified activity history |
| Knowledge OS | Pages, blocks, favorites, hierarchy, links, custom databases, search | Source records, citations/provenance, links to real project/life entities, better retrieval |
| Memory OS | Searchable content exists in journal/pages/databases | No dedicated captured-source model, conversation/session ingestion, provenance lifecycle or memory retrieval layer |

### Confirmed architectural constraints

- Workspace types and much of the application logic live in a large `v10/src/App.tsx`; core entities are not yet organized as a shared domain model.
- Current workspace state is a flat object containing tasks, projects, goals, entries, pages, habits, trackers, databases and XP.
- Journal entries and knowledge pages are separate collections with limited cross-linking.
- There is no canonical activity-event collection or first-class memory/source collection.
- Existing search covers tasks, projects, journal entries, pages and custom database records, but not a general relationship/provenance graph.
- Current storage recovery is deliberately conservative. It preserves rejected data rather than silently repairing or overwriting it.
- Dependency installation has reported six npm audit findings, including three critical. No force-upgrade should be attempted without reviewing advisories and compatibility.
- The repository does not currently commit `v10/package-lock.json`, so dependency resolution is not fully reproducible.
- The README warns that local browser storage is not a secure vault. Do not treat this prototype as a safe place for highly sensitive information.
- The current frontend is a React/Vite PWA. There is no native Android/Capacitor package in the audited tree.

## 3. V1 definition of done

V1 is a first usable release, not the full long-term vision. It must satisfy these user journeys:

1. **Capture:** Create a note, idea, journal entry, task, event or learning record quickly from a single capture entry point.
2. **Organize:** Assign a type, tags and optional project/goal links without requiring classification at capture time.
3. **Execute:** Create a project, goal, milestone and task; link them; mark progress and see it reflected in the dashboard.
4. **Remember:** Save a source/reference with title, source type, origin, date captured, summary/notes and links to related pages/projects.
5. **Connect:** Navigate between a memory/source, knowledge page, project and relevant journal/timeline event.
6. **Retrieve:** Search across all V1 record types and open the exact matching record.
7. **Review life:** See a chronological timeline assembled from actual dated records/events without fabricating missing history.
8. **Protect data:** Export a complete backup, restore it into a clean browser profile, and verify the restored records and relationships.
9. **Use on Android:** Complete core capture, project, journal, search and backup workflows at narrow mobile widths.
10. **Offline resilience:** Previously loaded app shell and local capture continue to work offline; status and failure states are visible.

### Explicitly out of scope for V1

- Autonomous AI agents or automatic interpretation of personal history
- Automatic ingestion of all ChatGPT conversations
- Background cloud sync or conflict-free multi-device merging
- Native Android rebuild / APK requirement
- Social feeds, leaderboards or public profiles
- Complex automation engine
- Full graph visualization
- Automatic destructive storage repair

AI can be added later as an optional assistant over explicit, user-approved data. It must not become the source of truth.

## 4. Build sequence

### December 19: Complete repository and release audit
- Review PRs #2, #3 and #4, their bases and dependency order.
- Run/inspect the latest CI status and identify any stale checks.
- Inventory every screen, action, state field and test.
- Review npm advisories individually and decide safe remediation.
- Produce a known-good baseline and a short prioritized issue list.

**Exit:** We know which code is safe to build on and have no ambiguous release baseline.

### December 20–21: Shared domain model and capture foundation
- Extract domain types from `App.tsx` into focused modules without changing behavior.
- Define stable IDs, created/updated/occurred timestamps, optional tags and relationship conventions.
- Add a lightweight unified capture flow for existing record types.
- Add draft protection and validate local-date/time handling.
- Keep legacy workspace data readable through explicit migration.

**Exit:** Existing data remains compatible and capture can create the core V1 record types.

### December 22–23: Life OS and timeline
- Define a canonical event/timeline projection from journal entries, task changes, milestones, habit logs and captured events.
- Preserve the distinction between when something happened and when it was recorded.
- Add chronological filtering and open-record navigation.
- Do not synthesize or rewrite historical events.

**Exit:** A useful timeline displays actual records with stable links to their source records.

### December 24–25: Execution OS connections
- Link tasks to projects and goals consistently.
- Add daily priorities / explicit Main Mission selection if the existing dashboard does not already provide them.
- Ensure milestone completion and task changes are reflected in project/goal views.
- Add safe edit/delete/empty states and relationship validation.

**Exit:** A complete goal → project → milestone → task workflow works and persists.

### December 26–27: Knowledge OS and Memory V1
- Add first-class source/memory records with provenance fields: source type, origin/reference, captured time, occurred/published time when known, notes/summary, tags and linked entity IDs.
- Add links from sources to knowledge pages, projects, journal entries and goals.
- Extend global search to source/memory records.
- Keep capture manual and user-controlled; no automatic conversation scraping.

**Exit:** The user can save a useful source, connect it to work, and retrieve it later with its origin intact.

### December 28–29: Integration, backup and mobile usability
- Test cross-module navigation and search.
- Verify backup includes every V1 collection, stable IDs and relationships.
- Restore into a separate clean browser profile and verify graph integrity.
- Test narrow Android viewport and offline app-shell behavior.
- Fix accessibility and mobile interaction blockers.

**Exit:** Core workflows pass end-to-end on desktop and mobile emulation, with a verified restore drill.

### December 30–31: Stabilization and V1 release candidate
- Freeze feature additions.
- Fix data-loss, broken navigation, restore, and mobile-critical bugs first.
- Run unit tests, build, browser E2E and dependency audit.
- Document known limitations and backup instructions.
- Only call it V1 when all must-pass acceptance checks are green.

**Exit:** A tagged/release-candidate build with documented limitations and verified backup/restore.

## 5. Engineering priorities

### P0: Must fix or verify before release
- Review the six reported npm advisories, especially the three critical findings.
- Add a committed lockfile only after resolving and verifying the intended dependency tree.
- Review storage transaction error handling and test both stores unavailable/damaged.
- Validate all persisted record types, not only top-level IDs and custom database graphs.
- Test complete export/restore including new memory/source and event collections.
- Confirm local timezone handling; avoid deriving user-local dates from UTC date strings.

### P1: Required product work
- Shared domain types and relationship helpers
- Unified quick capture
- Timeline/event projection
- First-class memory/source provenance
- Cross-pillar search and navigation
- Mobile usability pass

### P2: Defer unless ahead of schedule
- AI classification and semantic retrieval
- Attachment archive
- Advanced graph view
- Native Android packaging
- Background sync and multi-device merge

## 6. Release acceptance checklist

- [ ] Existing V10 workspace opens without data loss.
- [ ] Legacy and current backups remain importable.
- [ ] Capture note, idea, task, event and source from mobile.
- [ ] Link a task to a project and goal.
- [ ] Complete a milestone and see the updated project/goal state.
- [ ] View a timeline item and navigate to its source record.
- [ ] Link a source to a knowledge page and project.
- [ ] Search finds the source, page, task and journal entry.
- [ ] Export complete backup and restore in a clean profile.
- [ ] Invalid backup is rejected without replacing current data.
- [ ] Offline app shell and local capture work after a successful first load.
- [ ] Mobile E2E covers the key user journeys.
- [ ] No known critical dependency advisory is left unexplained or unmitigated.
- [ ] Known limitations and recovery steps are documented.

## 7. Working rules

- No PR is merged without explicit owner approval.
- Work in small reviewable PRs; avoid a giant rewrite of `App.tsx`.
- Preserve user data and legacy compatibility at every migration.
- No silent destructive repair, automatic history rewriting or AI-authored facts.
- Keep AI optional and provider-neutral.
- Prefer a small connected workflow over several disconnected feature screens.
- If time gets tight, cut scope in this order: advanced analytics, visual polish, automation, AI. Do not cut data integrity, capture, relationships, search or backup/restore.

## 8. Immediate next action

Start with the December 19 audit and baseline. Then make the first implementation PR for the shared domain model and capture flow. Keep this sprint plan as the release contract and update its checkboxes as each acceptance test is actually verified.
