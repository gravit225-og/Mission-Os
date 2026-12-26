# Mission OS V10 · Release hardening checklist

This checklist is a release gate, not a claim that every item has passed.

## Automated checks

- [x] TypeScript project build (tsc -b)
- [x] Vite production bundle build
- [x] GitHub Actions workflow on the V10 feature branch
- [x] Automated unit/component test suite (58 tests passed)
- [x] Browser end-to-end test suite (38 desktop/mobile tests passed)
- [x] Dependency vulnerability review (npm audit: 0 vulnerabilities on the tested commit)

## CI evidence (24 December 2026)

- Tested branch commit: `379f372a0ba79694a92c989bed64e8ce4033e33e`.
- Unit suite: 58 passed across 6 test files.
- Playwright: 38 passed across desktop and mobile browser projects.
- TypeScript project build and Vite production build: passed.
- Dependency installation audit: 0 vulnerabilities (0 info, low, moderate, high or critical).
- Both GitHub Actions workflows completed successfully for this commit.

These checks establish automated coverage only. They do not replace the manual device, cloud-security or deployed-build acceptance tests below.

## Reproducible dependency installation

- [ ] Generate and commit `v10/package-lock.json` from the reviewed dependency tree.
- [ ] Change CI installation from `npm install` to `npm ci` after the lockfile is committed.
- [ ] Verify a clean install, production build, unit suite and browser suite from the committed lockfile.
- [ ] Confirm the enforced dependency audit passes against that exact locked tree.

The current CI audit is being hardened to fail on reported vulnerabilities or audit-command errors. Until the lockfile is committed and CI uses `npm ci`, dependency installation is not fully reproducible.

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
