# Space Salvager — Implementation Plan (v1.0)

This plan turns `spec.md` into a buildable roadmap. It is organized into sequential phases, each ending in a playable/verifiable milestone. Every phase lists: goals, concrete deliverables, data/schema work, and exit criteria. Later phases assume earlier ones are done, but within a phase, workstreams marked "(parallelizable)" can proceed independently.

Guiding rules carried from `spec.md` / `CLAUDE.md` throughout every phase:

- Data-driven: no hardcoded weapon/enemy/boss/artifact/upgrade/wave numbers — everything in JSON, loaded and validated at boot.
- Svelte owns UI chrome; Phaser owns gameplay only. The boundary is a typed event/store bridge, never direct DOM manipulation from Phaser or direct Phaser calls from Svelte internals.
- Game must be fully playable offline; Supabase/Firebase/AdMob are additive, never blocking.
- No hard/premium currency, ever.

---

## Phase 0 — Repo Scaffolding & Tooling

**Goal:** Empty repo → running dev server with a blank Svelte shell that boots a blank Phaser canvas.

1. Init tooling
   - `npm create vite@latest` with `svelte-ts` template, or hand-roll Vite config for Svelte 5 + TypeScript.
   - Add ESLint + `@typescript-eslint`, Prettier, `svelte-check`.
   - Add Vitest for unit tests, Playwright (or `@vitest/browser`) for integration/e2e smoke tests later.
   - Add `package.json` scripts: `dev`, `build`, `preview`, `lint`, `typecheck`, `test`, `test:watch`.
2. Directory scaffold (per `CLAUDE.md`):
   ```
   src/app/{ui/{components,dialogs,pages},stores,services}
   src/game/{scenes,entities,systems,components,weapons,enemies,bosses,upgrades,waves,economy,save,audio,particles,config,utils}
   assets/{sprites,audio,fonts}
   docs/
   ```
3. Install core deps: `phaser`, `svelte`, `dexie`, `howler`, `@supabase/supabase-js`, `zod` (schema validation for JSON configs), `nanoid` (ids).
4. Path aliases (`$app/*`, `$game/*`, `$config/*`, `$lib/*`) in `vite.config.ts` + `tsconfig.json`.
5. Git hygiene: `.gitignore`, commit convention note in `CLAUDE.md` (already exists — extend if needed).
6. CI skeleton (GitHub Actions or equivalent): typecheck + lint + unit tests on push. Mobile build steps deferred to Phase 8.

**Exit criteria:** `npm run dev` shows a Svelte page that mounts a Phaser `Game` instance in a `<canvas>` inside a portrait-locked, responsive container (letterboxed for non-portrait viewports). `npm run build`, `lint`, `typecheck`, `test` all pass on an empty test suite.

---

## Phase 1 — Core Architecture Foundations

**Goal:** The load-bearing abstractions every later system depends on: config loading/validation, the Svelte↔Phaser bridge, the ECS-ish entity/component/system pattern, save system skeleton, and the RNG/determinism strategy.

### 1.1 Config-driven data layer (parallelizable)

- Define TypeScript types + Zod schemas for every config domain: `WeaponConfig`, `EnemyConfig`, `BossConfig`, `ArtifactConfig`, `UpgradeConfig`, `WaveConfig`, `DifficultyScalingConfig`, `EconomyConfig`, `ResearchNodeConfig`, `SectorConfig`.
- `game/config/loader.ts`: loads all `*.json` under `assets/config/**`, validates against Zod schemas at boot, throws a fatal, descriptive error on any invalid file (fail fast in dev, fall back to last-known-good bundle in prod).
- `game/config/registry.ts`: an in-memory indexed registry (`Map<id, T>`) per config type, with typed getters (`getWeapon(id)`, `getEnemy(id)`, ...). This registry is the single source of truth consumed by systems — no system reads raw JSON directly.
- Establish JSON schema conventions: every entry has a stable string `id`, a `version` field for future migration, and no computed/derived fields (systems compute derived stats at runtime).
- Author a small starter data set (2 weapons, 3 enemies, 1 boss, 2 artifacts, ~10 upgrades, 2 waves) to unblock Phase 2 development.

### 1.2 Svelte ⇄ Phaser bridge

- `app/services/gameBridge.ts`: a typed event bus (mitt or a hand-rolled emitter) that is the ONLY communication channel between the two worlds.
  - Svelte → Phaser: commands (`start-run`, `pause`, `resume`, `select-upgrade`, `quit-to-menu`).
  - Phaser → Svelte: state events (`player-stats-changed`, `level-up`, `run-ended`, `boss-spawned`, `wave-changed`, `hud-tick`).
- Svelte stores (`app/stores/`) subscribe to bridge events and expose reactive state to UI components (`runStore`, `playerStore`, `metaStore`). Phaser scenes never import Svelte stores directly; they only emit/listen on the bridge.
- `PhaserHost.svelte`: mounts/destroys the Phaser `Game` instance, owns canvas sizing/scaling (Phaser `Scale.FIT` in a portrait-locked parent), and is the only Svelte component that touches the Phaser instance directly.
- Decide and document ownership: Phaser owns gameplay state during a run (authoritative); Svelte owns meta/progression state and persistence orchestration. Run results are handed to Svelte once via a single `run-ended` payload (avoid chatty per-frame sync).

### 1.3 Entity/Component/System skeleton (game/)

- Lightweight custom ECS (avoid heavy third-party ECS given Phaser's GameObject model already provides a lot): entities are Phaser `GameObject`s tagged with plain-data "components" (e.g., `HealthComponent`, `MovementComponent`, `WeaponMountComponent`) stored in a `WeakMap` or a component registry keyed by entity id.
- Systems are plain classes with an `update(dt)` run each frame from the active `GameScene`, iterating entities that have the components they need: `MovementSystem`, `CollisionSystem` (thin wrapper over Phaser Arcade Physics), `WeaponSystem`, `DamageSystem`, `XPPickupSystem`, `StatusEffectSystem`.
- Define the core `Stats` model (from spec's Player Stats list) as a single composable object with base + additive + multiplicative modifier layers, so upgrades/artifacts/research can all stack predictably: `finalStat = (base + sum(flat)) * product(1 + percent)`.
- Deterministic RNG: seeded PRNG (`game/utils/rng.ts`, e.g. mulberry32) seeded per run; store the seed in run history for reproducibility/debugging and potential future seeded-run challenges.

### 1.4 Save system skeleton

- `game/save/schema.ts`: versioned save shape (`SAVE_VERSION`), covering Player, Inventory, Artifacts, Settings, Achievements, Statistics (RunHistory is append-only and separately paginated).
- `game/save/dexie.ts`: Dexie database definition with one table per store listed in spec (`player`, `runHistory`, `inventory`, `artifacts`, `settings`, `achievements`, `statistics`), plus Dexie's built-in versioned `.version(n).stores(...)` migration chain.
- `game/save/migrations/`: one file per version bump, pure functions `(oldShape) => newShape`, applied in sequence on load.
- `game/save/saveManager.ts`: debounced autosave (30s timer) + explicit triggers (pause, exit via `visibilitychange`/`beforeunload`, purchase, death). Single in-flight write guard to avoid overlapping writes.
- Local-first: this phase implements local save only; cloud sync conflict resolution is deferred to Phase 7 but the schema must already carry `updatedAt`/`localRevision` fields so Phase 7 doesn't require a migration.

**Exit criteria:** A `Bootstrap` scene loads and validates all starter JSON, an empty `GameScene` runs at stable 60fps with a draggable placeholder ship using the bridge for start/pause, and closing/reopening the app preserves a trivial piece of state (e.g., a counter) via Dexie.

---

## Phase 2 — Minimum Viable Run Loop

**Goal:** A genuinely playable 5-minute run: move, auto-fire, kill enemies, gain XP, level up, choose upgrades, die, see a results screen. No meta progression spending yet (Credits are just tallied).

1. **Controls**: single-finger drag-to-move (`InputSystem` translating pointer delta to ship velocity/position, clamped to play bounds), automatic ship rotation to face movement or nearest-enemy heading (confirm which via a quick playtest spike — spec says "rotates automatically", implement facing-velocity first as the simpler default and make it swappable via config).
2. **Weapon firing**: `WeaponSystem` reads equipped weapons from `WeaponConfig`, auto-targets (nearest enemy / random / lowest-HP strategy configurable per weapon), spawns projectiles from a Phaser object pool (pooling is mandatory — bullet-heaven spawn volume will thrash GC otherwise).
3. **Enemies (Scout, Tank, Shooter only for MVP)**: `EnemyFactory` reads `EnemyConfig`, spawns via a basic `WaveSystem` timer, simple AI (`SeekPlayer`, `KeepRange`) behaviors as small strategy classes selected by config field.
4. **Collision & damage**: Arcade Physics overlap groups (`projectiles vs enemies`, `enemies vs player`, `pickups vs player`); `DamageSystem` applies damage, crit rolls, on-hit effects (pierce/bounce counters decremented here).
5. **XP & leveling**: XP orbs drop on enemy death (pooled), magnet toward player within Pickup Radius stat, `LevelSystem` accumulates XP against a config-driven curve (`xpToNextLevel(level)`), fires `level-up` bridge event.
6. **Upgrade choice UI**: Svelte modal (`UpgradeChoiceDialog.svelte`) triggered by `level-up`, pauses the Phaser scene (or slows time — decide based on feel; default: hard pause), offers 3 of N upgrades weighted by rarity (`UpgradeSystem.rollChoices(playerState, rng)` — pure function, testable), applies the chosen upgrade to the Stats model on confirm via bridge command.
7. **Death & run summary**: on player HP ≤ 0, `RunSystem` finalizes run stats (duration, wave reached, kills, damage done), emits `run-ended` with a full summary payload, Svelte shows `RunSummaryPage.svelte`, writes a `RunHistory` record and increments raw `Credits` (formula still simple/placeholder — full economy tuning in Phase 4).
8. **HUD**: Svelte-rendered HUD overlay (HP/shield bar, XP bar, timer, wave indicator) reactively bound to `hud-tick`/`player-stats-changed` events, throttled (not every physics frame) to avoid unnecessary Svelte reactivity churn.

**Testing focus:** unit tests for Stats modifier math, XP curve, upgrade rarity roll distribution (statistical test over N samples), and the save-on-death path. Manual playtest for feel (drag responsiveness, auto-aim fairness).

**Exit criteria:** Can start a run, survive ~2 minutes against 3 enemy types, level up at least twice with real upgrade choices affecting gameplay, die, and see accurate run stats. Frame rate stable on a throttled mobile CPU profile in Chrome DevTools.

---

## Phase 3 — Full Combat Content: Weapons, Bosses, Waves, Artifacts

**Goal:** Fill out the combat systems spec describes, still single-sector, still no meta progression spend.

1. **All 10 weapons** (Pulse Cannon, Laser Beam, Railgun, Tesla Coil, Drone, Missiles, Flamethrower, Gravity Orb, Orbital Laser, Nano Swarm) — each as a `WeaponBehavior` implementation registered by `type` field in config (strategy pattern: `WeaponBehavior.fire(context)`), sharing the common projectile/damage pipeline from Phase 2. Behaviors that aren't simple projectiles (Laser Beam continuous, Tesla Coil chain, Gravity Orb pull, Orbital Laser rotating hazard) get bespoke update loops but the same config schema fields (damage/cooldown/etc.) apply where meaningful.
2. **Weapon leveling 1-5 + evolutions**: `WeaponInstance` tracks level, config exposes per-level stat deltas; evolution rule (`Laser V5 + Critical Module V5 → Prism Laser`) modeled as an `EvolutionConfig` keyed by `(weaponId, requiredArtifactOrModuleId, minLevel) → resultWeaponId`, checked whenever a weapon levels up or a relevant artifact/module is equipped.
3. **Remaining enemy types** (Kamikaze, Swarm, Elite) + Elite affix system (Elite = base enemy + modifier roll, e.g. "explodes on death", "shielded") driven by an `EliteAffixConfig` list, not bespoke enemy classes.
4. **Boss framework**: `BossScene`/`BossController` composed of phases (`BossPhaseConfig[]`), each phase defining a pattern set (projectile patterns, laser sweep, missile barrage, summons, shield windows, area denial) implemented as reusable `AttackPattern` classes parameterized by config, sequenced by HP-threshold or timer triggers. First boss ships with 2-3 patterns; framework must make adding pattern #4 a config-only or near-config-only change.
5. **Wave system v2**: full `WaveConfig` (duration, spawn count, enemy mix weights, spawn interval, elite chance, boss trigger, difficulty multiplier), `DifficultyScalingConfig` applied per elapsed minute (enemy HP/damage/spawn count/elite chance/boss HP curves), boss auto-triggered every 5 minutes per spec.
6. **Artifacts**: passive equip slots (3 max per spec), `ArtifactSystem` applies static modifiers to the Stats model at run start (artifacts are meta-persistent items equipped from the Hangar/Vault, not run-time pickups — confirm this reading of spec, since "Permanent collectibles" + "Artifact Vault increase artifact capacity" implies meta ownership with per-run equip selection).
7. **Status/complex effects**: shared `StatusEffectSystem` for burn (Flamethrower), slow, chain-shock (Tesla), explosion-on-death (Kamikaze/upgrade), so weapons/enemies/upgrades don't each reinvent effect timers.

**Testing focus:** per-weapon unit tests on damage-per-second math against config values; boss pattern integration test (spawns boss, ticks phases, asserts phase transitions fire at correct HP thresholds); wave scaling snapshot tests (given elapsed time, assert expected spawn count within tolerance).

**Exit criteria:** A full 15-20 minute run is playable start-to-boss-to-death across at least 2 bosses' worth of content, all weapon types functional and evolvable, elites and swarms spawning per wave config.

---

## Phase 4 — Meta Progression & Economy

**Goal:** Make Credits/Research/Salvage Tokens meaningful; implement Hangar, Research Lab, Drone Bay, Weapon Lab, Artifact Vault, Crew; implement Prestige.

1. **Economy tuning**: formalize Credits payout formula (function of run duration, wave reached, kills, difficulty) in `EconomyConfig`, exposed as a pure function for testability and future remote-config override (Supabase Remote Config in Phase 7).
2. **Meta progression screens (Svelte pages)**: `HangarPage`, `ResearchLabPage`, `DroneBayPage`, `WeaponLabPage`, `ArtifactVaultPage`, `CrewPage` — each reads/writes the `Inventory`/`Player` Dexie stores via a `MetaProgressionService`, with cost curves defined in config (`UpgradeCostCurve` per node, typically `cost(level) = base * growth^level`).
3. **Research tree**: implement the 12 branches from spec (Damage, Defense, Economy, Utility, Luck, XP, Movement, Critical, Drones, Lasers, Missiles, Exploration) as a directed node graph in `ResearchTreeConfig` (prerequisites, cost, effect), with a `ResearchService.canUnlock(nodeId)` / `unlock(nodeId)` pair and a tree-rendering Svelte component (canvas or SVG-based, virtualized if the tree gets large).
4. **Crew (idle bonuses)**: passive multipliers accrued over real time since last login, computed on load (`idleElapsed = min(now - lastSeen, offlineCap)`), feeding into the offline rewards system built next.
5. **Idle/offline rewards**: on app resume, compute offline Credits/Research based on Crew + last-run performance heuristics per spec, cap at 8h (24h premium), present an `OfflineRewardDialog.svelte` with a "watch ad to double" CTA wired to the (stubbed until Phase 6) ad service.
6. **Prestige**: unlocked after clearing Sector 5 (needs Sector/Sector-progress tracking — add `SectorConfig` and a `sectorReached` field to Player state). `PrestigeService.prestige()` resets Weapons/Credits/run-upgrades, preserves Artifacts/Research/Salvage Tokens, grants Salvage Tokens by formula, and unlocks new sector/enemy/boss content gates (content gating via a simple `unlockedSectors: number[]` on Player, checked by Wave/Enemy/Boss selection logic).

**Testing focus:** cost-curve unit tests, prestige reset/preserve field-by-field test (a common bug class: accidentally wiping something meant to persist, or vice versa), idle reward cap tests (offline > cap clamps correctly, premium cap applies only when flagged).

**Exit criteria:** Credits earned from Phase 2/3 runs can be spent across all six meta systems with visible run-to-run impact; a full prestige cycle (clear Sector 5 → prestige → confirm resets/preserves → start new run in Sector 6 context) works end-to-end.

---

## Phase 5 — Full UI/UX Shell

**Goal:** Everything outside gameplay: menus, navigation, settings, achievements, statistics, inventory — polish pass on Svelte app shell.

1. **Navigation**: a small router (SvelteKit not required per spec's stack list — plain Vite+Svelte suggests a lightweight custom router or `svelte-spa-router`) with routes for Main Menu, Run HUD (hosts PhaserHost), Run Summary, Hangar/Research/DroneBay/WeaponLab/ArtifactVault/Crew, Inventory, Achievements, Statistics, Settings, Shop.
2. **Settings**: audio volume groups (Music/Effects/UI) wired to Howler group gain, control sensitivity, accessibility toggles (colorblind palette, reduced screen shake/flash — reasonable inference from "Accessibility Options" in Future Expansion, worth doing early since retrofitting flash/shake control later touches every particle effect).
3. **Achievements**: `AchievementConfig` (id, condition type, threshold, reward) + `AchievementSystem` evaluated against `Statistics` store on relevant events (run-ended, boss-defeated, purchase, etc.) via the bridge, rather than polled every frame.
4. **Statistics**: dashboard reading the `statistics` Dexie table (Runs Started/Won/Lost, Highest Wave/Sector, Total Enemies, Credits Earned, Damage Done, Ads Watched, Purchases, Weapons Used, Bosses Defeated, Play Time) — write-side increments happen at the same bridge events achievements listen to (share one `StatsTracker` service so both consume a single event stream instead of duplicating listeners).
5. **Inventory**: view of owned weapons/artifacts/drones/skins with equip/unequip flows feeding into run-start loadout selection.
6. **Loadout/run-start flow**: pre-run screen to pick starting weapon + equipped artifacts (max 3) + drone(s), validated against unlocked inventory.

**Exit criteria:** A player can navigate the entire app without touching gameplay code, all stats/achievements update correctly from real runs, settings persist and take effect immediately.

---

## Phase 6 — Ads & Purchases

**Goal:** Monetization wired per spec's strict rules, fully gateable/disableable, no gameplay advantage ever gated behind payment.

1. **Ad service abstraction** (`app/services/adsService.ts`): interface `showRewarded(placementId): Promise<'rewarded'|'skipped'|'error'>`, `showInterstitial(): Promise<void>`, backed by Capacitor AdMob plugin in native builds and a no-op/mock in web dev builds (critical for iterating without a device).
2. **Rewarded placements**: Extra Life (mid-run, requires a pause+resume bridge path that wasn't needed before — design run-pause to support "resurrect at last position with brief invulnerability"), Double Credits (post-run), Legendary Chest (post-run or periodic), Reroll Upgrades (in-run, at the level-up choice dialog), Double Offline Reward (on resume). Each gated by a `canOfferRewarded(placementId)` check enforcing spec's "reward only after successful callback" rule — no optimistic grants.
3. **Interstitial rules engine**: a small `AdFrequencyGuard` enforcing "max every 15 minutes" and "never during gameplay" and "never immediately before a run" as explicit, testable predicates (timestamp-based), not scattered call-site checks — this is exactly the kind of rule that regresses silently if reimplemented ad hoc at each call site.
4. **IAP service** (`app/services/purchaseService.ts`): wraps Capacitor's IAP plugin (or a plugin like `cordova-plugin-purchase` equivalent for Capacitor) for Remove Ads, Starter Pack, Credit Packs, Cosmetic Skins, Season Pass. Server-side receipt validation deferred to Supabase Edge Function in Phase 7 (client-only validation is not trustworthy for launch but acceptable to stub for internal testing).
5. **Remove Ads flag**: a single `settings.adsRemoved` boolean checked by both ad services above and, per spec, auto-grants "all rewarded bonuses" — implement as `if adsRemoved: rewarded ad calls resolve immediately as 'rewarded' without showing a real ad`.
6. **Cosmetic skins**: purely visual — texture/palette swap on ship sprite + optional weapon skin overrides, no stat coupling (enforce via type system: cosmetic config has no stat fields at all).

**Exit criteria:** All rewarded/interstitial flows function against mock ad service in web dev; frequency guard has unit tests covering the 15-minute and gameplay-exclusion rules; IAP purchase flow completes and persists entitlement locally, ready for server validation hookup.

---

## Phase 7 — Backend Integration (Supabase + Firebase)

**Goal:** Add cloud layer without making it load-bearing for offline play.

1. **Supabase schema**: tables mirroring/extending local Dexie stores where cloud-relevant — `profiles` (auth-linked), `cloud_saves` (versioned blob or normalized columns — recommend a hybrid: normalized `player_summary` columns for leaderboard queries + a JSON `save_blob` for the rest), `leaderboards`, `daily_events`, `remote_config`.
2. **Auth**: anonymous sign-in on first launch (Supabase anonymous auth), with an upgrade path to link Apple/Google/Email identity to the same user id later (Supabase identity linking) — never lose local progress on upgrade (link, don't replace).
3. **Cloud save sync**: `CloudSyncService` — push on meaningful checkpoints (not every autosave, to control write volume: e.g. every Nth autosave, on app background, on prestige), pull on launch, conflict resolution using the `updatedAt`/`localRevision` fields seeded back in Phase 1 (last-write-wins by timestamp as v1, with a "cloud save is newer, overwrite local?" confirmation dialog if divergence exceeds a threshold — avoid silent data loss).
4. **Leaderboards**: submit run summaries (highest sector/wave, score) via a Supabase Edge Function (server-validates plausibility — reject impossible run stats — rather than trusting client-submitted scores directly).
5. **Remote Config**: fetch a config override document on launch (falls back to bundled JSON if fetch fails/offline), applied as a shallow-merge patch over the local config registry from Phase 1 — this is why the registry was built as swappable data rather than baked constants.
6. **Daily Events**: server-defined event definitions (bonus modifiers, special wave sets) fetched and applied similarly to remote config, surfaced via a `DailyEventBanner.svelte`.
7. **Firebase Analytics**: event tracking wired at the same bridge/event-stream points as Statistics/Achievements in Phase 5 (again: one event stream, multiple consumers — Analytics, Achievements, Statistics all subscribe rather than each system calling `analytics.log(...)` ad hoc). Crash reporting via Firebase Crashlytics-equivalent web SDK or a Capacitor plugin for native.

**Exit criteria:** Airplane-mode play works fully (nothing blocks on network); reconnecting syncs cleanly; a leaderboard entry from a completed run appears server-side; remote config change (tested by editing a value in Supabase) is reflected in-app after restart without a client update.

---

## Phase 8 — Mobile Packaging (Capacitor)

**Goal:** Ship-shaped Android/iOS builds.

1. `npx cap init`, add `android`/`ios` platforms, configure `capacitor.config.ts` (app id, portrait orientation lock, splash/status bar).
2. Integrate native plugins per spec: AdMob, IAP, Haptics (on-hit/level-up/upgrade-choice feedback), StatusBar, SplashScreen, Local Notifications (offline-reward-ready / daily-reset reminders — opt-in, respects OS permission prompts), App Lifecycle (pause/resume hooks feeding the save-on-pause and idle-reward-calc paths from Phases 1/4).
3. Asset pipeline hookup: Aseprite exports → texture atlas build step (e.g., TexturePacker CLI or `free-tex-packer-cli`) → WebP conversion → build-time asset manifest consumed by Phaser's loader; OGG/AAC dual-encode for audio with a build script picking format per platform if needed.
4. Performance pass on real/throttled devices: object pooling audit, texture atlas draw-call check, Phaser physics body count ceiling, battery/thermal soak test on a 20-minute run.
5. Store metadata, icons, screenshots (asset production, not code — track as a checklist, not this plan's concern beyond noting the dependency).
6. CI: add mobile build lanes (Android via Gradle in CI, iOS via Xcode Cloud or manual for v1) gated behind the web CI passing.

**Exit criteria:** Installable signed APK/AAB and an iOS build runnable on TestFlight, feature-complete against Phases 1-7, meeting a target frame budget (define target, e.g. stable 60fps on a mid-tier device profile) over a full run.

---

## Phase 9 — LiveOps & Future Expansion Hooks (post-launch groundwork only)

Not required for v1 ship, but architecture from earlier phases should not preclude:

- Daily Challenge / Weekly Boss / Monthly Artifact / Seasonal Leaderboards — all expressible as `DailyEventConfig` variants from Phase 7, no new engine needed.
- Guilds/Co-op/PvP — would require realtime Supabase channels; explicitly out of scope, flagged so Phase 7's schema doesn't need to be redesigned later (recommend keeping `profiles` normalized enough to add a `guild_id` column without a breaking migration).
- Battle Pass / seasonal cosmetics — reuses the cosmetic skin system (Phase 6) plus a season-scoped progress track; keep cosmetic config keyed by id + `seasonId` from the start to avoid a retrofit.
- Achievements/Missions expansion — already modeled generically enough (Phase 5) to add more condition types without touching the evaluator.

---

## Cross-Cutting Concerns (apply throughout, not a phase)

- **Testing pyramid**: unit tests for pure logic (stat math, cost curves, RNG-driven rolls, save migrations) at every phase; integration tests for system interactions (wave→spawn→collision→XP) added as those systems land; a handful of Playwright e2e smoke tests (start run → survive → level up → die → see summary) once Phase 2 lands, kept green through every later phase since it's the cheapest regression net for the core loop.
- **Performance budget**: object pooling for projectiles/enemies/pickups/particles from Phase 2 onward (retrofitting pooling later is expensive) — introduced immediately.
- **Config validation in CI**: run the Zod schema validation over all JSON in `assets/config/**` as a CI step so a malformed content file fails the build, not a player's runtime.
- **Feature flags**: gate incomplete systems (e.g., Prestige before Phase 4 is done, Ads before Phase 6) behind simple boolean flags in a `FeatureFlags` config so `main` stays shippable/demoable at every phase boundary.
- **Accessibility & localization readiness**: keep all player-facing strings in a single lookup layer (even if only English ships at v1) so i18n isn't a full-text-search-and-replace later.
- **Documentation**: update `spec.md`/`CLAUDE.md` when a phase's implementation diverges from the original spec (e.g., the ship-rotation-facing decision in Phase 2, or the artifact-equip-model clarification in Phase 3) — the spec should stay truthful, not aspirational.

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
