# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

This is a working Vite + Svelte 5 + TypeScript + Phaser 3 project, past scaffolding and into active feature work. Current progress is tracked in `plan.md` (sequential roadmap with checkboxes — always check it for current phase/status before starting new work) and `docs/ui-plan.md` (UI/menu/navigation detail). Keep `spec.md` as the design source of truth for mechanics, stats, and systems — check it before introducing new ones, and update it if design decisions change.

## Commands

```bash
npm run dev          # Vite dev server
npm run build         # Production build
npm run preview       # Preview production build
npm run typecheck     # svelte-check + tsc
npm run lint           # eslint + prettier --check
npm run format          # prettier --write
npm run test            # vitest run
npm run test:watch       # vitest watch mode
```

Path aliases (`vite.config.ts` + `tsconfig.app.json`): `$app/*` → `src/app`, `$game/*` → `src/game`, `$lib/*` → `src/lib`. Use these instead of relative imports across the Svelte/Phaser boundary.

## Project overview

Space Salvager is a portrait-oriented mobile roguelite "bullet heaven" with idle-inspired meta progression. Runs are 8-20 minutes; the core loop is: survive waves → collect XP → level up → pick an upgrade → fight a boss every 5 minutes → eventually die → earn permanent Credits → spend on meta progression → run again.

## Technology stack

- **UI shell**: Svelte 5 + TypeScript + Vite — all menus, shop, upgrades, achievements, inventory, and settings screens.
- **Game engine**: Phaser 3 — owns gameplay only (rendering, input, collision, animation, particles, camera, enemy AI, wave spawning, physics, audio playback). Phaser and Svelte are strictly separated: Svelte never renders gameplay, Phaser never renders UI chrome.
- **Mobile**: Capacitor targeting Android and iOS, with native plugins for AdMob, IAP, Haptics, StatusBar, SplashScreen, Local Notifications, App Lifecycle.
- **Persistence**: Dexie over IndexedDB. Stores: Player, RunHistory, Inventory, Artifacts, Settings, Achievements, Statistics. Save format is versioned with migration support.
- **Backend**: Supabase, used ONLY for cloud save, leaderboards, analytics, remote config, daily events, account sync, and auth (anonymous first, upgradeable to Apple/Google/Email). Supabase is not the source of truth for gameplay — the game must be fully playable offline.
- **Analytics**: Firebase Analytics (tutorial completion, ads watched, purchases, run duration, highest sector, retention, crash reports).
- **Ads**: Google AdMob — rewarded video and interstitial only, no banners. Interstitials: max once per 15 minutes, never during gameplay, never immediately before a run starts. Rewarded ad payouts must only be granted after a successful ad callback.
- **Purchases**: Google Play Billing / Apple StoreKit. No premium/hard currency — everything is earnable through play; purchases are convenience/cosmetic only (Remove Ads, Starter Pack, Credit Packs, Cosmetic Skins, Season Pass).
- **Audio**: Howler.js with separate Music/Effects/UI volume groups.
- **Asset pipeline**: Aseprite sprites → texture atlases, WebP for compressed images, OGG/AAC for audio.

## Intended folder structure

```
src/
  app/            # Svelte UI shell
    ui/
      components/
      dialogs/
      pages/
    stores/
    services/
  game/           # Phaser gameplay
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
```

## Core design constraints to preserve

- **Data-driven everything**: weapon, enemy, boss, artifact, upgrade, and wave values must never be hardcoded — they live in JSON config (`Weapon.json`, `Enemy.json`, `Boss.json`, `Artifact.json`, `Upgrade.json`, `Wave.json`) so balance changes don't require code changes. New gameplay-affecting numbers should go in config under `game/config/`, not inline in system/entity code.
- **Controls**: single-finger drag only, portrait mode. Ship rotation and weapon firing are automatic — never add manual aim or a virtual joystick.
- **Save system**: autosave every 30s, plus on pause/exit/purchase/death. Save format must be versioned with migration support, and cloud sync must handle overwrite detection/conflict resolution rather than blind last-write-wins.
- **Currency model**: Credits (soft, permanent), Research (permanent endgame), Salvage Tokens (prestige). Deliberately no hard/premium currency — don't introduce one.
- **Prestige**: unlocked after clearing Sector 5; resets weapons/credits/run upgrades but keeps Artifacts, Research, and Salvage Tokens.
- **Monetization boundaries**: rewarded ads grant convenience only (extra life, double credits, offline reward doubling, reroll, legendary chest) — never mandatory progression or pay-to-win mechanics.

## Commit workflow

Commit work incrementally rather than accumulating one large diff. Once a logical unit of work (a phase step, a system, a fix) is complete and the change becomes large enough that squashing it into the next unrelated change would muddy the history, commit it before moving on — don't wait until the end of a long session to commit everything at once.

Never add a co-author trailer (e.g. `Co-Authored-By`) to commits.
