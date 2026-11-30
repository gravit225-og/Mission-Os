# Mission OS V10 · Foundation

A mobile-first personal workspace foundation built with React, TypeScript and Vite.

## Run locally

```bash
cd v10
npm install
npm run dev
```

Create a production build:

```bash
npm run build
npm run preview
```

## Current implementation

- Mission Control dashboard with real counts and priority mission selection
- Mission CRUD, statuses, priorities, due dates, project association and completion
- Projects with progress derived from linked missions
- Unified journal capture and type filters
- Knowledge pages with autosaved text content
- Habits with date-based check-ins
- Custom numeric trackers with recorded entries
- Calendar view for dated missions
- Review metrics and seven-day completion chart
- Global search across missions, projects, journal and pages
- JSON export and validated restore flow
- Responsive desktop/mobile navigation
- IndexedDB-first local persistence with one-time localStorage migration, best-effort recovery mirror and fallback

## Deliberate limitations

This is an incremental V10 engineering foundation, not the complete V10 product. Workspace data is stored in this browser using IndexedDB, with a legacy localStorage migration and best-effort localStorage recovery mirror. It is not an authenticated private cloud workspace. There is no multi-device sync, Supabase backend, encrypted storage, MCP integration or production-grade offline conflict resolution.

Do not store sensitive personal information in this prototype. Export backups regularly and keep them somewhere private.

## Architecture direction

The next slices should introduce:
1. Domain/data-access separation and migration-safe storage.
2. IndexedDB for durable local records and offline capture. (Initial adapter now implemented.)
3. A richer block editor with versioned structured JSON.
4. Goal/milestone models and custom database schemas. (Initial versions implemented.)
5. Authenticated PostgreSQL backend with tested RLS and explicit sync conflict handling.
6. PWA installability and tested recovery workflows.

The application must remain useful without AI. External AI access, if added, must be separately authorized and read-only first.
