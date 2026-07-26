# Codebase Concerns

<!-- refreshed: 2026-07-26 -->
**Analysis Date:** 2026-07-26

## Critical Security Issues

### CR-01: Character-creation API does not re-check entitlements for raceId/classId

**Risk Level: CRITICAL**
- Risk: Logged-in user can create a character using a licensed-book race/class they never purchased, completely bypassing the `entitlements` gate added in this session.
- Files: `src/app/api/characters/route.ts:48-96` (POST handler); UI gate at `src/app/personagens/criar/page.tsx` via `entitledBooks()`
- Current mitigation: Entitlements gate is applied in the Server Component that renders the race/class picker UI, limiting what appears in the dropdown. However, the API endpoint (`POST /api/characters`) accepts any `raceId`/`classId` UUID without re-validating entitlements. Since Prisma connects with a role that bypasses RLS (documented at `src/lib/entitlements.ts:9-11` and `supabase/migrations/20260724100000_entitlements_homebrew.sql:62-66`), there is no database-layer defense.
- Recommendations:
  1. Re-derive `entitledBooks()` inside the POST handler
  2. Filter both race and class lookups by it:
     ```ts
     const books = await entitledBooks();
     const [raceData, classData] = await Promise.all([
       prisma.race.findUnique({ where: { id: raceId, supplementSource: { in: books } } }),
       prisma.class.findUnique({ where: { id: classId, supplementSource: { in: books } } }),
     ]);
     if (!raceData || !classData) {
       return NextResponse.json({ error: "Raça ou classe não encontrada/não licenciada" }, { status: 404 });
     }
     ```
  3. Validate `raceId` existence before insert (currently only `classId` is checked; missing `raceId` results in FK violation 500 instead of clean 404).

### CR-02: Dev-only preview routes ship to production with no gate

**Risk Level: HIGH (Quality/Scope)**
- Risk: Unfinished UI and internal debug routes reachable by any anonymous visitor in production. Confusing dead-end routes for real users, potential indexing by search engines.
- Files: `src/app/dev/char-sheet-new/page.tsx:1-93` (fabricates full character sheet), `src/app/dev/new-home/page.tsx:1-120` (alternate/unfinished landing page), `src/app/dev/ui/page.tsx`
- Current mitigation: Comments in files say "pode ser apagada quando não precisar mais" / "promover para src/app/page.tsx quando aprovada", but nothing prevents deployment. Build shows `├ ƒ /dev/char-sheet-new` and `├ ƒ /dev/new-home` in route list.
- Recommendations:
  1. Delete routes before merging to main if truly temporary
  2. Or gate them explicitly: `if (process.env.NODE_ENV === "production") notFound();` + `export const dynamic = "force-dynamic";`
  3. Or add `/dev` to the protected-prefix list in `src/lib/supabase/middleware.ts`

---

## Tech Debt

### Missing Divine Spells Catalog

**Impact: HIGH**
- Issue: `src/lib/constants/spells.ts` contains only ~40 arcane spells (Arcanista tradition). All divine spell grants reference spells that don't exist, making them unmatchable to a real spell ID. Examples: Acalmar Animal, Sussurros Insanos, Toque Vampírico, Augúrio, Sopro das Uivantes, Libertação, Voz Divina.
- Files: `src/lib/constants/spells.ts`, `src/lib/data/powers/*.ts` (divine grant references), `src/lib/data/divindades/*.ts`
- Impact: 9+ powers can't be modeled as real `{type:"spell", spellId, divine:true, bonusKnown:1}` grants — remain as ability flags, losing auditability and type safety. No way to enumerate which divine spells a character knows.
- Fix approach: Create `src/lib/constants/spellsDivine.ts` with full divine spell catalog (aligned with T20 books), cross-reference from granted powers.

### Incomplete Data Entries — Scattered TODO(revisar) Markers

**Impact: MEDIUM**
- Issue: Large numbers of rule entries carry `TODO(revisar)`, `TODO: confirmar valores do livro`, and "conteúdo licenciado" placeholders in descriptions, obligations, and beliefs across classes, deities, origins, items, companions, sizes.
- Files: `src/lib/data/companions.ts`, `src/lib/data/classes/*.ts`, `src/lib/data/divindades/*.ts`, `src/lib/constants/origins.ts`, `src/lib/constants/sizes.ts`, `src/lib/data/abilities.ts`, `src/lib/data/powers/*.ts`, and many others
- Impact: Players see incomplete descriptions. Mechanical values (cargo, speed) may be wrong. Self-documenting but scatters context.
- Fix approach: Maintain tracked checklist (use `docs/*-gaps-engine.md` pattern already established) rather than scattered TODO comments. Consider a "content completeness" CI check that flags unfinalized entries before deployment.

### Abstract Item References in Origin Grants

**Impact: MEDIUM**
- Issue: Several origin grants reference abstract item choices like "Uma arma simples corpo a corpo", "Uma arma marcial aprimorada", "ferramenta de trabalho aprimorada" — not resolvable to `Item` catalog entries because the items table doesn't model categories (melee vs. ranged, simple vs. martial, improved quality).
- Files: `src/lib/constants/origins.ts:236`, `356`, `403`, `434`, `460`, `873`
- Impact: Grants remain as flags or text descriptions. Character creation can't show a picker UI for these choices.
- Fix approach: Extend item model with category/tag fields (`melee`, `simple|martial|exotic`, `quality`), then cross-reference from grants; or resolve abstractly at character-creation time via callback picker.

---

## Known Bugs & Regressions

### Level Change Doesn't Clamp currentHp/currentPm to New Maximum

**Severity: MEDIUM (Display Inconsistency)**
- Symptoms: Leveling down leaves `currentHp` above the newly-recomputed `derived.maxPv`. `VitalBar` clamps to 100% width but printed number ("current / max") shows e.g. "46 / 34".
- Files: `src/store/character-store.ts:222-233` (`updateLevel`), `src/components/character-sheet/CharacterSheetView.tsx:433-460` (LevelBadge level +/- buttons)
- Trigger: Click level down button when character has full HP
- Workaround: Manually reduce currentHp in state or refresh character
- Fix: Clamp `currentHp` (and `currentPm`, if tracked) to newly derived max whenever level changes, or clamp defensively at render time in `VitalBar`.

---

## Performance Bottlenecks

### ResolveScaled Display Values Understate True Grant Values

**Impact: MEDIUM (Display/UX Accuracy)**
- Problem: `resolveScaled` with `porOutroPoderDaCategoria` (Tormenta passive scalings) returns `0` at display time in UI preview contexts where `categoryCounts` is not threaded. True resolved value (computed correctly in `deriveCharacter` via `sumAttrScale`) differs from what UI shows.
- Files: `src/lib/engine/grants.ts:172-198` (`resolveScaled`), `src/lib/ui/pickerOptions.ts`, `src/components/character-sheet/CharacterSheetView.tsx:52-63` (`describeGrant`)
- Impact: Players see underestimated preview numbers for 6 Tormenta passive powers (Antenas, Articulações Flexíveis, Carapaça, Mãos Membranosas, Olhos Vermelhos, Pele Corrompida). Actual derived sheet is correct; only the preview UI is wrong.
- Fix approach: Thread `categoryCounts` (and resolved `modifiers` for `{attr}` scalings) into every UI call site rendering a `Scaled` preview, or create a dedicated `describeScaled(v, ctx)` helper that all callers share.

---

## Fragile Areas

### Draft Class Abilities State Leaks Across Selection Changes

**Silent Corruption Risk**
- Files: `src/store/character-store.ts:183` (`setDraftClass`), `src/components/character-sheet/ClassSelection.tsx:6-24`
- Why fragile: `setDraftClass` only sets `draftClassId`; it does not clear `classAbilitiesChoices`. User can select Class A, make a sub-choice (e.g., arcane path), then switch draft to Class B. Stale Class-A choice remains and silently resurfaces if user re-selects Class A later, appearing already-finalized without re-confirming. `pendingClassAbilityChoices` filters by `getClassAbilities(currentClassName)` so it's harmless today, but violates store invariant.
- Safe modification: Clear `classAbilitiesChoices` in `setDraftClass` whenever draft class id changes, mirroring `resetToDraft`/`setCharacter`.

### Option Toggle Does Not Defensively Re-check Option State

**Logic Gap (Safety in UI, Not Data)**
- Files: `src/components/character-sheet/PendingChoicesDrawer.tsx:114-120` (`toggle`)
- Why fragile: `toggle(id)` adds/removes ids purely based on `cur.includes(id)` and pick limit; doesn't re-verify option is `available`/`selected` (not `lockedLimit`, `alreadyOwned`, or `lockedPrereq`). Safety lives in `OptionCard`'s `disabled` prop. If a future caller invokes `toggle` without button wrapper, silently allows selecting prereq-failing or already-owned power.
- Safe modification: Have `toggle` accept (or look up) option's `state`/`grant` and early-return for non-`available`/`selected` states. Enforce invariant at data layer, not just UI.

### checkPrerequisite Switch Lacks Exhaustiveness Guard

**Silent Failure on New Types**
- Files: `src/lib/utils/prerequisites.ts:24-58`
- Why fragile: `checkPrerequisite`'s switch over `Prerequisite["type"]` has no `default` arm. If a 10th `Prerequisite` variant is added without updating this switch, function returns `undefined` (falsy, fails "closed" as `false` — not unsafe, but silent) instead of producing compile error like `grants.ts` does.
- Safe modification: Add exhaustiveness pattern:
  ```ts
  default: {
    const _exhaustive: never = req;
    void _exhaustive;
    return false;
  }
  ```

### Large Components Without Code Splitting

**Performance Regression Risk**
- Files: `src/components/character-sheet/CharacterWizard.tsx` (206 lines), `src/components/character-sheet/EquipmentSheet.tsx` (722 lines), `src/components/character-sheet/ClassAbilitiesManager.tsx` (593 lines)
- Why fragile: All character creation UI in single component tree; no lazy loading, Suspense boundaries, or route-based splitting visible. If wizard step count grows, bundle size and TTI degrade.
- Safe modification: Lazy-load wizard steps via `dynamic()` or route segments; add Suspense boundaries per major section; consider refactoring wizard orchestration to Next.js App Router pages instead of component state management.

---

## Scaling Limits

### Prisma JSON Fields Lack Query Indexing

**Limited Expansion Path**
- Current state: `Race.specialAbilities`, `Class.proficiencies`, `Class.levelFeatures`, `Item.properties`, `Character.notes`, `Character.resolvedChoices` all use JSON fields.
- Concern: As catalog grows (100→500 items), querying/filtering on JSON becomes slow. Prisma's JSON filtering is limited without GIN indices. No nested key indexing without manual DB config.
- Current capacity: Handles ~15 classes, 10 races, 100+ powers (not yet constrained).
- Scaling path: For next 2-3 years, JSON is acceptable. Beyond 30 classes/50 races or if rules become more complex, normalize `levelFeatures`, `specialAbilities`, power grant tracking to separate tables with proper ForeignKey indices.

### Character Inventory / Equipment Model Dual Paradigm

**Reconciliation Pending**
- Current state: Two models exist in parallel: `creationInventory` (creation-time items, client-side, don't feed grants) and `equippedItems` (paper-doll slots, client-side). Created inventory not yet persisted to DB. Paper-doll equipment also client-side only.
- Concern: When character persistence ships fully, this dual model needs reconciliation. No grants feed from equipped items (intentional), but future sessions might expect equipment bonuses to persist.
- Scaling path: Normalize to single `CharacterInventory` in DB (schema already has it), track equipped slots, decide explicitly whether equipped items grant bonuses or remain cosmetic.

---

## Missing Critical Features

### Power Activation Mechanics Not Modeled (pmCost/type/toggle)

**Structural Gap**
- Problem: `Power` type lacks `pmCost` and `type: "active"|"reaction"` fields that already exist in `AbilityDef`. ~20 active powers (most of Combate and Tormenta) can't be "toggled on" in the sheet, even though underlying `Grant` structure exists. Modeled as flags only.
- Files: `src/types/powers.ts`, `src/types/grants.ts`
- Blocks: Active power toggles, PM-draining abilities, ability "on/off" state tracking
- Impact: Active powers can't be activated/deactivated in UI; no way to track which are currently "on" for rule enforcement.
- Recommendations: Extend `Power` type with `type?: "active"|"reaction"` and `pmCost?: number` (matching `AbilityDef`), update `getActivePowers()` in `character.ts` to collect and make toggleable.

### Multiclass Level-Based Power Choices Not Generated

**Documented Deferral (Silent Underprovisioning)**
- Problem: Per-level "choose one power" grant loop at `src/lib/engine/character.ts:70-102` runs only for primary class. Multiclassed characters don't generate per-level choices for secondary classes, silently underprovisioning them.
- Files: `src/lib/engine/character.ts:70-102`, `src/lib/engine/character.ts:639-647`
- Blocks: Full multiclass character support (documented as deferred in project memory)
- Impact: Secondary classes get no level-up power choices, missing full rules entitlement.
- Recommendations: At minimum, surface visible caveat in sheet (e.g., next to second class entry) noting multiclass per-level choices not yet computed. Or defer until multiclass is in active development.

### No Combat System Infrastructure

**Out-of-Scope By Design**
- Problem: T20 combat system (multiple attacks, PM-turn toggles, reroll mechanics, creature summoning, maneuver resolution) has no modeling infrastructure. Several power effects depend on it: Empunhadura Rubra, Visco Rubro, Cuspir Enxame (active Tormenta with PM costs), Almejar o Impossível (% reroll), Mente Aberrante (PM temporary cumulative), Servos do Dragão (summon).
- Files: None — system not started
- Blocks: Activation of ~15 powers depending on combat mechanics
- Impact: These powers modeled as flags (no numeric modeling); effects can't be enforced in game session.
- Recommendations: Document as P3 (out-of-scope) architectural decision. Flag affected powers with `requires_combat_system` note so future dev knows why they're flags.

---

## Test Coverage Gaps

### Character-Creation API Endpoint Untested

**High Priority**
- What's not tested: Full flow from picker UI → `POST /api/characters` → character persisted in DB. Specifically: entitlements validation, equipment loading, grants resolution on persisted character.
- Files: `src/app/api/characters/route.ts`, `src/lib/character/buildCharacter.ts`
- Risk: Regressions in API layer (missing validation, wrong field mapping, entitlements bypass) caught only in manual testing or production.
- Coverage: 32 test files / 355 tests; `npm test` passes. No integration tests for API route exist.

### Multiclass Character Derivation Scenarios Untested

**Medium Priority**
- What's not tested: Character derivation with `classes.length > 1`. Class power choices for secondary classes. Multiclass-specific rule interactions (e.g., "poder de classe de uma das classes", attribute swaps from both classes).
- Files: `src/lib/engine/character.ts`, `src/lib/engine/character.test.ts`
- Risk: If multiclass enabled without proper testing, derivation bugs silently grant wrong bonuses or miss penalties.

### Dev Route Preview Functionality Untested

**Low Priority**
- What's not tested: `/dev/char-sheet-new` and `/dev/new-home` don't leak production data, properly fabricate character, are gated in production.
- Files: `src/app/dev/char-sheet-new/page.tsx`, `src/app/dev/new-home/page.tsx`
- Risk: Routes could accidentally expose unintended data or be forgotten in production.

---

## Dependencies at Risk

### npm Requires --legacy-peer-deps (Unresolved Conflicts)

**Mitigation Complexity**
- Risk: Package resolution works only with `npm install --legacy-peer-deps` (documented in project memory). If major dependency updates, build could break unexpectedly.
- Files: `package.json`, `.npmrc` (already has `legacy-peer-deps=true`)
- Current mitigation: `.npmrc` sets flag automatically; installs work.
- Impact: Low — flag is in place. Risk exists only if peer-dep constraints tighten upstream.
- Monitoring: Keep eye on lock file changes. Periodically check `npm install` warnings.

### Supabase Migrations Ordering Requirement

**Operational Fragility**
- Risk: Migrations must apply **before** Prisma tables created. Functions referencing Prisma tables must be plpgsql, not sql.
- Files: `supabase/migrations/*`, `src/lib/supabase/middleware.ts`
- Current mitigation: Documented in project memory; migration 20260724100000_entitlements_homebrew.sql uses `to_regclass` guard and plpgsql.
- Impact: Medium — if migration order violated or new migration added without pattern, silently fails or creates dangling function definitions.
- Recommendations: Add CI check validating migration files contain `to_regclass` guard if they reference Prisma tables.

---

## Configuration & Hygiene Concerns

### .claude/settings.local.json Commits a Connection String

**Hygiene Risk (Low-Severity)**
- Issue: `.claude/settings.local.json` includes local Supabase DB connection string with password: `postgresql://postgres:postgres@127.0.0.1:54322/postgres`. This is well-known local Supabase CLI default (not a real secret), but establishes a pattern.
- Files: `.claude/settings.local.json` (tool config, not application code)
- Risk: If pattern copy-pasted against real `DATABASE_URL`, would commit genuine credential to history.
- Impact: Low — specific value is harmless; risk is pattern/precedent.
- Recommendations: Add repo convention flagging `DATABASE_URL=` or similar inline credentials in `.claude/settings*.json` before they graduate from "local-only, known-default" to "real secret, accidentally committed" (e.g., pre-commit hook or CI check).

---

## Summary of Priorities

| Category | Count | Highest Priority |
|----------|-------|-------------------|
| Critical Security | 2 | API entitlements re-check, dev routes gating |
| Tech Debt | 3 | Divine spells catalog, TODO cleanup, item abstraction |
| Bugs | 1 | Level clamp for currentHp/currentPm |
| Performance | 1 | ResolveScaled display threading |
| Fragile | 4 | Draft state leak, toggle validation, exhaustiveness, component size |
| Missing Features | 3 | Power activation, multiclass choices, combat system |
| Test Gaps | 3 | API endpoint E2E, multiclass scenarios, dev routes |
| Dependencies | 2 | Legacy peer deps, migration ordering |

**Next Action:** Address CR-01 (entitlements API gap) and CR-02 (dev routes) before merging to main. Both have straightforward fixes and high security/quality impact.

---

*Concerns audit: 2026-07-26*
