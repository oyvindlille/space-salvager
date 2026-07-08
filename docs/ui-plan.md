# Space Salvager — UI, Menus & Navigation Plan (v1.0)

This is the companion to `plan.md` covering everything `plan.md` Phase 5 only gestures at: the concrete screen inventory, navigation hierarchy, dialog/HUD spec, and component structure for the Svelte UI shell. `plan.md` still owns sequencing (when each screen gets built); this doc owns _what each screen is, what's on it, and how you get there_.

Every actionable item is a checkbox, same convention as `plan.md`. Update this file as screens land.

---

## 1. Design principles

- **One-thumb reachable.** Portrait, single-hand phone use is the primary context (spec: single-finger drag controls). Primary navigation and primary actions live in the bottom third of the screen; passive/read-only content can live higher.
- **Menus never block offline play.** Every screen must render and be usable with zero network — cloud/ad/IAP state shows as a disabled/pending affordance, never a blocking spinner over the whole screen.
- **Chrome is Svelte, gameplay is Phaser — no exceptions.** Even the pause overlay and death screen are Svelte DOM layered over (or replacing) the Phaser canvas, not drawn by Phaser. See `CLAUDE.md`.
- **Currency and progress are always visible where relevant.** Any screen that lets the player spend Credits/Research/Salvage Tokens shows the current balance in the same glance — no navigating away to check "can I afford this."
- **No dead ends.** Every screen has an obvious way back (tab bar, back button, or explicit "Continue") — this matters more than usual because Phase 6 will hang ad/purchase CTAs off several of these screens and a dead end there is a monetization bug, not just a UX one.

## 2. Screen taxonomy

Three tiers, each with different rules:

| Tier        | Definition                                             | Examples                                                           | Rules                                                                                                                                                                                                                             |
| ----------- | ------------------------------------------------------ | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Page**    | A routed, full-screen destination. Back/tab-navigable. | Main Menu, Hangar, Shop, Settings                                  | Lives under `src/app/ui/pages/`. Has a route. Deep-linkable in principle.                                                                                                                                                         |
| **Dialog**  | A modal that interrupts flow and demands a decision.   | Upgrade Choice, Offline Reward, Purchase Confirm, Prestige Confirm | Lives under `src/app/ui/dialogs/`. Not routed — opened/closed via store state. Always has an explicit dismiss/confirm; never dismisses on outside-tap if it represents a consequential choice (upgrade pick, purchase, prestige). |
| **Overlay** | Non-modal chrome layered on top of gameplay or a page. | In-run HUD, pause button, daily-event banner, toast/snackbar       | Lives under `src/app/ui/components/`. Doesn't block input to what's beneath unless explicitly paused.                                                                                                                             |

## 3. Navigation architecture

- [ ] Router: lightweight hash- or memory-based router (`svelte-spa-router` or a ~50-line hand-rolled one — SvelteKit is explicitly not in the stack per spec). Recommend hand-rolled given the route count is small and fixed (not content-driven), avoiding an extra dependency for something this small.
- [ ] Router lives in `app/services/router.ts` + a `<Router>` root component in `App.svelte`; route table is a flat list (no nesting needed — see route table below), each entry `{ path, component, tab? }`.
- [ ] Navigation state (current route, tab) is a Svelte store (`app/stores/navigationStore.ts`), not component-local — dialogs and the HUD need to react to "what page are we on" (e.g., don't show the bottom tab bar during a run).
- [ ] **Back-stack policy**: top-level tabs (Play/Base/Shop/Inventory/Settings) don't stack — switching tabs replaces, doesn't push. Drill-ins (e.g., Hangar → a specific upgrade's detail) push and pop normally. In-run and its dialogs are entirely outside the routed stack (see §4).

### Route table

| Path            | Page component     | Bottom tab? | Notes                                                                                                                                                                                        |
| --------------- | ------------------ | :---------: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`             | `MainMenuPage`     |    Play     | Landing screen post-boot. Shows Play CTA, daily banner, currency bar.                                                                                                                        |
| `/loadout`      | `LoadoutPage`      |      —      | Pre-run weapon/artifact/drone selection. Pushed from Main Menu's Play CTA.                                                                                                                   |
| `/base`         | `BasePage`         |    Base     | Tabbed container for the six meta systems (§5.2) — not six separate routes, one page with an internal tab strip, so switching between Hangar/Research/etc. doesn't feel like leaving "home". |
| `/shop`         | `ShopPage`         |    Shop     | IAP + rewarded-ad-adjacent purchases, cosmetics.                                                                                                                                             |
| `/inventory`    | `InventoryPage`    |  Inventory  | Owned weapons/artifacts/drones/skins, equip/unequip.                                                                                                                                         |
| `/settings`     | `SettingsPage`     |  Settings   | Audio, accessibility, account (cloud save/link), legal links.                                                                                                                                |
| `/achievements` | `AchievementsPage` |      —      | Reached from Settings or a badge on the tab bar; not a primary tab (secondary content).                                                                                                      |
| `/statistics`   | `StatisticsPage`   |      —      | Reached from Settings.                                                                                                                                                                       |
| _(non-routed)_  | `RunPage`          |      —      | Hosts `PhaserHost` + HUD overlay. Entered from Loadout's "Start Run", exited only via death/quit — deliberately outside the tab bar/back-stack so accidental back-nav can't orphan a run.    |
| _(non-routed)_  | `RunSummaryPage`   |      —      | Shown immediately after `run-ended`, replaces `RunPage`; "Continue" returns to `/` (Main Menu).                                                                                              |

**Bottom tab bar** (5 tabs, visible on all routed pages except `/loadout`, `RunPage`, `RunSummaryPage`): **Play · Base · Shop · Inventory · Settings**. Achievements/Statistics are intentionally not tabs — they're read-mostly and would dilute the five-tab bar's thumb real estate; surface a notification dot on Settings or Base when a new achievement unlocks instead.

- [ ] Build `TabBar.svelte` with the 5 entries above, active-state styling, safe-area-aware bottom padding (`env(safe-area-inset-bottom)`).
- [ ] Build the router + route table + `navigationStore`.
- [ ] Wire `RunPage`/`RunSummaryPage` as bridge-driven state, not router-driven (see §4).

## 4. In-run flow (non-routed)

The run itself is intentionally outside the page router — it's driven by `gameBridge` state, not a URL, because it has its own strict lifecycle (can't be casually back-button'd out of) and Phaser owns its authoritative state per `CLAUDE.md`.

```
Main Menu (Play) → Loadout → [start-run command] → RunPage (Phaser + HUD)
                                                          │
                                    level-up event ───────┼──→ Upgrade Choice dialog (modal, hard-pauses)
                                    pause tap    ─────────┼──→ Pause overlay (Resume / Settings / Quit to Menu)
                                    boss-spawned ─────────┼──→ Boss intro banner (non-blocking, ~2s)
                                                          │
                                    run-ended event ──────┴──→ RunSummaryPage → [Continue] → Main Menu
```

- [ ] `RunPage.svelte`: full-bleed `PhaserHost` + a HUD overlay layer (`HudOverlay.svelte`) that never intercepts pointer events except on its own controls (pause button), so drag-to-move underneath keeps working.
- [ ] `HudOverlay.svelte` contents (top-to-bottom, respecting safe-area insets):
  - [ ] Top bar: HP bar, Shield bar (segmented, only shown if player has shield), wave/timer readout, pause button (top-right corner, large tap target).
  - [ ] Left/right edges: none by default — keep the play field unobstructed; only the top bar and a slim bottom XP bar have chrome.
  - [ ] Bottom: XP bar (thin, full-width) + level indicator.
  - [ ] Transient: boss intro banner (top, auto-dismiss), damage-number/pickup toasts if used (small, non-blocking).
- [ ] `PauseOverlay.svelte`: dims the canvas, shows Resume / Settings (opens Settings as a dialog-in-front-of-pause, not a full nav away from the run) / Quit to Menu (confirmation required — quitting mid-run forfeits the run per spec's "eventually die" loop, unless Extra Life logic applies later in Phase 6).
- [ ] `UpgradeChoiceDialog.svelte`: 3 cards (icon, name, rarity color, description), tap to confirm immediately (no separate confirm step — speed matters mid-combat), rarity border color per Common/Rare/Epic/Legendary.
- [ ] `BossIntroBanner.svelte`: boss name/portrait slide-in, auto-dismisses after ~2s, doesn't pause.

## 5. Page-by-page breakdown

### 5.1 `MainMenuPage`

- [ ] Currency bar (Credits, Research, Salvage Tokens — icon + count) pinned at top, always visible on this page.
- [ ] Primary "Play" CTA — large, centered/lower-third, single tap → `/loadout`.
- [ ] Daily/LiveOps banner slot (Phase 9-ready; renders nothing until Phase 7/9 populate it — reserve the layout space now so adding it later isn't a relayout).
- [ ] Ship/hangar preview art (cosmetic — shows currently equipped ship skin).
- [ ] Secondary entry points: badge/icon linking to Achievements and Statistics (not full tabs, see §3).

### 5.2 `BasePage` (tabbed: Hangar / Research / Drone Bay / Weapon Lab / Artifact Vault / Crew)

One page, internal secondary tab strip (not the bottom nav) — see design rationale in the route table.

- [ ] `BaseTabStrip.svelte` — horizontal scrollable tab strip, six entries, persists last-selected tab across visits (store, not route param, since these aren't routed).
- [ ] **Hangar** sub-view: list of ship stat upgrades (Health/Shield/Armor/Speed/etc.), each row = name, current level, effect preview, cost, buy button (disabled + reason shown if unaffordable — never just hidden).
- [ ] **Research Lab** sub-view: the 12-branch tree (§ needs its own component — `ResearchTreeView.svelte`, pannable/zoomable canvas or grouped accordion-per-branch as a simpler v1 fallback if the full tree graph proves too complex for v1).
- [ ] **Drone Bay** sub-view: grid of unlockable support drones, same row pattern as Hangar.
- [ ] **Weapon Lab** sub-view: grid of unlockable weapons (separate from Inventory's equip flow — this is _unlocking_, Inventory is _equipping_).
- [ ] **Artifact Vault** sub-view: capacity upgrades + owned artifact list (equip toggle lives in Inventory/Loadout, this page is capacity + acquisition).
- [ ] **Crew** sub-view: idle-bonus roster, each crew member = passive multiplier + unlock cost.
- [ ] Shared row/card component (`UpgradeRow.svelte`) reused across all six sub-views — name, icon, level/owned state, cost, effect delta, buy/unlock action — so these six screens feel like one system, not six bespoke UIs.

### 5.3 `ShopPage`

- [ ] Sections: Remove Ads, Starter Pack, Credit Packs, Cosmetic Skins, Season Pass — per spec's Purchases list.
- [ ] Each IAP item: price (from platform billing, not hardcoded), purchase button, "owned"/"active" state for non-consumables.
- [ ] Cosmetic items show a preview (ship re-skinned) before purchase.
- [ ] No premium/hard currency anywhere on this page — every price is real-money (IAP) or, for the non-monetary parts, this page simply doesn't have a soft-currency section (that's Base, not Shop).

### 5.4 `InventoryPage`

- [ ] Filterable list/grid: Weapons / Artifacts / Drones / Skins (tab or segmented control within the page).
- [ ] Equip/unequip toggles, with the 3-artifact-max constraint enforced in the UI (disable further equips past 3 with an explanatory tooltip, not a silent failure).
- [ ] Tapping an item shows a detail sheet (bottom sheet, not full navigation) with full stats/description.

### 5.5 `LoadoutPage`

- [ ] Starting weapon selection (from unlocked Weapon Lab entries).
- [ ] Equipped artifacts (up to 3, pulled from current Inventory equip state — editable here too, so the player isn't forced to leave and come back).
- [ ] Equipped drone(s) if unlocked.
- [ ] "Start Run" CTA at the bottom, disabled only if no weapon is selected (there's always a default starter weapon so this should rarely trigger).

### 5.6 `SettingsPage`

- [ ] Audio: three sliders (Music/Effects/UI) bound to Howler group gains, live-preview on drag.
- [ ] Accessibility: colorblind palette toggle, reduced screen-shake/flash toggle, control sensitivity slider.
- [ ] Account: sign-in state (anonymous vs. linked), "Link Apple/Google/Email" CTA (Phase 7), cloud save status + manual "Sync now".
- [ ] Legal: privacy policy / terms links (required for store listing — placeholder links until legal content exists).
- [ ] "Restore Purchases" button (IAP requirement on both stores).

### 5.7 `AchievementsPage` / `StatisticsPage`

- [ ] Achievements: grid/list, locked (silhouette + progress bar) vs. unlocked (full art + unlock date) states.
- [ ] Statistics: the full spec list (Runs Started/Won/Lost, Highest Wave/Sector, Total Enemies, Credits Earned, Damage Done, Ads Watched, Purchases, Weapons Used, Bosses Defeated, Play Time) as a simple label/value list — no chart needed for v1, a dashboard visualization can be a post-launch nice-to-have.

### 5.8 `RunSummaryPage`

- [ ] Headline stats (duration, wave/sector reached, kills, Credits earned).
- [ ] Rewarded-ad CTAs (Double Credits, Legendary Chest) — stubbed/hidden until Phase 6, but reserve the layout slot now.
- [ ] "Continue" CTA → Main Menu. This is the only exit from this page (no back button — prevents landing in a half-finished-run limbo state).

## 6. Dialog inventory

| Dialog                   | Trigger                                                                           |                          Blocking?                           | Dismiss behavior                                                                                                                                                                     |
| ------------------------ | --------------------------------------------------------------------------------- | :----------------------------------------------------------: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `UpgradeChoiceDialog`    | `level-up` bridge event                                                           |                             Yes                              | Must pick one of three — no outside-tap dismiss.                                                                                                                                     |
| `OfflineRewardDialog`    | App resume with idle time accrued                                                 |                             Yes                              | Claim (with optional "watch ad to double") or dismiss to claim base amount — never silently discarded.                                                                               |
| `PurchaseConfirmDialog`  | Tapping a Shop/Base buy action with a real-money or high-value soft-currency cost | Yes (for real-money; soft-currency small buys can skip this) | Confirm/cancel.                                                                                                                                                                      |
| `PrestigeConfirmDialog`  | Tapping Prestige in Base                                                          |                             Yes                              | Explicit two-step confirm (irreversible, resets weapons/credits) — show exactly what's reset vs. kept, pulled live from `PrestigeService` so this never drifts from actual behavior. |
| `RestorePurchasesResult` | Settings "Restore Purchases"                                                      |                             Yes                              | Ack only.                                                                                                                                                                            |

- [ ] All dialogs share a `Dialog.svelte` base component (backdrop, card, close affordance policy driven by a `dismissible` prop) so blocking/non-blocking behavior is enforced structurally, not by convention per-dialog.

## 7. Component library starter set

Build these as generic, reusable atoms before building page-specific layouts — every page above reuses them:

- [ ] `Button.svelte` (primary/secondary/danger variants, disabled + reason-tooltip support).
- [ ] `CurrencyPill.svelte` (icon + formatted count, used in the top bar and anywhere a cost is shown).
- [ ] `StatRow.svelte` / `UpgradeRow.svelte` (shared across Base sub-views and Inventory).
- [ ] `Card.svelte` (used for upgrade-choice options, shop items, achievement tiles).
- [ ] `Dialog.svelte` (base modal shell, see §6).
- [ ] `TabBar.svelte` / `BaseTabStrip.svelte` (see §3, §5.2).
- [ ] `ProgressBar.svelte` (HP/Shield/XP bars — parameterized by fill %, color, segments).
- [ ] Number formatting util (`formatCurrency`, `formatDuration`) in `app/services/` — large-number formatting (1.2K/3.4M) will matter quickly given idle-game currency growth; build it once, not per-screen.

## 8. State ownership per screen

Consistent with `plan.md` §1.2's Phase/Svelte ownership split:

- [ ] `navigationStore` — current route/tab (router-owned).
- [ ] `playerStore` — live player stats, populated from `hud-tick`/`player-stats-changed` bridge events during a run; otherwise hydrated from Dexie `player` table.
- [ ] `metaStore` — Credits/Research/Salvage Tokens balances + unlocked content, read/written by `MetaProgressionService` (Base, Shop, Loadout, Inventory all read this one store rather than each querying Dexie directly).
- [ ] `runStore` — ephemeral, only populated during `RunPage`/`RunSummaryPage` lifetime (run-in-progress stats, last run's summary payload).
- [ ] `settingsStore` — audio/accessibility/account state, persisted to Dexie `settings` table on change.
- [ ] Every store above is a thin wrapper (Svelte 5 runes or writable store) over a service that owns the actual Dexie/bridge interaction — pages never call Dexie directly, matching the "no system reads raw data directly" principle already established for game config in `plan.md` §1.1.

## 9. Responsive & platform considerations

- [ ] All pages respect `env(safe-area-inset-*)` for notches/home-indicators (relevant on iOS, and Android gesture-nav bars).
- [ ] Tap targets minimum 44×44pt (iOS HIG baseline) — applies to the tab bar, upgrade cards, and especially the in-run pause button which must be reliably tappable one-handed during frantic gameplay.
- [ ] Text scales relative to the `portrait-viewport` container (already `vh`-based per Phase 0's `app.css`), not fixed px, so the same layout works across the phone-size range without a separate tablet layout for v1.
- [ ] Dark theme is the only theme for v1 (matches spec's space/salvage aesthetic and `app.css`'s `color-scheme: dark` from Phase 0) — no light-mode requirement noted anywhere in spec, don't build one speculatively.

## 10. Open decisions (need your call before Phase 5 implementation)

- [ ] **Base page tabs vs. six routes**: this doc recommends one `/base` page with an internal tab strip (§5.2) over six separate routes, to keep the bottom nav at 5 items and keep meta-progression feeling like one coherent "home base." Confirm or override.
- [ ] **Research tree visualization**: full pannable node-graph vs. simpler grouped-accordion-per-branch for v1. Recommend starting with the accordion (much less UI risk) and upgrading to a graph view later if playtesting shows the tree structure itself is a selling point worth the extra work.
- [ ] **Achievements/Statistics as tabs vs. secondary pages**: this doc recommends secondary (reached via badge/Settings), keeping the tab bar at 5. Confirm or override if you'd rather they be top-level.

---

## Cross-reference

This doc expands `plan.md` Phase 5 ("Full UI/UX Shell"). When Phase 5 work starts, treat the checkboxes in this file as the authoritative task list for that phase — `plan.md` Phase 5 should be read as pointing here rather than duplicating the detail.
