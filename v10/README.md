# Mission OS V10 · Foundation

A mobile-first personal workspace foundation built with React, TypeScript and Vite.

## Run locally

```bash
cd v10
npm install
npm run dev
```

Build with `npm run build`.

## Implemented

- Mission Control, missions, projects, goals and milestones
- Unified journal and structured knowledge pages
- Habits and custom trackers
- Calendar and review metrics
- Custom databases with table/board views, relations, rollups, saved views and CSV import/export
- Global search and JSON backup/restore
- IndexedDB-first local persistence with legacy migration and fallback
- Optional Supabase email/password authentication and per-user RLS-protected cloud workspace
- Guarded manual cloud transfer with compare-and-swap upload checks
- Realtime remote-change notifications that never overwrite local data automatically

## Sync protocol and limitations

Cloud sync is deliberately **review-before-replace**, not silent bidirectional merging.

1. A device downloads the cloud payload and records its `updated_at` value as its acknowledged baseline.
2. Before uploading, the client fetches the current cloud version.
3. If the cloud timestamp differs from the acknowledged baseline, upload is blocked and the user is asked to download/review the newer copy.
4. The final update includes both `user_id` and the expected `updated_at` in its filter. This compare-and-swap check blocks a concurrent update that lands between the initial check and the write.
5. Realtime events are notifications only. They never replace local data automatically.

This protects against silent last-write-wins overwrites, but it does **not** merge two devices' edits. The user must choose which copy to keep after reviewing. Realtime notifications require the second migration below and Supabase Realtime availability.

## Supabase setup

1. Create a Supabase project.
2. Run `supabase/migrations/202611300001_private_workspaces.sql`.
3. Run `supabase/migrations/202611300002_workspace_realtime.sql`.
4. Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the V10 hosting environment.
5. Configure email authentication and allowed redirect URLs.

Never put a Supabase `service_role` key in browser code or a `VITE_` variable. Apply and test RLS in the live project before storing personal data. This prototype does not provide end-to-end encryption or a production security audit.

## Installable PWA and offline behavior

The V10 frontend includes a web app manifest, SVG app icon, and a service worker that caches the app shell and same-origin static assets. Navigation falls back to the cached app shell when offline. User records remain in IndexedDB; the service worker does not cache private API responses or attempt to synchronize personal data in the background.

The service worker is registered from the app's relative base path, making the build suitable for subpath hosting such as GitHub Pages. Installability and offline behavior require HTTPS (or localhost) and should be tested on the target browser. Some first-time visits require a successful online load before the shell is cached.

## Testing status

The TypeScript/Vite build can be verified through GitHub Actions. Browser interaction, two-device conflict tests, live Supabase RLS and Realtime tests must be completed against a configured project before calling cloud sync production-ready.
