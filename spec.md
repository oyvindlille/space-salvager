# Space Salvager

## Technical Specification & Game Design Document (v1.0)

---

# Vision

Space Salvager is a portrait-oriented mobile roguelite bullet heaven with idle-inspired meta progression.

The player controls a salvage ship exploring abandoned sectors of space.

Runs are relatively short (8-20 minutes), highly replayable, and reward permanent progression.

The design philosophy is:

> Easy to learn.
> Difficult to master.
> Infinite progression.
> "One more run."

---

# Core Design Pillars

1. Extremely responsive controls.
2. Every run feels different.
3. Permanent progression between runs.
4. No pay-to-win.
5. Monetization feels optional.
6. Entire game playable offline.
7. Rewarded ads provide convenience, never mandatory progression.

---

# Technology Stack

---

## Frontend

Framework

- Svelte 5
- TypeScript
- Vite

Reason

Svelte provides extremely fast UI rendering with minimal boilerplate.

Game menus, shop, upgrades, achievements, inventory and settings are all implemented in Svelte.

Phaser is ONLY responsible for gameplay.

---

## Game Engine

Phaser 3

Responsibilities

- Rendering
- Input
- Collision
- Animations
- Particles
- Camera
- Enemy AI
- Wave spawning
- Physics
- Audio playback

Reasons

- Excellent mobile performance
- Small bundle
- Mature
- WebGL + Canvas fallback
- Easy integration with Svelte

---

## Mobile

Capacitor

Targets

- Android
- iOS

Native plugins

- AdMob
- In App Purchases
- Haptics
- StatusBar
- SplashScreen
- Local Notifications
- App Lifecycle

---

## Persistence

Dexie

Database

IndexedDB

Stores

Player

RunHistory

Inventory

Artifacts

Settings

Achievements

Statistics

Reasons

- Version migrations
- Fast queries
- Structured data
- Reliable offline

---

## Backend

Supabase

Used ONLY for

Cloud Save

Leaderboards

Analytics

Remote Config

Daily Events

Account Sync

Authentication

Anonymous account initially.

Later upgrade to

- Apple
- Google
- Email

---

## Analytics

Firebase Analytics

Track

Tutorial completion

Ads watched

Purchases

Run duration

Highest sector

Average upgrades

Retention

Crash reports

---

## Ads

Google AdMob

Formats

Rewarded Video

Interstitial

Banner (none)

Rules

Interstitial

Maximum every 15 minutes.

Never during gameplay.

Rewarded

- Extra Life
- Double Credits
- Legendary Chest
- Reroll Upgrades
- Double Offline Reward

Player ONLY receives reward after successful callback.

---

## Purchases

Google Play Billing

Apple StoreKit

Products

Remove Ads

Starter Pack

Credit Packs

Cosmetic Skins

Season Pass

---

## Audio

Howler.js

Background music

SFX

Volume groups

Music

Effects

UI

---

## Asset Pipeline

Sprites

Aseprite

Animations

Texture Atlases

Compression

WebP

Audio

OGG

AAC

---

# Folder Structure

src/

    app/

        ui/

            components/

            dialogs/

            pages/

        stores/

        services/

    game/

        scenes/

        entities/

        systems/

        components/

        weapons/

        enemies/

        bosses/

        upgrades/

        waves/

        economy/

        save/

        audio/

        particles/

        config/

        utils/

assets/

docs/

---

# Coding Principles

Everything is data driven.

Never hardcode weapon values.

Never hardcode enemy values.

Everything configurable through JSON.

Example

Weapon.json

Enemy.json

Boss.json

Artifact.json

Upgrade.json

Wave.json

This allows balancing without code changes.

---

# Save System

Auto save

Every 30 seconds

On pause

On exit

On purchase

On death

Versioned save format

Migration support

Cloud overwrite detection

Conflict resolution

---

# Game Design

---

## Core Gameplay Loop

Player starts a run.

↓

Destroy enemies.

↓

Collect XP.

↓

Level up.

↓

Choose upgrades.

↓

Become stronger.

↓

Fight boss.

↓

Continue deeper.

↓

Eventually die.

↓

Receive permanent Credits.

↓

Spend Credits.

↓

Become stronger permanently.

↓

Start another run.

---

# Controls

Portrait mode.

Single finger.

Player drags ship.

Ship rotates automatically.

Weapons fire automatically.

No manual aiming.

No virtual joystick.

---

# Session Length

Typical

10-15 minutes

Minimum

5 minutes

Maximum

20 minutes

---

# Player Stats

Health

Shield

Armor

Movement Speed

Pickup Radius

Critical Chance

Critical Damage

Fire Rate

Projectile Speed

Projectile Size

Luck

XP Gain

Credit Gain

Salvage Multiplier

---

# Resources

XP

Only for current run.

Credits

Permanent currency.

Research

Permanent endgame currency.

Salvage Tokens

Prestige currency.

---

# Weapons

Every weapon has

Level

Damage

Cooldown

Projectile Count

Projectile Speed

Pierce

Bounce

Explosion Radius

Critical Modifier

Example weapons

Pulse Cannon

Laser Beam

Railgun

Tesla Coil

Drone

Missiles

Flamethrower

Gravity Orb

Orbital Laser

Nano Swarm

---

# Weapon Levels

Each weapon

Level 1-5

Level 5 may evolve.

Example

Laser V5

-

Critical Module V5

↓

Prism Laser

_Implementation note (Phase 3): built as a single-weapon evolution, not a two-weapon/module fusion —
`WeaponConfig.evolution` is `{ evolvedWeaponId, requiresArtifactId }`, so a weapon evolves once it
hits level 5 and the player has the named artifact equipped, rather than combining two maxed
weapons/modules as the "Laser V5 + Critical Module V5 → Prism Laser" example implies. Revisit if a
real two-input fusion mechanic is wanted later; per-level stat curves (`perLevelDamagePct`,
`perLevelCooldownReductionPct`) live directly on `WeaponConfig` rather than a separate per-level
table._

---

# Upgrades During Run

Every level

Choose 1 of 3.

Upgrade rarity

Common

Rare

Epic

Legendary

Example

+20% Fire Rate

+15% Damage

+1 Projectile

Projectiles Bounce

Enemies Explode

Gain Shield

Increase Pickup Radius

Gain Drone

Double Critical Damage

---

# Artifacts

Permanent collectibles.

Player equips 3.

Examples

Broken AI Core

+20% XP

Quantum Battery

+10% Fire Rate

Ancient Compass

+15% Loot

Warp Crystal

Move faster

Drone Controller

Start with Drone

_Implementation note (Phase 3): the "equips 3" cap and a real equip-selection flow are Phase 4 meta
progression scope (Artifact Vault) which doesn't exist yet. As a stopgap, `GameScene.startRun`
auto-equips every artifact in the content registry (all of it, not capped at 3) unless the
`start-run` bridge command's `artifactIds` payload says otherwise, and the default Inventory record
seeds the two starter artifacts above as owned+equipped. Revisit once Phase 4 adds real
ownership/equip-slot UI — the cap should be enforced there, not by content registry size._

---

# Enemy Types

Scout

Fast

Weak

Tank

Slow

High HP

Shooter

Long range

Kamikaze

Explodes

Swarm

Many weak enemies

Elite

Mini boss

Boss

Unique mechanics

_Implementation note (Phase 3): Elite shipped as a per-spawn affix roll (`WaveConfig.eliteChance` +
`DifficultyScalingConfig.eliteAffix`) applied to any of Scout/Tank/Shooter/Kamikaze/Swarm — a
health/damage/xp multiplier plus a distinct tint/size — rather than a distinct "mini boss" enemy
entity with its own config/kit. This matches "a normal enemy type with affixes applied" more than a
bespoke mini-boss; revisit if Elites should get unique behavior beyond stat scaling. Boss patterns
implemented so far are `projectile_spread`/`laser_sweep`/`missile_barrage` (see "Boss Fights" below)
— Summons/Shield phases/Area denial are not yet built._

---

# Wave System

Data driven.

Every wave defines

Duration

Spawn count

Enemy mix

Spawn interval

Elite chance

Boss trigger

Difficulty multiplier

---

# Boss Design

Boss every five minutes.

Boss mechanics

Projectile patterns

Laser sweep

Missile barrage

Summons

Shield phases

Area denial

Unique drops

_Implementation note (Phase 3): `BossConfig.phases[].patterns` (already `string[]` since Phase 1) is
now interpreted by a small pure pattern registry (`game/systems/bossPatterns.ts`) covering
`projectile_spread`/`laser_sweep`/`missile_barrage` — the boss picks its active phase by current hp
fraction against each phase's `hpThreshold`, then fires a random pattern from that phase's list on
an `attackIntervalMs` cadence. Summons/Shield phases/Area denial patterns aren't implemented yet;
add them to the registry (and to a boss's `patterns` content) when they're needed — the dispatch
mechanism doesn't need to change. "Boss every five minutes" is approximated by `WaveConfig.bossTrigger`
on the content-authored wave sequence rather than a literal 5-minute timer; single-sector content
currently has exactly one boss spawn per run (see plan.md's Phase 3 known simplifications)._

---

# Permanent Progression

Hangar

Increase ship stats.

Research Lab

Unlock passive bonuses.

Drone Bay

Unlock support drones.

Weapon Lab

Unlock new weapons.

Artifact Vault

Increase artifact capacity.

Crew

Idle bonuses.

_Implementation note (Phase 4): all six are config-driven cost curves (`cost(level) = baseCost *
costGrowth ^ level`, see `game/economy/costCurve.ts`) spent via `app/services/
metaProgressionService.ts` and rendered by minimally-styled Svelte pages behind a stopgap tabbed
"Base" screen (`App.svelte`) — Phase 5 owns the real nav/shared component library. Hangar levels
raise base Stats-model modifiers (flat/percent, per `HangarNodeConfig`) applied at run start exactly
like artifacts. Drone Bay/Weapon Lab are one-time unlocks (not leveled) that add to Inventory's
owned-id lists; owned drones permanently start every run as companion mounts, and one owned weapon
can be equipped as the run's starting weapon (`equippedWeaponIds[0]`, matching the existing
single-weapon-loadout gameplay model rather than a multi-weapon loadout). Artifact Vault's "increase
capacity" is `capacity = baseCapacity + level * capacityPerLevel` (base 3, +1/level, 5 levels) —
acquiring artifacts beyond the two starters isn't implemented yet (no loot drops/legendary chests
until Phase 6), so the Vault only equips/unequips within capacity today. Crew's "idle bonuses" are
flat Credits/Research-per-hour rates feeding directly into the Idle Mechanics calculation below —
see that section for the formula._

---

# Research Tree

Damage

Defense

Economy

Utility

Luck

XP

Movement

Critical

Drones

Lasers

Missiles

Exploration

_Implementation note (Phase 4): each branch has 3 tiers (36 nodes total) chained by a single linear
prerequisite (tier 2 requires tier 1, tier 3 requires tier 2) rather than a wider/branching graph —
`ResearchNodeConfig.prerequisiteIds` supports arbitrary graphs so this can grow later without a
schema change. Each node grants one `statModifier` effect (flat or percent) applied to the Stats
model at run start, spent with Research currency, unlocked via `game/systems/researchTree.ts`'s pure
`canUnlockNode` (not already unlocked + all prerequisites unlocked + affordable). The in-app tree
view (`ResearchLabPage.svelte`) is a flat list grouped by branch, not a canvas/SVG node graph —
deferred to Phase 5 polish._

---

# Idle Mechanics

Player gains

Credits

Research

Maximum offline

8 hours

Premium

24 hours

Offline reward

Can be doubled by watching rewarded ad.

_Implementation note (Phase 4): formalized as `game/economy/idleRewards.ts#computeIdleRewards`,
a pure function of `cappedElapsedMs = min(now - lastSeenAt, hasPremium ? 24h : 8h)` (satisfying "8
hours / 24 hours premium" literally), Crew's flat Credits/Research-per-hour rates
(`IdleConfig.baseCreditsPerHour`/`baseResearchPerHour` plus whatever's been hired in the Crew
screen), and a "last-run pace" heuristic — `IdleConfig.lastRunHeuristicWeight` (0.25 by default)
times the most recent `RunHistory` row's Credits-earned-per-hour pace, added on top of the base+Crew
rate. `app/services/idleRewardService.ts` runs this once on app boot (comparing against
`PlayerRecord.lastSeenAt`, bumped to now afterward) and grants the result; `OfflineRewardDialog.svelte`
displays it. The "watch ad to double" CTA is present but disabled/stubbed (`doubleIdleReward` is an
explicit no-op) since AdMob doesn't exist until Phase 6 — `settings.hasPremium` is likewise a stub
boolean until real IAP entitlement lands then._

---

# Prestige

Unlocked after clearing Sector 5.

Reset

Weapons

Credits

Run upgrades

Keep

Artifacts

Research

Salvage Tokens

Prestige unlocks

New sectors

Higher rarity

New enemies

New bosses

_Implementation note (Phase 4): `PrestigeConfig` gates on `sectorReached >= minSectorToPrestige`
(5) and awards `salvageTokensBase + salvageTokensPerSector * sectorReached` Salvage Tokens (10 base

- 5/sector by default — `game/economy/prestigeFormula.ts`, pure/unit-tested). `prestigeService.ts`
  resets Credits to 0 and Inventory's owned/equipped weapon ids (Weapons + run-upgrade-derived loadout
  state), preserves Research/unlocked-research-node-ids/Salvage Tokens/owned+equipped Artifacts/owned
  Drones, and — since sector _selection_ isn't consumed by gameplay yet (single-sector content, see
  the Enemy Types/Boss Design notes above) — "unlocks new sectors" is implemented as adding every
  currently-authored `SectorConfig` to `PlayerRecord.unlockedSectors`, forward-looking data rather than
  something `WaveSystem`/`GameScene` reads today. Hangar levels and Crew levels are deliberately NOT
  reset (this spec section doesn't list them either way; they're treated as permanent Credits sinks
  like Research rather than run-scoped state like Credits/Weapons — revisit if that reading is wrong).
  Because sector progression isn't wired into gameplay, `sectorReached` never advances through normal
  play yet, so Prestige is real and tested but not naturally reachable without directly setting
  `sectorReached` — see plan.md's Phase 4 notes._

---

# Difficulty Scaling

Each minute

Enemy HP +

Enemy Damage +

Spawn Count +

Elite Chance +

Boss HP +

Scaling stored in config.

---

# Economy

Soft Currency

Credits

Earned every run.

Hard Currency

None.

Premium Currency

None.

Avoid premium currency complexity.

Everything purchasable through gameplay.

_Implementation note (Phase 4): the per-run Credits payout formula (function of duration, kills,
waves cleared, and difficulty) is formalized in `game/economy/creditsFormula.ts#calculateCredits`:
a base curve (`creditsBase + creditsPerSecondSurvived * seconds + creditsPerKill * kills +
creditsPerWaveCleared * wavesCleared`) scaled by `1 + creditsDifficultyBonusPct * (difficultyMultiplier

- 1)`, where `difficultyMultiplier`is`DifficultyScalingConfig`'s enemy-health multiplier at the
moment the run ended — so two equally-long runs pay out differently if one survived into much higher
difficulty. Pure and unit-tested; all coefficients live in `EconomyConfig`, ready for a Phase 7
  Supabase Remote Config override._

---

# Monetization

Rewarded Ads

Extra Life

Double Credits

Double Offline Rewards

Upgrade Reroll

Legendary Chest

Interstitial

Maximum every 15 minutes.

Never before every run.

Premium

Remove Ads

Automatically grants all rewarded bonuses.

Cloud Save

Exclusive cosmetics

No gameplay advantages.

---

# LiveOps

Daily Challenge

Weekly Boss

Monthly Artifact

Seasonal Leaderboards

Limited skins

Remote balancing

---

# Statistics

Track

Runs Started

Runs Won

Runs Lost

Highest Wave

Highest Sector

Total Enemies

Credits Earned

Damage Done

Ads Watched

Purchases

Weapons Used

Bosses Defeated

Play Time

---

# Future Expansion

Guilds

Co-op

PvP Leaderboards

New Ships

Ship Classes

Daily Missions

Achievements

Events

Battle Pass

Pets

Seasonal Worlds

Endless Mode

Challenge Modifiers

Random Mutators

Ship Skins

Weapon Skins

Sound Packs

Accessibility Options

Controller Support

Cloud Cross Save
