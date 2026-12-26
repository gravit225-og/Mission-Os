# Mission OS

**A mobile-first personal workspace and life-management system.**

Mission OS brings personal knowledge, projects, goals, tasks, journaling, tracking, and life history into one connected workspace. Its core is designed to work without an AI service.

> Capture first. Organize later. Keep your data portable. Make progress without turning life into a scoreboard.

## Current build

**V10 development | V1 target: 31 December 2026**

The active V1 work is focused on a reliable, useful personal workspace rather than shipping every long-term idea at once.

### Implemented

- **Today / Dashboard:** overview of the workspace and entry points into active work.
- **Missions and tasks:** create, organize, complete and reopen work items.
- **Projects and goals:** connect missions to projects, track goal milestones and inspect dedicated record workspaces.
- **Journal and quick capture:** capture journal notes, ideas, learning, life events, missions, knowledge pages and source material through one flow.
- **Knowledge workspace:** pages, structured content blocks, hierarchy and page links.
- **Memory library:** save conversations, articles, videos, papers, files and other references with notes, tags and source links.
- **Life timeline:** chronological view of journal entries, life events, completed missions, habit check-ins, completed milestones and captured sources, with search and filters.
- **Connections:** explicit relationships between missions, projects, goals, journal notes, knowledge pages and saved sources.
- **Custom databases:** user-defined properties, table and board views, relations, rollups and CSV import/export.
- **Search:** global record search, keyboard navigation and direct opening of matching records.
- **Data portability:** JSON workspace export/import, validation and legacy-format compatibility.
- **Local-first storage:** IndexedDB primary storage with a local recovery mirror, validation and recovery guidance.
- **Offline foundation:** installable PWA shell and tested offline capture workflow.

### Current verification

The latest tested branch commit (`079da961292c5cb0c4fa4dfe5a8b5f0a9a041f1a`, 26 December 2026) passed both CI workflows:

- 64 unit tests passed across 6 test files.
- 42 desktop/mobile Playwright browser tests passed.
- TypeScript checks and production build passed.
- The enforced dependency audit reported **zero vulnerabilities** (0 info, low, moderate, high or critical).

The tests include recap period navigation, device-local date conversion, malformed Memory-source backup rejection, and preservation of the last known-good workspace when a fallback save also fails. These results apply to the tested commit. The active pull request remains open and unmerged.

## Product architecture

Mission OS is the **system of record**. The app stores and presents user-authored records; external AI is optional and must never silently rewrite personal history.

- **Life OS:** journal, events, timeline, habits and personal history.
- **Execution OS:** missions, projects, goals and milestones.
- **Knowledge OS:** pages, research, concepts, ideas and decisions.
- **Memory OS:** captured conversations and source materials with provenance.
- **Workspace engine:** custom databases, properties, views and cross-record relations.

The long-term product specification describes the intended destination. The current V1 implementation is deliberately narrower and local-first. Cloud sync, autonomous agents, automatic ingestion of every conversation, native Android packaging and social feeds are not V1 promises.

## Data and privacy principles

- Local-first capture; core workflows do not require an AI provider.
- User-controlled JSON backup and restore.
- Stable record IDs and explicit cross-pillar links.
- Source records retain their provenance and original reference.
- Validation before importing or accepting persisted workspace data.
- Recovery paths should preserve damaged data rather than silently overwrite it.
- No punishment for missed days or rest.
- No AI-generated interpretation is presented as a user-authored fact.

Do not treat the current browser storage as a substitute for an independent backup. Export a workspace backup periodically and keep it somewhere safe.

## Run locally

Requirements: Node.js 20 or newer and npm.

```bash
cd v10
npm install
npm run dev
```

Other useful commands:

```bash
npm test
npm run build
npm run test:e2e
```

The app is a Vite + React + TypeScript PWA. Supabase support exists as an optional integration; local workspace functionality should remain usable without configuring it.

## Documentation

- [Master Specification v2](docs/MASTER_SPEC_V2.md)
- [Workspace Data Model](docs/WORKSPACE_DATA_MODEL.md)
- [Architecture Decisions](docs/ARCHITECTURE_DECISIONS.md)
- [Research & Product Benchmarks](docs/RESEARCH_BENCHMARKS.md)
- [Product Requirements](docs/PRODUCT_REQUIREMENTS.md)
- [Implementation Plan](docs/IMPLEMENTATION_PLAN.md)
- [Design System](docs/DESIGN_SYSTEM.md)
- [Screen Layouts](docs/SCREEN_LAYOUTS.md)

The specifications describe the broader target product. The implementation and release checklist must remain the source of truth for what is actually shipped.

## Development status

The active V1 pull request is [#8: Connect Life Timeline, Memory and Workspace Records V1](https://github.com/gravit225-og/Mission-Os/pull/8).

It is intentionally still open for review. Do not merge until the owner explicitly approves it.
