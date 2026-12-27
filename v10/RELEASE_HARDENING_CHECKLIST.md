# Mission OS V10 · Release hardening checklist

This checklist is a release gate, not a claim that every item has passed.

## Automated checks

- [x] TypeScript project build (tsc -b)
- [x] Vite production bundle build
- [x] GitHub Actions workflow on the V10 feature branch
- [x] Automated unit/component test suite (baseline 64 tests across 6 files; Sprint 3 adds a stale-snapshot recovery regression test)
- [x] Browser end-to-end test suite (42 desktop/mobile tests passed)
- [x] Dependency vulnerability review (npm audit: 0 vulnerabilities on the tested commit)

## CI evidence (26 December 2026)

- Tested branch commit: `079da961292c5cb0c4fa4dfe5a8b5f0a9a041f1a`.
- Unit suite: 64 passed across 6 test files.
- Playwright: 42 passed across desktop and mobile browser projects.
- TypeScript project build and Vite production build: passed.
- Dependency installation audit: 0 vulnerabilities (0 info, low, moderate, high or critical).
- Both GitHub Actions workflows completed successfully for this commit. The dependency audit is enforced as a failing release check and reported 0 vulnerabilities.

These checks establish automated coverage only. They do not replace the manual device, cloud-security or deployed-build acceptance tests below.

## Sprint 0 audit and hardening (26 December 2026)

- Added direct browser coverage for Weekly, Monthly, Quarterly and Yearly recap navigation.
- Repaired the prerequisite PR #7 Quick Capture E2E flows and added accessible dialog semantics; its latest desktop/mobile browser suite passed 22/22.
- Aligned the weekly chart with the Monday-to-Sunday calendar week used by recap totals.
- Converted stored timestamps to device-local calendar dates before recap aggregation; date-only values remain calendar dates.
- Applied full workspace-record validation before accepting imported backups.
- Rejects duplicate Memory source IDs.
- Preserves the last-known-good IndexedDB snapshot if both the primary write and localStorage fallback fail.
- The latest automated verification is recorded above. Manual Android, deployed-build and cloud-security acceptance checks remain open.

## Reproducible dependency installation

- [x] Commit `v10/package-lock.json` (lockfile version 3).
- [x] Use `npm ci` in CI and deployment workflows.
- [x] Verify clean installation, production build, unit suite and browser suite from the committed lockfile.
- [x] Enforce the dependency audit in CI against the locked dependency tree.

Sprint 2 completed these reproducibility requirements. The exact workflow run evidence is recorded in the Sprint 2 release notes and GitHub Actions history.

## Sprint 3 reliability audit (27 December 2026)

- [x] Reproduced and fixed a stale-snapshot recovery edge case: when an IndexedDB write and subsequent stale-record cleanup both fail, the newer localStorage mirror is now marked as authoritative for the next launch.
- [x] Added a regression test that simulates both failures, reload recovery, and repair of IndexedDB from the newer mirror.
- [ ] Re-run the complete unit, type-check, production build and desktop/mobile E2E suites on this Sprint 3 branch before merge.
- [ ] Complete the manual Android installed-PWA acceptance pass below. Automated browser tests do not substitute for this device check.

## Manual browser acceptance tests

### Data persistence
- [ ] Create a task, edit it, complete it, refresh, and verify each change.
- [ ] Create a project, goal, milestone, journal entry, page, habit, tracker and database record; refresh and verify.
- [ ] Test migration from a browser containing a V1 localStorage workspace.
- [ ] Test with IndexedDB unavailable and verify fallback messaging.
- [ ] Export JSON, clear only a disposable test profile, import JSON and compare record counts and content.
- [ ] Import malformed JSON and verify existing data remains unchanged.

### PWA and offline
- [ ] Install on Android Chrome over HTTPS.
- [ ] Open once online, then test navigation with network disabled.
- [ ] Verify app shell loads offline after a successful online visit.
- [ ] Verify local records remain available offline.
- [ ] Verify the app recovers after reconnecting.
- [ ] Test service-worker update and old-cache cleanup.

### Cloud and security
- [ ] Configure a disposable Supabase project.
- [ ] Verify anonymous users cannot read or write workspace rows.
- [ ] Verify user A cannot read or write user B's workspace.
- [ ] Verify signup, email confirmation, login, token refresh and logout.
- [ ] Test initial upload, download, and backup restoration.
- [ ] Test two devices editing from the same acknowledged cloud version; second upload must be blocked.
- [ ] Test a remote update notification; local data must not be silently replaced.
- [ ] Verify no service-role key or private credential is present in built assets or Git history.

### UX and accessibility
- [ ] Test narrow Android viewport, tablet and desktop.
- [ ] Keyboard navigation and visible focus.
- [ ] Form labels and accessible names.
- [ ] Destructive action confirmation.
- [ ] Empty, loading and error states.
- [ ] No dead buttons or placeholder navigation.

## Known release limitations

- Cloud transfer is guarded manual upload/download, not automatic bidirectional merge.
- Realtime is a notification signal and requires the supplied migration and Supabase Realtime configuration.
- No end-to-end encryption is provided.
- Local browser storage can be cleared by the user or browser; export backups remain important.
- The service worker caches the app shell and static assets, not private API responses.
- A passing TypeScript/Vite build does not prove browser workflows, security policies, or two-device synchronization.

Do not label Mission OS production-ready until the unchecked acceptance tests have been run and recorded against the deployed build.
