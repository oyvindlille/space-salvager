# Space Salvager — Implementation Plan (v1.0)

This plan turns `spec.md` into a buildable roadmap. It is organized into sequential phases, each ending in a playable/verifiable milestone. Every phase lists: goals, concrete deliverables, data/schema work, and exit criteria. Later phases assume earlier ones are done, but within a phase, workstreams marked "(parallelizable)" can proceed independently.

Every actionable item below is a checkbox — check it off (`- [x]`) only once it's actually implemented and verified, not just started. Update this file as work lands so it stays an accurate progress tracker, not just a plan.

**Status at a glance:** Phase 0 (scaffolding) essentially done; Phase 1 (architecture foundations) nearly done — all 10 config domain schemas exist and validate a full starter data set at boot, the Svelte↔Phaser bridge and three Svelte stores are wired, Stats model, seeded RNG, and the full save system (schema/Dexie/migrations/SaveManager) are implemented and now wired into real app lifecycle events (`saveOrchestrator` loads on boot, autosaves every 30s, and saves on pause/quit/tab-close). A minimal ECS skeleton (`ComponentRegistry` + Health/Movement/WeaponMount components + Movement/Damage/Weapon systems) also landed. Remaining in Phase 1: the Playwright/CI items tracked under Phase 0 (Collision/XPPickup/StatusEffect as standalone systems were absorbed directly into `GameScene`'s Arcade Physics wiring in Phase 2 rather than split out — see note there). **Phase 2 (MVP run loop) is now functionally complete and manually verified end-to-end** (drag-to-move a run to death, level up, see an accurate summary, start a second run cleanly). **Phase 3 (full combat content) is now done**: all 10 weapon types are implemented and playable, weapons level 1-5 with per-level damage/cooldown curves and can evolve (artifact-gated, see spec.md's note on the single-weapon-vs-fusion divergence), Kamikaze/Swarm enemy behaviors and a per-spawn Elite affix system are wired in, a boss framework interprets `BossConfig.phases[].patterns` into real projectile-spread/laser-sweep/missile-barrage attacks triggered by `WaveConfig.bossTrigger`, wave difficulty now fully consumes `DifficultyScalingConfig`'s per-minute curves plus `eliteChance`/`difficultyMultiplier`, and a stopgap `ArtifactSystem` auto-equips the owned artifact set at run start. Shield/armor damage mitigation and all four previously-no-op special upgrade effects (fixed while touching this code in an earlier slice of the phase) remain wired in. Known simplifications (single boss per run, no boss intro UI, elites are a stat-affix not a distinct mini-boss, artifacts don't yet enforce the 3-equipped cap) are documented in the Phase 3 section below. Phases 4-9 not started.

Guiding rules carried from `spec.md` / `CLAUDE.md` throughout every phase:

- Data-driven: no hardcoded weapon/enemy/boss/artifact/upgrade/wave numbers — everything in JSON, loaded and validated at boot.
- Svelte owns UI chrome; Phaser owns gameplay only. The boundary is a typed event/store bridge, never direct DOM manipulation from Phaser or direct Phaser calls from Svelte internals.
- Game must be fully playable offline; Supabase/Firebase/AdMob are additive, never blocking.
- No hard/premium currency, ever.

---

## Phase 0 — Repo Scaffolding & Tooling ✅ (mostly done)

**Goal:** Empty repo → running dev server with a blank Svelte shell that boots a blank Phaser canvas.

1. Init tooling
   - [x] `npm create vite@latest` with `svelte-ts` template (scaffolded via a scratch dir, merged in).
   - [x] Add ESLint (flat config, `typescript-eslint` + `eslint-plugin-svelte`) + Prettier + `svelte-check`.
   - [x] Add Vitest for unit tests.
   - [ ] Add Playwright (or `@vitest/browser`) as a proper project dependency for integration/e2e smoke tests (only used ad hoc via `npx` so far to verify Phase 0 — not wired into `package.json`/CI yet).
   - [x] Add `package.json` scripts: `dev`, `build`, `preview`, `lint`, `typecheck`, `test`, `test:watch`.
2. [x] Directory scaffold (per `CLAUDE.md`):
   ```
   src/app/{ui/{components,dialogs,pages},stores,services}
   src/game/{scenes,entities,systems,components,weapons,enemies,bosses,upgrades,waves,economy,save,audio,particles,config,utils}
   assets/{sprites,audio,fonts}
   docs/
   ```
3. Install core deps:
   - [x] `phaser`, `svelte`, `dexie`, `howler`, `@supabase/supabase-js`, `zod`.
   - [ ] `nanoid` (ids) — not yet needed, add when first entity/save-record id is created.
4. [x] Path aliases (`$app/*`, `$game/*`, `$lib/*`) in `vite.config.ts` + `tsconfig.json`. (No separate `$config/*` — config code lives under `$game/config`.)
5. Git hygiene:
   - [x] `.gitignore`.
   - [x] Commit convention note in `CLAUDE.md` (commit-workflow + no-co-author sections added).
6. [ ] CI skeleton (GitHub Actions or equivalent): typecheck + lint + unit tests on push. Mobile build steps deferred to Phase 8.

**Exit criteria:**

- [x] `npm run dev` shows a Svelte page that mounts a Phaser `Game` instance in a `<canvas>` inside a portrait-locked, responsive container.
- [x] `npm run build`, `lint`, `typecheck`, `test` all pass.
- [x] Manually verified end-to-end (headless browser): canvas renders, config fetch succeeds, drag-to-move works.

---

## Phase 1 — Core Architecture Foundations (in progress)

**Goal:** The load-bearing abstractions every later system depends on: config loading/validation, the Svelte↔Phaser bridge, the ECS-ish entity/component/system pattern, save system skeleton, and the RNG/determinism strategy.

### 1.1 Config-driven data layer (parallelizable)

- [x] Define TypeScript types + Zod schemas for every config domain: `WeaponConfig`, `EnemyConfig`, `BossConfig`, `ArtifactConfig`, `UpgradeConfig`, `WaveConfig`, `DifficultyScalingConfig`, `EconomyConfig`, `ResearchNodeConfig`, `SectorConfig` — all in `game/config/schemas.ts`, with a shared `statModifier`/`special` effect union reused by artifacts/upgrades/research nodes.
- [x] `game/config/loader.ts`: loads and validates JSON against Zod schemas at boot, throws a fatal, descriptive error on any invalid file. Wired for all 10 domains via a domain→schema map (`BootstrapScene` fetches each from `public/config/*.json` — `assets/` is reserved for pipeline-processed art/audio source per Phase 8).
- [x] `game/config/registry.ts`: in-memory indexed registry (`Map<id, T>`) — generic `ConfigRegistry<T>`, unit-tested.
- [x] Establish JSON schema conventions: stable string `id` + `version` field, no computed/derived fields.
- [x] Author a full starter data set: 2 weapons, 3 enemies, 1 boss (3 phases), 2 artifacts, 10 upgrades, 2 waves, plus one difficulty-scaling/economy config and 12 research nodes (one per branch) and 5 sectors — enough to unblock Phase 2 content work. Verified end-to-end in a headless browser: all 10 files fetch and validate at boot with zero console errors.

### 1.2 Svelte ⇄ Phaser bridge

- [x] `app/services/gameBridge.ts`: typed event bus (hand-rolled), the ONLY communication channel between the two worlds. Currently defines `start-run`/`pause`/`resume`/`quit-to-menu` commands and `game-ready`/`hud-tick`/`run-ended` events — extend with `select-upgrade`, `player-stats-changed`, `level-up`, `boss-spawned`, `wave-changed` as those systems land.
- [x] Svelte stores (`app/stores/`): `runStore` (in-run HUD state, driven by bridge events), `playerStore` and `metaStore` (persistent Player/Inventory/Statistics records, loaded from Dexie via a `load()` call) — created, but no UI binds to them yet and nothing calls `load()` on app boot.
- [x] `PhaserHost.svelte`: mounts/destroys the Phaser `Game` instance inside a portrait-locked parent using `Scale.FIT`.
- [x] Ownership decided and documented: Phaser owns gameplay state during a run; Svelte owns meta/progression + persistence orchestration; single `run-ended` payload hands off results (no chatty per-frame sync).

### 1.3 Entity/Component/System skeleton (game/)

- [x] Lightweight custom ECS: `game/entities/componentRegistry.ts` (`ComponentRegistry<T>`, keyed by entity id, unit-tested) plus plain-data components (`HealthComponent`, `MovementComponent`, `WeaponMountComponent`) in `game/entities/components.ts`. _(`GameScene`'s placeholder ship still moves via ad hoc logic — wiring it onto this ECS is a Phase 2 task once real entities exist.)_
- [~] Systems as plain `update(dt)` classes: `MovementSystem` ✅, `WeaponSystem` ✅ (cooldown ticking), `DamageSystem` ✅ (apply/clamp/isDead) — all pure and unit-tested. `CollisionSystem`, `XPPickupSystem`, `StatusEffectSystem` deferred to Phase 2/3 since they need Phaser Arcade Physics overlap groups that don't exist until the MVP run loop lands.
- [x] Core `Stats` model (base + additive + multiplicative modifier layers): `finalStat = (base + sum(flat)) * product(1 + percent)`. Implemented as `game/systems/stats.ts` (`Stat`, `StatSheet<K>`, `createPlayerStatSheet`) covering all 14 `PlayerStatKey`s from `spec.md`, unit-tested.
- [x] Deterministic RNG: seeded PRNG (`game/utils/rng.ts`, mulberry32 via `createRng(seed)`, plus `rngInt`/`weightedPick` helpers for upgrade rarity rolls), unit-tested. Seed-per-run storage lands with `RunSystem` in Phase 2.

### 1.4 Save system skeleton

- [x] `game/save/schema.ts`: versioned save shape (`SAVE_VERSION`) covering Player, RunHistory, Inventory, Artifacts, Settings, Achievements, Statistics, each with a `createDefault*Record` factory.
- [x] `game/save/dexie.ts`: Dexie database definition (`SpaceSalvagerDatabase`) with one table per store, `.version(1).stores(...)`, smoke-tested against `fake-indexeddb`.
- [x] `game/save/migrations/`: `migrateToLatest(fromVersion, data)` runner keyed by from-version, currently an empty map since `SAVE_VERSION` is still 1 — the first real migration function lands whenever it's next bumped.
- [x] `game/save/saveManager.ts`: `SaveManager` — 30s autosave interval + a `save()` entry point for explicit triggers (pause, exit, purchase, death), single in-flight guard that coalesces concurrent calls into one follow-up save. Unit-tested, and now wired end-to-end via `app/services/saveOrchestrator.ts`: loads `playerStore`/`metaStore` from Dexie on boot, starts autosave with a real Dexie-writing `persist()`, and triggers an explicit save on the bridge's `pause`/`quit-to-menu` commands and on `beforeunload`. Purchase/death triggers land with their respective systems in Phase 2/4/6.
- [x] Local-first: schema carries `updatedAt`/`localRevision` fields up front so Phase 7 cloud sync doesn't require a migration.

**Exit criteria:**

- [x] A `Bootstrap` scene loads and validates all starter JSON.
- [x] An empty `GameScene` runs a draggable placeholder ship using the bridge for start/pause wiring (pause/resume commands are wired; not yet exercised by real UI).
- [x] Closing/reopening the app preserves a trivial piece of state via Dexie — `App.svelte` calls `initSaveOrchestrator()` on mount, which loads `playerStore`/`metaStore` (seeding defaults into Dexie on first launch) and wires `SaveManager` to autosave + pause/quit/`beforeunload` triggers.

---

## Phase 2 — Minimum Viable Run Loop ✅ (functionally complete)

**Goal:** A genuinely playable 5-minute run: move, auto-fire, kill enemies, gain XP, level up, choose upgrades, die, see a results screen. No meta progression spending yet (Credits are just tallied).

- [x] **Controls**: single-finger drag-to-move — pure `InputSystem.computeVelocity` (`game/systems/inputSystem.ts`, unit-tested) translates a drag target into a velocity vector; `GameScene` applies it to the ship's Arcade body with `setCollideWorldBounds(true)` for play-bounds clamping. Ship auto-rotates to face its velocity heading (facing-velocity, the simpler default per the original note) with a small heading-indicator rectangle since the ship is still a placeholder circle (real sprite art lands in Phase 8).
- [x] **Weapon firing**: `WeaponSystem.tick` (pre-existing from Phase 1) drives cooldowns; `GameScene` reads the equipped `WeaponConfig`, auto-targets the nearest enemy, and fires pooled projectiles (`CirclePool` — manual acquire/release object pool, no per-shot allocation) with damage/crit resolved against the Stats model.
- [x] **Enemies (Scout, Tank, Shooter)**: `EnemyConfig`-driven spawns (added an `xpReward` field to the schema/content for this), picked via `WaveSystem` (`game/systems/waveSystem.ts`, unit-tested pure spawn-timing/mix logic) and a `SeekPlayer` AI (`updateEnemyAi` — every enemy accelerates straight at the player each frame).
- [x] **Collision & damage**: three Arcade Physics overlap wires in `GameScene.create()` (projectiles↔enemies, enemies↔player with a 500ms contact-damage cooldown, XP orbs↔player), calling the existing `DamageSystem` for apply/clamp/isDead. _(Note: plan originally called for separate `CollisionSystem`/`XPPickupSystem`/`StatusEffectSystem` classes — for the MVP these stayed as `GameScene` methods calling into `DamageSystem`/`LevelSystem` directly, since Phaser's overlap callbacks are inherently scene-coupled; revisit extracting pure logic out if Phase 3's status-effect timers want to share it.)_
- [x] **XP & leveling**: XP orbs pooled and dropped on enemy death, magnet toward the player once within the `pickupRadius` stat, `LevelSystem` (`game/systems/levelSystem.ts`, unit-tested) accumulates XP against `xpToNextLevel(level)` and reports level-ups (including multi-level jumps from one gain), `GameScene` fires the `level-up` bridge event.
- [x] **Upgrade choice UI**: `UpgradeChoiceDialog.svelte` (`app/ui/dialogs/`) triggered by `level-up`, offers 3 upgrades weighted by rarity via `rollChoices` (`game/systems/upgradeSystem.ts`, pure + unit-tested), applies the chosen upgrade's stat modifiers to the Stats model via the `select-upgrade` bridge command. **Hard-pauses via `this.physics.world.pause()`** — found via manual verification that gating only `GameScene.update()` was not enough, since Arcade Physics steps (including overlap callbacks) run independently of the scene's own update loop and would otherwise keep damaging the player while the dialog was open.
- [x] **Death & run summary**: on player HP ≤ 0, `RunSystem` (`game/systems/runSystem.ts`) finalizes run stats, `GameScene` computes Credits via the pure `calculateCredits` formula (`game/economy/creditsFormula.ts`, unit-tested) and emits `run-ended`; `RunSummaryPage.svelte` displays it, and `app/services/runResultService.ts` writes a `RunHistory` record, credits the player's `Credits`, and folds results into `Statistics` — all in Dexie, verified to persist across a page reload.
- [x] **HUD**: `Hud.svelte` (`app/ui/components/`) bound to the extended `hud-tick` event (hp/xp/level/elapsedMs/wave), throttled to every 100ms rather than every physics frame.

**Testing focus:** Unit tests added for `LevelSystem`/`xpToNextLevel`, `rollChoices` rarity-distribution (statistical, 2000-sample), `WaveSystem` spawn timing, `calculateCredits`, and `InputSystem`. Save-on-death path and second-run restart verified manually end-to-end in a headless browser (Playwright): drag-to-move works, a full run reaches Wave 2, a level-up dialog appears and genuinely freezes gameplay (HP confirmed unchanged while open), death produces an accurate summary (kills/damage/credits), Credits persist to Dexie, and starting a second run resets cleanly with no leftover enemies/state.

**Known simplifications to revisit:** loadout selection is a single hardcoded starting weapon (`pulse_cannon`) via a stopgap "Start Run" button in `App.svelte` — real weapon selection lands with Phase 5's Loadout page; a multi-level-up gain only ever surfaces one upgrade dialog (any additional level-ups from the same XP gain are silently applied instantly with no choice) — acceptable for MVP volumes but worth a queue if XP gain scaling makes double-level jumps common; shield/armor stats exist on the Stats model but aren't yet consumed as damage mitigation (contact/projectile damage applies straight to health) — full mitigation math is Phase 3 scope.

**Exit criteria:** ✅ Can start a run, survive multiple minutes against 3 enemy types, level up with real upgrade choices affecting gameplay (fire rate/movement speed/pickup radius/crit/etc. all wired to the Stats model), die, and see accurate run stats (verified: 1:25 survived, wave 2, 48 kills, 1244 damage, 126 credits in one manual run). Frame-rate/throttled-CPU profiling not yet done — defer to a dedicated perf pass once Phase 3 content raises entity counts.

---

## Phase 3 — Full Combat Content: Weapons, Bosses, Waves, Artifacts ✅ (done, with noted simplifications)

**Goal:** Fill out the combat systems spec describes, still single-sector, still no meta progression spend.

- [x] **All 10 weapons** (Pulse Cannon, Laser Beam, Railgun, Tesla Coil, Drone, Missiles, Flamethrower, Gravity Orb, Orbital Laser, Nano Swarm) — `weaponConfigSchema` is now a Zod discriminated union on `type` (`projectile`/`beam`/`chain`/`drone`/`missile`/`flamethrower`/`gravity`/`orbital`/`swarm`), each with its own bespoke fields. `GameScene.fireWeapon` dispatches by type to one method per behavior; every mount in the ECS `weapons` `ComponentRegistry` (not just the player's) is ticked generically by the existing `WeaponSystem`, which is also what makes the `gain_drone` upgrade's companion drones work — they're just a second mount. Targeting/geometry math (nearest, within-radius, within-cone, within-segment for beams/orbital blades, chain-lightning walk, orbit position, homing-turn steering) is pure and unit-tested in `game/systems/weaponMath.ts`; persistent orbiting visuals (drone/swarm/orbital) share an `OrbitalRig` helper (`game/weapons/orbitalRig.ts`) built on the existing `CirclePool` pattern. Content authored in `public/config/weapons.json` (10 player-selectable weapons + an internal `combat_drone` used only by the `gain_drone` companion, not offered as a loadout choice). Verified end-to-end in a headless browser: all 10 weapon ids fire for several seconds with zero console errors, and a real drag-controlled run shows XP accumulating (kills → orb drops → pickup) with the default Pulse Cannon.
- [x] **Weapon leveling 1-5 + evolutions**: `WeaponConfig` carries `maxLevel`/`perLevelDamagePct`/`perLevelCooldownReductionPct` plus an optional `evolution: { evolvedWeaponId, requiresArtifactId }` (pure math in `game/systems/weaponLeveling.ts`, unit-tested — `computeLevelMultipliers`/`levelUpWeapon`/`canEvolve`). `WeaponMountComponent` now carries a `level`; a new "Weapon Mastery" upgrade's `level_up_weapon` special effect levels the player's own mount (never a companion drone) and, once at max level with the required artifact equipped, evolves it in place (new `weaponId`, level reset to 1, old orbiting rig dropped so `ensureRig` rebuilds one matching the new shape). Content: `pulse_cannon` evolves into `pulse_cannon_mk2` if `quantum_battery` is equipped. Per spec.md's note, this is a single-weapon evolution keyed on an artifact requirement, not the two-weapon/module fusion the spec's "Laser V5 + Critical Module V5 → Prism Laser" example implies — revisit if that fusion mechanic is wanted.
- [x] **Remaining enemy types** (Kamikaze, Swarm) **+ Elite affix system**: `EnemyConfig` gained `behavior` (`seek`/`kamikaze`) and `groupSize` fields; Kamikaze detonates once on contact (dealing its contact damage, then dying) instead of the shared repeat-contact-damage cooldown, Swarm spawns `groupSize` copies per mix pick. Elite is implemented as a per-spawn affix roll (`game/systems/eliteSystem.ts`, unit-tested `rollIsElite`/`applyEliteAffix`) using `WaveConfig.eliteChance` plus a difficulty-scaled bonus, multiplying health/damage/xp via a new `DifficultyScalingConfig.eliteAffix` and giving the sprite a distinct tint/larger radius — not a distinct "mini boss" enemy config as spec.md's Enemy Types list suggests (see spec.md note); revisit if Elites should get unique behavior beyond stat scaling.
- [x] **Boss framework**: `game/systems/bossPatterns.ts` (pure, unit-tested) interprets `BossConfig.phases[].patterns` — `selectActivePhase` picks the phase by current hp fraction against `hpThreshold`, `pickPattern` rolls one of that phase's pattern ids (seeded rng), and `resolveBossPattern` turns `projectile_spread`/`laser_sweep`/`missile_barrage` into fan angles or an instant-range hit-check. `GameScene.updateBossAi` fires on `BossConfig.attackIntervalMs`, spawning boss projectiles through their own pool/group (overlapped against the ship) or applying `laser_sweep`'s guaranteed-hit-in-range damage directly; `missile_barrage` reuses the existing homing-missile update loop, generalized (`resolveTargetPosition`) to target the player as well as enemies. `WaveConfig.bossTrigger` spawns the boss (from the single boss in the registry — still single-sector/single-boss content) when that wave is reached, scaling its health by the same per-minute difficulty curve as everything else. `summons`/`shield phases`/`area denial` patterns from spec.md aren't implemented — the registry has room to add them later without changing the dispatch mechanism.
- [x] **Wave system v2**: `WaveSystem.tick` now takes a `spawnRateMultiplier` (from `DifficultyScalingConfig.perMinute.spawnCountPct` via `game/systems/difficultyScaling.ts`'s pure, unit-tested `computeDifficultyScale`) that speeds up only the spawn-interval clock, keeping wave duration accurate. `WaveConfig.eliteChance`/`bossTrigger`/`difficultyMultiplier` and every `DifficultyScalingConfig.perMinute` field are now consumed by `GameScene` (elite rolls, boss triggering, and health/damage/spawn-rate/elite-chance/boss-health scaling all wired in) — nothing from the Phase 1 schema is unused anymore.
- [x] **Artifacts**: `game/systems/artifactSystem.ts` (`applyArtifactEffects`, unit-tested) applies an artifact's `statModifier` effects to the Stats model exactly like upgrades do. `GameScene.startRun` resolves the equip set from the `start-run` bridge command's new `artifactIds` payload, defaulting to auto-equipping every artifact in the content registry when absent (the Phase 4 stopgap named in this phase's brief, since there's no Inventory/Artifact Vault UI yet); the default Inventory record now seeds the two starter artifacts (`broken_ai_core`, `quantum_battery`) as owned+equipped so a fresh save exercises this end-to-end, and `App.svelte` forwards `metaStore`'s `equippedArtifactIds` on start-run. Per spec.md's note, this auto-equip-all stopgap doesn't yet enforce the "equips 3" cap — that belongs to Phase 4's real equip-slot UI.
- [x] **Status/complex effects (partial)**: `StatusEffectSystem` (`game/systems/statusEffectSystem.ts`, unit-tested) implements shared burn-over-time bookkeeping (refresh-not-stack, per-entity, cleared on death), wired to the Flamethrower's cone hit. Slow and chain-shock-as-a-status (Tesla Coil's chain is currently resolved as instant multi-target damage, not a status/DoT) are not implemented — revisit if a future weapon/enemy needs them.
- [x] **Fixed two Phase 2 known-simplifications while touching this code**: the four `special`-kind upgrade effects (`extra_projectile`, `projectile_bounce`, `explode_on_death`, `gain_drone`) were silent no-ops in `applyUpgrade` — all four now do something (extra projectile count, single bounce-to-nearest-enemy, on-death AoE, permanent companion drone mount). Shield/armor mitigation now exists (`DamageSystem.applyMitigatedDamage` / pure `resolveMitigatedDamage`, unit-tested) and is used for the one current player-damage source (enemy contact damage, now including boss contact/projectile damage); shield does not yet regenerate over time (no regen loop implemented — armor/shield were previously wired to stats but never consumed by damage math at all).

**Testing focus:** `weaponMath.ts` (18 unit tests: nearest/radius/cone/segment/chain/orbit/homing), `statusEffectSystem.ts` (8 unit tests), `damageSystem.ts` mitigation math (7 unit tests), plus this slice's additions: `eliteSystem.ts` (4 tests: roll distribution + affix math), `difficultyScaling.ts` (3 tests: no-op at t=0, linear scaling, floor clamp), `weaponLeveling.ts` (7 tests: multiplier curve, clamping, evolution eligibility), `bossPatterns.ts` (10 tests: phase selection, pattern pick, spread angles, range check, pattern resolution), `artifactSystem.ts` (2 tests). 108 unit tests total, all green. Manually verified end-to-end in a headless browser (Playwright, ad hoc via `npx` per this plan's established pattern) with temporarily shortened wave durations to exercise the full arc quickly: artifacts equip and apply on `start-run` (confirmed via log of the resolved `equippedArtifactIds`), elites spawn with scaled health/damage/xp and the difficulty-scale multipliers visibly grow over elapsed time, wave_3's `bossTrigger` spawns the boss and its `projectile_spread` pattern fires on schedule, and the run-ended flow still completes correctly (summary showed Wave 3 reached, boss encountered, accurate kills/damage/credits) after the player died to the compressed-timeline enemy density. Weapon leveling/evolution wasn't hit in that particular timed run (no level-up happened to roll "Weapon Mastery" before death) but is covered by `weaponLeveling.test.ts`'s multiplier/evolution-eligibility math and by code review of the `levelUpPlayerWeapon` wiring.

**Known simplifications to revisit:** weapon type dispatch lives as ~15 private methods on `GameScene` rather than a `WeaponBehavior` interface/registry per weapon type as originally sketched — the config-driven `type` dispatch achieves the same "adding a weapon is mostly data" goal without the extra indirection, but revisit if `GameScene` keeps growing. Orbital/swarm/gravity/beam VFX are a single reused circle color with no dedicated art (expected — art lands in Phase 8). A newly-created rig (drone/swarm/orbital) misses its very first tick's effect because `updateRigs` runs before that frame's `ensureRig` call creates it — cosmetic, self-corrects next frame. Boss support is single-boss-per-run (one entry in `bosses.json`, spawned unconditionally on the `bossTrigger` wave) with no boss intro/telegraph UI (bridge emits `boss-spawned`/`boss-defeated`, nothing in the Svelte shell subscribes yet — an intentional stub per this phase's scope) and only 3 of the 6 boss mechanics spec.md lists (`projectile_spread`/`laser_sweep`/`missile_barrage`; no summons/shield-phases/area-denial). Elite is a stat-affix roll on a normal enemy, not the distinct "mini boss" spec.md's Enemy Types section describes. Artifacts auto-equip everything in the registry rather than enforcing spec's "equips 3" cap, since there's no Phase 4 equip-slot UI yet to enforce it against. Boss pattern shape constants (spread count/angle, missile-barrage count/spread) are fixed values in `bossPatterns.ts` rather than config fields, following the same precedent as the existing `EXPLODE_ON_DEATH_RADIUS_PX`/`PROJECTILE_BOUNCE_RADIUS_PX` upgrade-effect constants — revisit if bosses need per-boss-authored pattern shapes.

**Exit criteria:** ✅ All 10 weapon types fire and deal damage correctly; weapons level 1-5 and can evolve; Kamikaze/Swarm enemies and Elite affixes work; a boss spawns via `WaveConfig.bossTrigger`, cycles phases by hp, and fires patterns; wave difficulty (health/damage/spawn-rate/elite-chance/boss-health) scales with elapsed time; artifacts equip and apply their effects at run start. All verified via 108 passing unit tests plus an end-to-end headless-browser run exercising elites/boss/wave-scaling/artifacts together (see Testing focus above). Remaining gaps are the documented known-simplifications above, not open work items for this phase.

---

## Phase 4 — Meta Progression & Economy

**Goal:** Make Credits/Research/Salvage Tokens meaningful; implement Hangar, Research Lab, Drone Bay, Weapon Lab, Artifact Vault, Crew; implement Prestige.

- [ ] **Economy tuning**: formalize Credits payout formula (function of run duration, wave reached, kills, difficulty) in `EconomyConfig`, exposed as a pure function for testability and future remote-config override (Supabase Remote Config in Phase 7).
- [ ] **Meta progression screens (Svelte pages)**: `HangarPage`, `ResearchLabPage`, `DroneBayPage`, `WeaponLabPage`, `ArtifactVaultPage`, `CrewPage` — each reads/writes the `Inventory`/`Player` Dexie stores via a `MetaProgressionService`, with cost curves defined in config (`UpgradeCostCurve` per node, typically `cost(level) = base * growth^level`).
- [ ] **Research tree**: implement the 12 branches from spec (Damage, Defense, Economy, Utility, Luck, XP, Movement, Critical, Drones, Lasers, Missiles, Exploration) as a directed node graph in `ResearchTreeConfig` (prerequisites, cost, effect), with a `ResearchService.canUnlock(nodeId)` / `unlock(nodeId)` pair and a tree-rendering Svelte component (canvas or SVG-based, virtualized if the tree gets large).
- [ ] **Crew (idle bonuses)**: passive multipliers accrued over real time since last login, computed on load (`idleElapsed = min(now - lastSeen, offlineCap)`), feeding into the offline rewards system built next.
- [ ] **Idle/offline rewards**: on app resume, compute offline Credits/Research based on Crew + last-run performance heuristics per spec, cap at 8h (24h premium), present an `OfflineRewardDialog.svelte` with a "watch ad to double" CTA wired to the (stubbed until Phase 6) ad service.
- [ ] **Prestige**: unlocked after clearing Sector 5 (needs Sector/Sector-progress tracking — add `SectorConfig` and a `sectorReached` field to Player state). `PrestigeService.prestige()` resets Weapons/Credits/run-upgrades, preserves Artifacts/Research/Salvage Tokens, grants Salvage Tokens by formula, and unlocks new sector/enemy/boss content gates (content gating via a simple `unlockedSectors: number[]` on Player, checked by Wave/Enemy/Boss selection logic).

**Testing focus:** cost-curve unit tests, prestige reset/preserve field-by-field test (a common bug class: accidentally wiping something meant to persist, or vice versa), idle reward cap tests (offline > cap clamps correctly, premium cap applies only when flagged).

**Exit criteria:** Credits earned from Phase 2/3 runs can be spent across all six meta systems with visible run-to-run impact; a full prestige cycle (clear Sector 5 → prestige → confirm resets/preserves → start new run in Sector 6 context) works end-to-end.

---

## Phase 5 — Full UI/UX Shell

**Goal:** Everything outside gameplay: menus, navigation, settings, achievements, statistics, inventory — polish pass on Svelte app shell.

**See [`docs/ui-plan.md`](docs/ui-plan.md) for the full screen inventory, navigation hierarchy, dialog spec, HUD layout, and component list — this section only tracks phase-level sequencing.** That doc is the authoritative task list for this phase; treat the items below as a summary.

- [ ] **Navigation**: router + route table + bottom tab bar (Play/Base/Shop/Inventory/Settings) — see `docs/ui-plan.md` §3.
- [ ] **In-run HUD & dialogs**: HUD overlay, pause overlay, upgrade choice dialog, boss intro banner — see `docs/ui-plan.md` §4.
- [ ] **Main Menu, Loadout, Run Summary pages** — see `docs/ui-plan.md` §5.1, §5.5, §5.8.
- [ ] **Base page** (Hangar/Research/Drone Bay/Weapon Lab/Artifact Vault/Crew as one tabbed page, not six routes) — see `docs/ui-plan.md` §5.2.
- [ ] **Shop page** — see `docs/ui-plan.md` §5.3.
- [ ] **Settings**: audio volume groups (Music/Effects/UI) wired to Howler group gain, control sensitivity, accessibility toggles (colorblind palette, reduced screen shake/flash — reasonable inference from "Accessibility Options" in Future Expansion, worth doing early since retrofitting flash/shake control later touches every particle effect) — see `docs/ui-plan.md` §5.6.
- [ ] **Achievements**: `AchievementConfig` (id, condition type, threshold, reward) + `AchievementSystem` evaluated against `Statistics` store on relevant events (run-ended, boss-defeated, purchase, etc.) via the bridge, rather than polled every frame — see `docs/ui-plan.md` §5.7.
- [ ] **Statistics**: dashboard reading the `statistics` Dexie table (Runs Started/Won/Lost, Highest Wave/Sector, Total Enemies, Credits Earned, Damage Done, Ads Watched, Purchases, Weapons Used, Bosses Defeated, Play Time) — write-side increments happen at the same bridge events achievements listen to (share one `StatsTracker` service so both consume a single event stream instead of duplicating listeners) — see `docs/ui-plan.md` §5.7.
- [ ] **Inventory**: view of owned weapons/artifacts/drones/skins with equip/unequip flows feeding into run-start loadout selection — see `docs/ui-plan.md` §5.4.
- [ ] **Shared component library** (Button, CurrencyPill, Card, Dialog, TabBar, ProgressBar, etc.) — see `docs/ui-plan.md` §7. Build these before page-specific layouts so all six Base sub-views and Shop/Inventory feel like one system.

**Open decisions before starting this phase:** three UX calls are flagged as needing your sign-off in `docs/ui-plan.md` §10 (Base page structure, research tree visualization approach, Achievements/Statistics as tabs or not).

**Exit criteria:** A player can navigate the entire app without touching gameplay code, all stats/achievements update correctly from real runs, settings persist and take effect immediately.

---

## Phase 6 — Ads & Purchases

**Goal:** Monetization wired per spec's strict rules, fully gateable/disableable, no gameplay advantage ever gated behind payment.

- [ ] **Ad service abstraction** (`app/services/adsService.ts`): interface `showRewarded(placementId): Promise<'rewarded'|'skipped'|'error'>`, `showInterstitial(): Promise<void>`, backed by Capacitor AdMob plugin in native builds and a no-op/mock in web dev builds (critical for iterating without a device).
- [ ] **Rewarded placements**: Extra Life (mid-run, requires a pause+resume bridge path that wasn't needed before — design run-pause to support "resurrect at last position with brief invulnerability"), Double Credits (post-run), Legendary Chest (post-run or periodic), Reroll Upgrades (in-run, at the level-up choice dialog), Double Offline Reward (on resume). Each gated by a `canOfferRewarded(placementId)` check enforcing spec's "reward only after successful callback" rule — no optimistic grants.
- [ ] **Interstitial rules engine**: a small `AdFrequencyGuard` enforcing "max every 15 minutes" and "never during gameplay" and "never immediately before a run" as explicit, testable predicates (timestamp-based), not scattered call-site checks — this is exactly the kind of rule that regresses silently if reimplemented ad hoc at each call site.
- [ ] **IAP service** (`app/services/purchaseService.ts`): wraps Capacitor's IAP plugin (or a plugin like `cordova-plugin-purchase` equivalent for Capacitor) for Remove Ads, Starter Pack, Credit Packs, Cosmetic Skins, Season Pass. Server-side receipt validation deferred to Supabase Edge Function in Phase 7 (client-only validation is not trustworthy for launch but acceptable to stub for internal testing).
- [ ] **Remove Ads flag**: a single `settings.adsRemoved` boolean checked by both ad services above and, per spec, auto-grants "all rewarded bonuses" — implement as `if adsRemoved: rewarded ad calls resolve immediately as 'rewarded' without showing a real ad`.
- [ ] **Cosmetic skins**: purely visual — texture/palette swap on ship sprite + optional weapon skin overrides, no stat coupling (enforce via type system: cosmetic config has no stat fields at all).

**Exit criteria:** All rewarded/interstitial flows function against mock ad service in web dev; frequency guard has unit tests covering the 15-minute and gameplay-exclusion rules; IAP purchase flow completes and persists entitlement locally, ready for server validation hookup.

---

## Phase 7 — Backend Integration (Supabase + Firebase)

**Goal:** Add cloud layer without making it load-bearing for offline play.

- [ ] **Supabase schema**: tables mirroring/extending local Dexie stores where cloud-relevant — `profiles` (auth-linked), `cloud_saves` (versioned blob or normalized columns — recommend a hybrid: normalized `player_summary` columns for leaderboard queries + a JSON `save_blob` for the rest), `leaderboards`, `daily_events`, `remote_config`.
- [ ] **Auth**: anonymous sign-in on first launch (Supabase anonymous auth), with an upgrade path to link Apple/Google/Email identity to the same user id later (Supabase identity linking) — never lose local progress on upgrade (link, don't replace).
- [ ] **Cloud save sync**: `CloudSyncService` — push on meaningful checkpoints (not every autosave, to control write volume: e.g. every Nth autosave, on app background, on prestige), pull on launch, conflict resolution using the `updatedAt`/`localRevision` fields seeded back in Phase 1 (last-write-wins by timestamp as v1, with a "cloud save is newer, overwrite local?" confirmation dialog if divergence exceeds a threshold — avoid silent data loss).
- [ ] **Leaderboards**: submit run summaries (highest sector/wave, score) via a Supabase Edge Function (server-validates plausibility — reject impossible run stats — rather than trusting client-submitted scores directly).
- [ ] **Remote Config**: fetch a config override document on launch (falls back to bundled JSON if fetch fails/offline), applied as a shallow-merge patch over the local config registry from Phase 1 — this is why the registry was built as swappable data rather than baked constants.
- [ ] **Daily Events**: server-defined event definitions (bonus modifiers, special wave sets) fetched and applied similarly to remote config, surfaced via a `DailyEventBanner.svelte`.
- [ ] **Firebase Analytics**: event tracking wired at the same bridge/event-stream points as Statistics/Achievements in Phase 5 (again: one event stream, multiple consumers — Analytics, Achievements, Statistics all subscribe rather than each system calling `analytics.log(...)` ad hoc). Crash reporting via Firebase Crashlytics-equivalent web SDK or a Capacitor plugin for native.

**Exit criteria:** Airplane-mode play works fully (nothing blocks on network); reconnecting syncs cleanly; a leaderboard entry from a completed run appears server-side; remote config change (tested by editing a value in Supabase) is reflected in-app after restart without a client update.

---

## Phase 8 — Mobile Packaging (Capacitor)

**Goal:** Ship-shaped Android/iOS builds.

- [ ] `npx cap init`, add `android`/`ios` platforms, configure `capacitor.config.ts` (app id, portrait orientation lock, splash/status bar).
- [ ] Integrate native plugins per spec: AdMob, IAP, Haptics (on-hit/level-up/upgrade-choice feedback), StatusBar, SplashScreen, Local Notifications (offline-reward-ready / daily-reset reminders — opt-in, respects OS permission prompts), App Lifecycle (pause/resume hooks feeding the save-on-pause and idle-reward-calc paths from Phases 1/4).
- [ ] Asset pipeline hookup: Aseprite exports → texture atlas build step (e.g., TexturePacker CLI or `free-tex-packer-cli`) → WebP conversion → build-time asset manifest consumed by Phaser's loader; OGG/AAC dual-encode for audio with a build script picking format per platform if needed.
- [ ] Performance pass on real/throttled devices: object pooling audit, texture atlas draw-call check, Phaser physics body count ceiling, battery/thermal soak test on a 20-minute run.
- [ ] Store metadata, icons, screenshots (asset production, not code — track as a checklist, not this plan's concern beyond noting the dependency).
- [ ] CI: add mobile build lanes (Android via Gradle in CI, iOS via Xcode Cloud or manual for v1) gated behind the web CI passing.

**Exit criteria:** Installable signed APK/AAB and an iOS build runnable on TestFlight, feature-complete against Phases 1-7, meeting a target frame budget (define target, e.g. stable 60fps on a mid-tier device profile) over a full run.

---

## Phase 9 — LiveOps & Future Expansion Hooks (post-launch groundwork only)

Not required for v1 ship, but architecture from earlier phases should not preclude:

- [ ] Daily Challenge / Weekly Boss / Monthly Artifact / Seasonal Leaderboards — all expressible as `DailyEventConfig` variants from Phase 7, no new engine needed.
- [ ] Guilds/Co-op/PvP — would require realtime Supabase channels; explicitly out of scope, flagged so Phase 7's schema doesn't need to be redesigned later (recommend keeping `profiles` normalized enough to add a `guild_id` column without a breaking migration).
- [ ] Battle Pass / seasonal cosmetics — reuses the cosmetic skin system (Phase 6) plus a season-scoped progress track; keep cosmetic config keyed by id + `seasonId` from the start to avoid a retrofit.
- [ ] Achievements/Missions expansion — already modeled generically enough (Phase 5) to add more condition types without touching the evaluator.

---

## Cross-Cutting Concerns (apply throughout, not a phase)

- [ ] **Testing pyramid**: unit tests for pure logic (stat math, cost curves, RNG-driven rolls, save migrations) at every phase; integration tests for system interactions (wave→spawn→collision→XP) added as those systems land; a handful of Playwright e2e smoke tests (start run → survive → level up → die → see summary) once Phase 2 lands, kept green through every later phase since it's the cheapest regression net for the core loop. _(Vitest unit-testing convention now also covers `inputSystem`, `levelSystem`, `upgradeSystem`, `waveSystem`, `economy/creditsFormula` from Phase 2. The core loop was verified manually end-to-end via an ad-hoc Playwright script in Phase 2, but a real Playwright dependency + committed e2e spec + CI wiring is still outstanding — same gap noted in Phase 0 item 6.)_
- [x] **Performance budget**: object pooling for projectiles/enemies/XP orbs landed in Phase 2 (`game/utils/circlePool.ts`, a manual acquire/release pool used by all three). Particle pooling N/A until Phase 3/8 add particle effects.
- [ ] **Config validation in CI**: run the Zod schema validation over all JSON in `public/config/**` as a CI step so a malformed content file fails the build, not a player's runtime. _(Validation itself exists via `game/config/loader.ts`; not yet wired into a CI step since CI doesn't exist yet — see Phase 0 item 6.)_
- [ ] **Feature flags**: gate incomplete systems (e.g., Prestige before Phase 4 is done, Ads before Phase 6) behind simple boolean flags in a `FeatureFlags` config so `main` stays shippable/demoable at every phase boundary.
- [ ] **Accessibility & localization readiness**: keep all player-facing strings in a single lookup layer (even if only English ships at v1) so i18n isn't a full-text-search-and-replace later.
- [ ] **Documentation**: update `spec.md`/`CLAUDE.md` when a phase's implementation diverges from the original spec (e.g., the ship-rotation-facing decision in Phase 2, or the artifact-equip-model clarification in Phase 3) — the spec should stay truthful, not aspirational. _(Config location already diverged from spec's `assets/config/**` to `public/config/**` — noted inline in Phase 1.1 above.)_

---

## Suggested Sequencing Summary

| Phase | Focus                                                | Depends on                                                        |
| ----- | ---------------------------------------------------- | ----------------------------------------------------------------- |
| 0     | Scaffolding                                          | —                                                                 |
| 1     | Architecture foundations (config, bridge, ECS, save) | 0                                                                 |
| 2     | MVP run loop                                         | 1                                                                 |
| 3     | Full combat content                                  | 2                                                                 |
| 4     | Meta progression & economy                           | 2 (Credits tally), 3 (content to gate)                            |
| 5     | Full UI/UX shell                                     | 2 (events exist), benefits from 4                                 |
| 6     | Ads & purchases                                      | 4 (things to reward/sell), 5 (UI to hang CTAs on)                 |
| 7     | Backend integration                                  | 4 (progression to sync), 5 (UI surfaces), 6 (purchase validation) |
| 8     | Mobile packaging                                     | all of the above functionally complete                            |
| 9     | LiveOps hooks                                        | 7                                                                 |

Phases 3, 4, and 5 have real internal parallelism (e.g., boss framework and research tree don't block each other) if multiple contributors are available — call this out explicitly when assigning work rather than treating the table as strictly serial.
