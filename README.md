# Mission OS

**Your Life. One System.**

Mission OS is a private, mobile-first personal operating system and second brain. It is designed to capture life, preserve personal history, organize knowledge, manage meaningful work and make personal information searchable and portable.

## Product identity

Mission OS is being built for one owner first. It should fit the owner's real projects, learning, interests, routines and history rather than forcing them into a generic productivity template.

Four connected lenses share one data foundation:
1. **Life OS:** journal, events, timeline, habits, trackers and reflections.
2. **Execution OS:** tasks, missions, projects, goals and milestones.
3. **Knowledge OS:** pages, notes, ideas, research, learning and decisions.
4. **Memory OS:** captured conversations, source material, project discussions and learning sessions, with provenance preserved.

## Core principles

- Local-first and useful offline.
- Owner-controlled data, export and restore.
- Capture first, organize later.
- Source and provenance preserved.
- AI optional, provider-neutral and reviewable.
- AI suggestions never silently become personal facts.
- No mandatory cloud sync or AI provider.
- No punitive streaks, negative XP or engagement bait.
- Simple surface, powerful structure underneath.

## Product specification

V3 is the proposed target direction and supersedes V2 after review. V2 remains the historical baseline.

- [Master Specification v3](docs/MASTER_SPEC_V3.md)
- [Second-Brain and Personal Memory Architecture](docs/SECOND_BRAIN_ARCHITECTURE.md)
- [Portability, Backup, Import and Restore](docs/PORTABILITY_AND_BACKUP_SPEC.md)
- [V3 Roadmap](docs/ROADMAP_V3.md)
- [V10 Data and Android Packaging Audit](docs/V10_DATA_AUDIT.md)
- [Phase 0 V10 Data Audit](docs/PHASE_0_V10_DATA_AUDIT.md)
- [Android APK Packaging Strategy](docs/ANDROID_APP_PACKAGING.md)
- [Local-First Architecture Decision](docs/ADR_LOCAL_FIRST_PORTABILITY.md)

Historical/supporting documents:
- [Master Specification v2](docs/MASTER_SPEC_V2.md)
- [Workspace Data Model](docs/WORKSPACE_DATA_MODEL.md)
- [Research & Product Benchmarks](docs/RESEARCH_BENCHMARKS.md)
- [Architecture Decisions](docs/ARCHITECTURE_DECISIONS.md)
- [API & MCP Integration Specification](docs/API_MCP_SPEC.md)

## Implementation status: important

V3 describes the target architecture, not a claim that every feature exists today.

The reviewed V10 foundation includes local persistence, core life/work collections, basic knowledge pages, basic search, JSON backup/restore code and a configurable Supabase sync module. Automatic conversation capture, reviewed AI extraction, source-aware knowledge retrieval, a complete portable archive with attachment verification and a full second-brain intelligence layer are not established as complete.

See ROADMAP_V3.md for the audit and dependency order. Every implementation claim must be verified against code and tests.

## Architecture direction

- Mission OS is the system of record.
- Local storage is the required personal-edition baseline.
- Complete Backup/Restore is the required device-transfer mechanism.
- Portable AI Export makes selected knowledge readable by other tools.
- External AI is an optional client, not the database or owner of memory.
- Supabase/cloud sync remains under review; it is not the default portability strategy.
- No app-code migration before the V10 data inventory and backup risks are understood.

## Development workflow

1. Audit V10 collections, persistence, backup and sync paths.
2. Map current records to the V3 canonical model.
3. Prove complete backup and restore.
4. Improve capture, timeline, knowledge and provenance.
5. Add reviewed AI extraction and retrieval only after the data foundation is reliable.
6. Add external connectors only after permissions and privacy tests pass.

Build small vertical slices, keep a working app, test real persisted data and update documentation with every feature.
