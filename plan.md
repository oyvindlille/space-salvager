# Space Salvager — Implementation Plan (v1.0)

This plan turns `spec.md` into a buildable roadmap. It is organized into sequential phases, each ending in a playable/verifiable milestone. Every phase lists: goals, concrete deliverables, data/schema work, and exit criteria. Later phases assume earlier ones are done, but within a phase, workstreams marked "(parallelizable)" can proceed independently.

Every actionable item below is a checkbox — check it off (`- [x]`) only once it's actually implemented and verified, not just started. Update this file as work lands so it stays an accurate progress tracker, not just a plan.

**Status at a glance:** Phase 0 (scaffolding) essentially done; Phase 1 (architecture foundations) nearly done — all 10 config domain schemas exist and validate a full starter data set at boot, the Svelte↔Phaser bridge and three Svelte stores are wired, Stats model, seeded RNG, and the full save system (schema/Dexie/migrations/SaveManager) are implemented and now wired into real app lifecycle events (`saveOrchestrator` loads on boot, autosaves every 30s, and saves on pause/quit/tab-close). A minimal ECS skeleton (`ComponentRegistry` + Health/Movement/WeaponMount components + Movement/Damage/Weapon systems) also landed. Remaining in Phase 1: Collision/XPPickup/StatusEffect systems (need Phaser physics groups that don't exist until Phase 2) and the Playwright/CI items tracked under Phase 0. Phases 2-9 not started.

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

## Phase 2 — Minimum Viable Run Loop

**Goal:** A genuinely playable 5-minute run: move, auto-fire, kill enemies, gain XP, level up, choose upgrades, die, see a results screen. No meta progression spending yet (Credits are just tallied).

- [ ] **Controls**: single-finger drag-to-move (`InputSystem` translating pointer delta to ship velocity/position, clamped to play bounds), automatic ship rotation to face movement or nearest-enemy heading (confirm which via a quick playtest spike — spec says "rotates automatically", implement facing-velocity first as the simpler default and make it swappable via config). _(A basic, non-`InputSystem` version of drag-to-move already exists directly in `GameScene` from Phase 0 — needs to be refactored into this system.)_
- [ ] **Weapon firing**: `WeaponSystem` reads equipped weapons from `WeaponConfig`, auto-targets (nearest enemy / random / lowest-HP strategy configurable per weapon), spawns projectiles from a Phaser object pool (pooling is mandatory — bullet-heaven spawn volume will thrash GC otherwise).
- [ ] **Enemies (Scout, Tank, Shooter only for MVP)**: `EnemyFactory` reads `EnemyConfig`, spawns via a basic `WaveSystem` timer, simple AI (`SeekPlayer`, `KeepRange`) behaviors as small strategy classes selected by config field.
- [ ] **Collision & damage**: Arcade Physics overlap groups (`projectiles vs enemies`, `enemies vs player`, `pickups vs player`); `DamageSystem` applies damage, crit rolls, on-hit effects (pierce/bounce counters decremented here).
- [ ] **XP & leveling**: XP orbs drop on enemy death (pooled), magnet toward player within Pickup Radius stat, `LevelSystem` accumulates XP against a config-driven curve (`xpToNextLevel(level)`), fires `level-up` bridge event.
- [ ] **Upgrade choice UI**: Svelte modal (`UpgradeChoiceDialog.svelte`) triggered by `level-up`, pauses the Phaser scene (or slows time — decide based on feel; default: hard pause), offers 3 of N upgrades weighted by rarity (`UpgradeSystem.rollChoices(playerState, rng)` — pure function, testable), applies the chosen upgrade to the Stats model on confirm via bridge command.
- [ ] **Death & run summary**: on player HP ≤ 0, `RunSystem` finalizes run stats (duration, wave reached, kills, damage done), emits `run-ended` with a full summary payload, Svelte shows `RunSummaryPage.svelte`, writes a `RunHistory` record and increments raw `Credits` (formula still simple/placeholder — full economy tuning in Phase 4).
- [ ] **HUD**: Svelte-rendered HUD overlay (HP/shield bar, XP bar, timer, wave indicator) reactively bound to `hud-tick`/`player-stats-changed` events, throttled (not every physics frame) to avoid unnecessary Svelte reactivity churn.

**Testing focus:** unit tests for Stats modifier math, XP curve, upgrade rarity roll distribution (statistical test over N samples), and the save-on-death path. Manual playtest for feel (drag responsiveness, auto-aim fairness).

**Exit criteria:** Can start a run, survive ~2 minutes against 3 enemy types, level up at least twice with real upgrade choices affecting gameplay, die, and see accurate run stats. Frame rate stable on a throttled mobile CPU profile in Chrome DevTools.

---

## Phase 3 — Full Combat Content: Weapons, Bosses, Waves, Artifacts

**Goal:** Fill out the combat systems spec describes, still single-sector, still no meta progression spend.

- [ ] **All 10 weapons** (Pulse Cannon, Laser Beam, Railgun, Tesla Coil, Drone, Missiles, Flamethrower, Gravity Orb, Orbital Laser, Nano Swarm) — each as a `WeaponBehavior` implementation registered by `type` field in config (strategy pattern: `WeaponBehavior.fire(context)`), sharing the common projectile/damage pipeline from Phase 2. Behaviors that aren't simple projectiles (Laser Beam continuous, Tesla Coil chain, Gravity Orb pull, Orbital Laser rotating hazard) get bespoke update loops but the same config schema fields (damage/cooldown/etc.) apply where meaningful.
- [ ] **Weapon leveling 1-5 + evolutions**: `WeaponInstance` tracks level, config exposes per-level stat deltas; evolution rule (`Laser V5 + Critical Module V5 → Prism Laser`) modeled as an `EvolutionConfig` keyed by `(weaponId, requiredArtifactOrModuleId, minLevel) → resultWeaponId`, checked whenever a weapon levels up or a relevant artifact/module is equipped.
- [ ] **Remaining enemy types** (Kamikaze, Swarm, Elite) + Elite affix system (Elite = base enemy + modifier roll, e.g. "explodes on death", "shielded") driven by an `EliteAffixConfig` list, not bespoke enemy classes.
- [ ] **Boss framework**: `BossScene`/`BossController` composed of phases (`BossPhaseConfig[]`), each phase defining a pattern set (projectile patterns, laser sweep, missile barrage, summons, shield windows, area denial) implemented as reusable `AttackPattern` classes parameterized by config, sequenced by HP-threshold or timer triggers. First boss ships with 2-3 patterns; framework must make adding pattern #4 a config-only or near-config-only change.
- [ ] **Wave system v2**: full `WaveConfig` (duration, spawn count, enemy mix weights, spawn interval, elite chance, boss trigger, difficulty multiplier), `DifficultyScalingConfig` applied per elapsed minute (enemy HP/damage/spawn count/elite chance/boss HP curves), boss auto-triggered every 5 minutes per spec.
- [ ] **Artifacts**: passive equip slots (3 max per spec), `ArtifactSystem` applies static modifiers to the Stats model at run start (artifacts are meta-persistent items equipped from the Hangar/Vault, not run-time pickups — confirm this reading of spec, since "Permanent collectibles" + "Artifact Vault increase artifact capacity" implies meta ownership with per-run equip selection).
- [ ] **Status/complex effects**: shared `StatusEffectSystem` for burn (Flamethrower), slow, chain-shock (Tesla), explosion-on-death (Kamikaze/upgrade), so weapons/enemies/upgrades don't each reinvent effect timers.

**Testing focus:** per-weapon unit tests on damage-per-second math against config values; boss pattern integration test (spawns boss, ticks phases, asserts phase transitions fire at correct HP thresholds); wave scaling snapshot tests (given elapsed time, assert expected spawn count within tolerance).

**Exit criteria:** A full 15-20 minute run is playable start-to-boss-to-death across at least 2 bosses' worth of content, all weapon types functional and evolvable, elites and swarms spawning per wave config.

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

- [ ] **Testing pyramid**: unit tests for pure logic (stat math, cost curves, RNG-driven rolls, save migrations) at every phase; integration tests for system interactions (wave→spawn→collision→XP) added as those systems land; a handful of Playwright e2e smoke tests (start run → survive → level up → die → see summary) once Phase 2 lands, kept green through every later phase since it's the cheapest regression net for the core loop. _(Vitest unit-testing convention started in Phase 0 with `registry.test.ts`, now also covering `rng`, `stats`, `save/migrations`, `save/saveManager`, `save/dexie` (via `fake-indexeddb`) — e2e smoke tests not yet added.)_
- [ ] **Performance budget**: object pooling for projectiles/enemies/pickups/particles from Phase 2 onward (retrofitting pooling later is expensive) — introduced immediately.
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
