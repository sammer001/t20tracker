# Codebase Concerns

**Analysis Date:** 2026-06-08

## Tech Debt

**Incomplete Content / Licensed Material Placeholders:**
- Issue: Large number of placeholder "TODO: preencher do livro (conteúdo licenciado)" strings throughout data files
- Files: 
  - `src/lib/data/grantedPowers.ts` (~40+ descriptions)
  - `src/lib/constants/spells.ts` (descriptions field)
  - `src/lib/data/grantedPowers.ts` (all divine power descriptions)
  - `src/lib/data/divindades/*.ts` (Khalmyr, Wynna, Tenebra obligations and beliefs)
  - `src/lib/data/abilities.ts` (all ability descriptions)
  - `src/lib/data/races/osteon.ts` (skeleton resistances/penalties)
  - `src/lib/constants/items.ts` (multiple armor/weapon values unconfirmed)
- Impact: UI renders placeholder text to users; content is non-functional without licensed text fill-in; spell/ability system is informationally incomplete
- Fix approach: Flag these files as "content required" in requirements; create a content spreadsheet mapping each TODO to required book reference; implement content validation test to prevent placeholder deployment

**Incomplete Race/Class Implementation:**
- Issue: Multiple races and classes are not yet implemented; only scaffolding exists
- Files: 
  - `src/lib/data/races/index.ts` (TODO comment lists: Aggelus, Dahllan, Elfo, Goblin, Golem, Hynne, Kliren, etc.)
  - `src/lib/data/classes/index.ts` (TODO comment lists: Bárbaro, Bardo, Bucaneiro, Caçador, Cavaleiro, etc.)
  - `src/lib/data/divindades/index.ts` (TODO comment lists: Allihanna, Arsenal, Azgher, Hyninn, etc.)
- Impact: Character creation cannot select unavailable races/classes; creates false gaps in ruleset
- Fix approach: Create a feature matrix mapping each race/class to completion status; prioritize high-use combinations; bulk-import from fallback catalog incrementally

**Unconfirmed Game Values:**
- Issue: Several critical game mechanics have "TODO: confirmar valores do livro" comments
- Files:
  - `src/lib/engine/character.ts:182` (overload penalty set to exact value hardcoded; needs book confirmation)
  - `src/lib/constants/sizes.ts:15` (size modifier values unconfirmed)
  - `src/lib/constants/items.ts` (armor/weapon category costs: lines 149, 155, 161, 167, 173, 179, 188)
- Impact: Game mechanics will be incorrect if values don't match rulebook; affects balance and player experience
- Fix approach: Create a rulebook concordance document mapping each value to book page/section; add a comprehensive test suite checking critical values against rule snapshot

**Race Implementation Gaps:**
- Issue: Osteon (Skeleton) race only has placeholder for special resistances/penalties
- Files: `src/lib/data/races/osteon.ts:28`
- Impact: Skeleton characters won't have correct mechanical traits and will be unbalanced
- Fix approach: Read rulebook for Osteon rules; implement full trait/penalty definitions; add test cases for unique race mechanics

## Known Bugs

**Overload Penalty Hardcoded Without Validation:**
- Symptoms: Characters taking 2-point overload penalty without source verification
- Files: `src/lib/engine/character.ts:182`
- Trigger: Any character exceeding maxLoad
- Workaround: None — it's global
- Severity: Medium (affects combat balance)

**Prisma Schema / API Mismatch Risk:**
- Symptoms: Potential deserialization errors if Prisma schema fields don't align with TypeScript types
- Files: `prisma/schema.prisma` (note: uses JSON fields for specialAbilities, proficiencies, levelFeatures, properties, notes)
- Trigger: Any update to untyped JSON fields without corresponding type guard in client code
- Workaround: None currently; need runtime validation
- Severity: Medium-High (silent data corruption possible)

## Security Considerations

**No Input Validation on Admin API Endpoints:**
- Risk: Admin endpoints (`/api/races`, `/api/classes`, `/api/items` implied) lack validation; direct fetch calls in AdminPanel with no error details
- Files: 
  - `src/components/admin/AdminPanel.tsx:119-125` (raw fetch without schema validation)
  - `src/app/api/characters/route.ts` (has Zod validation, but admin routes not present)
- Current mitigation: Assumed to be middleware-protected (auth check on route), but no per-field validation
- Recommendations: 
  - Add Zod schemas for all admin entity mutations (races, classes, items)
  - Validate all admin routes with auth middleware AND input schemas
  - Add error logging/monitoring for malformed admin requests

**Supabase Auth Token in Environment:**
- Risk: `NEXT_PUBLIC_SUPABASE_ANON_KEY` is public, but used in server-side auth. Ensure it's truly scoped to anon operations only
- Files: `src/app/api/characters/route.ts:36-39`, `src/components/admin/AdminPanel.tsx` (creates server client)
- Current mitigation: Anon key is by design limited; server-side user verification happens
- Recommendations: Audit Supabase RLS (Row Level Security) policies to ensure users can only access their own characters

**Missing Error Details in Admin Operations:**
- Risk: AdminPanel catches all errors and shows generic "Erro ao salvar. Tente novamente." — attackers see same message as legitimate validation failures
- Files: `src/components/admin/AdminPanel.tsx:138-139`
- Current mitigation: None
- Recommendations: Log detailed errors server-side; return safe error codes to client; add server-side audit trail for admin mutations

## Performance Bottlenecks

**Large Components Without Code Splitting:**
- Problem: CharacterSheet.tsx is 1,344 lines; EquipmentSheet.tsx is 709 lines; no lazy loading or suspension boundaries visible
- Files: `src/components/character-sheet/CharacterSheet.tsx`, `src/components/character-sheet/EquipmentSheet.tsx`
- Cause: All character creation UI in single component tree; React Query not present for data fetching
- Improvement path: 
  - Split wizard steps into separate lazy-loaded route segments
  - Add Suspense boundaries per major section
  - Consider refactoring wizard orchestration to Next.js App Router pages instead of component state

**No Caching Strategy for Catalog Data:**
- Problem: Each character creation loads all races/classes/items from DB or fallback; no cache headers or client-side persistence
- Files: `src/lib/data/fallbackCatalog.ts` (local fallback only), API routes assume fresh fetches
- Cause: Data rarely changes; no caching mechanism visible
- Improvement path: 
  - Add LRU cache to `src/lib/prisma.ts` for catalog queries
  - Set Cache-Control headers on catalog API endpoints (immutable for version-tagged data)
  - Consider pre-baking fallback catalog into build

**Untyped JSON Fields in Prisma:**
- Problem: `specialAbilities`, `proficiencies`, `levelFeatures`, `properties`, `notes` are untyped JSON; every use requires runtime parsing
- Files: `prisma/schema.prisma` (lines 32, 59, 61, 104, 165)
- Cause: Schema flexibility chosen over type safety
- Improvement path: 
  - Create Zod schemas for each JSON payload
  - Add discriminated union types for polymorphic data (e.g., different ability types)
  - Consider breaking into separate tables where structure is stable

## Fragile Areas

**Character Store State Synchronization:**
- Files: `src/store/character-store.ts`
- Why fragile: 
  - Multiple state slices manage interdependent data (flexibleRacialBonuses, classTrainedSkills, intTrainedSkills, resolvedChoices, classAbilitiesChoices)
  - `revertClassAbilities()` function (line 514) manually purges multiple sub-states to prevent "orphaned" effects; deletion is imperative, not derived
  - If a new grant type is added (e.g., origin grant) and not included in revert logic, wizard can leave inconsistent state
  - No single source of truth for "what effects are currently active"
- Safe modification: 
  - Every action that injects effects (origin, arcanePath) must have corresponding revert logic
  - Create a `validateStateConsistency()` function to detect orphaned items/bonuses
  - Consider deriving all transient state (crafted items, bonus spells) from `resolvedChoices` instead of storing separately
- Test coverage: `src/store/character-store.test.ts` covers revert idempotency, no-accumulation of items (kit-*/origin-*/arcana-*), power reset on god switch, and anti-duplication skill invariant. `validateStateConsistency()` still does not exist (future improvement).

**Circular Grant Dependency Risk:**
- Files: `src/lib/engine/character.ts`, `src/lib/engine/grants.ts`, `src/lib/engine/devotion.ts`, `src/lib/engine/conditions.ts`
- Why fragile: 
  - character.ts imports grants.ts, resolveGrants, maxPM, maxCircle (all from grants)
  - devotion.ts is imported by character.ts and store
  - conditions.ts is imported by character.ts
  - If conditions.ts ever needs to import from grants, circular dependency emerges
  - No clear layer separation enforced
- Safe modification: 
  - Keep conditions.ts as leaf (imports nothing from engine, only types)
  - Never import character.ts from grants.ts (current: only types imported — maintain this)
  - Document the "pipeline flow" explicitly in character.ts comment at top

**Hardcoded Tier / Scaling Logic:**
- Files: `src/lib/engine/grants.ts:95-101` (tierOf function), `src/lib/engine/character.ts:177-182` (overload penalty)
- Why fragile: 
  - Tier bands (1-4, 5-10, 11-16, 17-20) are hardcoded; if T20 rules change tier progression, entire system breaks
  - Overload penalty (2) has no table/enum reference
- Safe modification: 
  - Extract tier bands to `src/lib/constants/` or RULESET
  - Move penalty values to a game balance constants file
- Test coverage: **PARTIAL** — `src/lib/engine/grants.test.ts:50-60` tests tierOf() function thoroughly (all tier boundaries). Overload penalty hardcoded value still lacks test; add constant + test snapshot.

**Devotion / DivineSpellcasting Feature Coupling:**
- Files: `src/lib/engine/devotion.ts`, `src/lib/engine/character.ts` (usages)
- Why fragile: 
  - Devotion grants are resolved and folded into spell list via hasDivineSpellcasting flag
  - If a new power type (e.g., ritual spells, concentration-free spells) is added, must update devotion.ts AND character.ts derivation
  - UI (DevotionSelection.tsx) tightly couples to power ID strings
- Safe modification: 
  - Create a formal GrantType enum/discriminator for all grant kinds
  - Centralize grant type handling in resolveGrants()
  - Add end-to-end test: select devotion → derive character → verify spell list includes divine spells

## Scaling Limits

**Database Queries on Character Loading:**
- Current capacity: CHARACTER_INCLUDE includes full race, classes (with class def), and inventory joins — 3 extra queries per character load
- Limit: As character count grows, N+1 risks if switching between characters frequently
- Scaling path: 
  - Add query caching layer (redis or in-process LRU) for race/class defs
  - Use Prisma `@relation` with explicit include depth limits
  - Monitor for slow queries in production

**Comprehensive Test Suite Now in Place:**
- Current capacity: Full Vitest coverage on core calculation engine, state mutations, and grant resolution
- Status: Tests exist for:
  - Character derivation pipeline (base → final → stats, load/overload, PM)
  - Grant resolution (stacking, dedup, choices, recursion with cycle guard)
  - State reversion (idempotency, no accumulation)
  - Conditions evaluation (intrinsic and situational)
  - Inventory item resolution
- Remaining gaps:
  - Devotion power count limits (not explicitly tested)
  - Multiclass progression edge cases
  - Full end-to-end UI wizard flow

## Dependencies at Risk

**Prisma Version Pinned to 5.22.0 with Legacy Peer Deps Required:**
- Risk: Memory noted "npm needs --legacy-peer-deps" — suggests peer dependency conflicts
- Files: `package.json:20`, implicit in build setup
- Impact: Blocks upgrade path; may cause issues with @prisma/client updates
- Migration plan: 
  - Run `npm ls` to identify conflicting peer deps
  - Evaluate if any can be upgraded
  - If not, document the peer dep conflict and plan migration timeline

**Zustand Store Without DevTools Integration:**
- Risk: No debugging tools for state changes in dev; hard to diagnose state corruption
- Files: `src/store/character-store.ts` (uses immer middleware but no devtools)
- Impact: When state drifts (e.g., phantom orphaned items), no audit trail
- Migration plan: Add Zustand devtools middleware in dev mode

**Tailwind v4 with Tailwind v3 Dependency:**
- Risk: `package.json` lists both `tailwind@^4.0.0` (main dep) and `tailwindcss@^3.4.0` (dev)
- Files: `package.json:34, 48`
- Impact: Unclear which version is active; CSS generation may fail or produce unexpected output
- Fix: Choose v3 or v4 consistently; remove the other

## Missing Critical Features

**No Data Persistence Layer Between Sessions:**
- Problem: Character state lives in Zustand store in memory; closing tab loses all unsaved work
- Blocks: Players cannot safely close and resume creation
- Impact: UX friction; lost work frustration
- Fix: Implement localStorage backup of character state; add "autosave" with dirty flag

**No Undo/Redo for Wizard Steps:**
- Problem: Reverting a single step (e.g., "oops, picked wrong origin") forces full wizard reset
- Blocks: Efficient character editing
- Impact: Players must restart from attributes if they change mid-creation
- Fix: Implement undo stack per wizard section

**No Multiclass Support in UI:**
- Problem: UI assumes single class (primaryClass = character.classes[0]); multiclass data stored but never edited
- Blocks: Creating multiclass characters in UI
- Impact: Multiclass feature is dead code
- Fix: Add multiclass wizard step or dedicated multiclass panel

## Test Coverage Gaps

**Character Derivation Pipeline Untested:**
- What's not tested: Full pipeline from baseAttributes → finalAttributes → modifiers → stats (maxLoad, maxPM, etc.)
- Files: `src/lib/engine/character.ts`, `src/lib/engine/grants.ts`
- Risk: Changes to grant resolution break silently; order-of-operations bugs not caught
- Priority: **High**
- **Status (2026-06-08): RESOLVED** — `src/lib/engine/character.test.ts` (deriveCharacter: atributos base→final, carga/sobrecarga, PM, PoC integração) + `src/lib/engine/grants.test.ts` + `src/lib/utils/character-calculator.test.ts`. Core game mechanic covered.

**Grant Resolution Edge Cases:**
- What's not tested: 
  - Stacking of same grant type (e.g., multiple +1 DEX grants)
  - Conflict resolution when different sources grant conflicting values
  - Missing choice resolution (pending choices flowing through)
  - Conditional grant evaluation order
- Files: `src/lib/engine/grants.ts:180-300` (resolveGrants function)
- Risk: Silent calculation errors in character stats
- Priority: **High**
- **Status (2026-06-08): RESOLVED** — `src/lib/engine/grants.test.ts` covers stacking of same attribute, skill dedup, pending choice/collision, ability recursion with cycle guard. `src/lib/engine/character.test.ts` covers conditional evaluation order (intrinsic active/false, situational) and resistance stacking across sources.

**State Reversion Idempotency:**
- What's not tested: Calling `revertClassAbilities()` twice in a row leaves same state; orphaned items don't accumulate
- Files: `src/store/character-store.ts:514-536`
- Risk: UI allows user to toggle back-and-forth, each revert piles up garbage state
- Priority: **High**
- **Status (2026-06-08): RESOLVED** — `src/store/character-store.test.ts` proves idempotency of `revertClassAbilities()` and finalize→revert→re-finalize cycle. **Fix applied:** `applyArcanePathEffects()` now zeroes `bonusSpellsLimit` before re-injecting (rebuilds effect instead of accumulating), making the effect self-idempotent without relying on finalize guard.

**Devotion / Power Selection:**
- What's not tested: 
  - Switching gods clears old powers ✓
  - Power count limits enforced
  - Divine spells merged into spell list correctly
  - Energy choice persisted/reverted
- Files: `src/lib/engine/devotion.ts`, `src/store/character-store.ts` (devotion actions)
- Risk: Devotion system allows illegal power combinations undetected
- Priority: **Medium**
- **Status (2026-06-08): PARTIAL** — `src/store/character-store.test.ts:140-147` covers god-switch power reset. Power count limits and energy choice not explicitly tested. Recommend: add test for maxPowersPerLevel validation and energy choice round-trip.

**Inventory Load Calculation:**
- What's not tested: creationInventory + equipped items + tibares = totalLoad; overload penalty applied
- Files: `src/lib/engine/character.ts:260-280` (load calculation)
- Risk: Load penalty incorrect, affecting AC and skill checks
- Priority: **Medium**
- **Status (2026-06-08): RESOLVED** — `src/lib/engine/character.test.ts:114-136` tests maxLoad calculation (base + STR modifier) and overload detection/penalty. `src/lib/engine/inventory.test.ts` covers item grant resolution and effective inventory assembly.

---

*Concerns audit: 2026-06-08*
