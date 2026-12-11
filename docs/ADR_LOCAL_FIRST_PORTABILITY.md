# ADR: Local-First Personal Workspace and Portability

**Status:** Proposed for approval  
**Date:** 2026-12-10  
**Scope:** Mission OS personal edition

## Context

Mission OS is a single-owner personal workspace. V10 includes IndexedDB/localStorage persistence and an optional Supabase cloud settings/sync module. The current product direction prioritizes owner-controlled transfer between devices rather than mandatory cloud synchronization.

Sync and portability solve different problems. Sync coordinates devices over time and introduces identity, conflicts, networking, retention and security complexity. Export/import gives the owner a complete portable copy that can be moved and restored independently.

## Decision proposed

1. Local persistence is the required baseline and primary operating mode.
2. Complete Backup and Restore become first-class capabilities.
3. Portable AI Export is a separate readable export mode.
4. Cloud sync is not required and is not the default transfer mechanism.
5. Existing Supabase code is not deleted in this documentation phase. Audit it, then explicitly retain as opt-in, disable by default or remove through an approved migration.
6. External AI connectors are independent of device transfer and never serve as the only backup.
7. Data model remains provider-neutral and versioned.

## Consequences

**Benefits:** lower network/service dependency, clearer ownership, simpler first release, restore without AI/cloud, and provider-independent data.

**Costs/risks:** owner manages backup files; device loss can lose changes since last backup; export/import correctness becomes critical; future sync needs a separate conflict/encryption design.

## Safeguards

- Backup creation is easy and reports last successful time.
- Restore is tested on a clean profile.
- Exports contain no credentials or tokens.
- Import validates integrity and avoids silent overwrites.
- Preserve user data before storage migration.
- Do not remove cloud code until its data paths and stored data are understood.

## Revisit when

Reconsider optional sync only when real usage demonstrates a need for continuous multi-device updates and a separate security/conflict-resolution design is approved.
