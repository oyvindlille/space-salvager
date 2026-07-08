import Phaser from 'phaser';
import { commandBridge, eventBridge, type UpgradeChoice } from '$app/services/gameBridge';
import { CONFIG_REGISTRY_KEY } from './BootstrapScene';
import type { ConfigRegistries } from '$game/config/loader';
import type { EnemyConfig, WeaponConfig } from '$game/config/schemas';
import { createPlayerStatSheet, type PlayerStatKey, type StatSheet } from '$game/systems/stats';
import { PLAYER_BASE_STATS } from '$game/config/playerBaseStats';
import { InputSystem, type Vec2 } from '$game/systems/inputSystem';
import { WeaponSystem } from '$game/systems/weaponSystem';
import { DamageSystem } from '$game/systems/damageSystem';
import { LevelSystem } from '$game/systems/levelSystem';
import { RunSystem } from '$game/systems/runSystem';
import { WaveSystem } from '$game/systems/waveSystem';
import { rollChoices } from '$game/systems/upgradeSystem';
import { calculateCredits } from '$game/economy/creditsFormula';
import { StatusEffectSystem } from '$game/systems/statusEffectSystem';
import {
  computeHomingVelocity,
  findChainTargets,
  findNearest,
  findWithinCone,
  findWithinRadius,
  findWithinSegment,
  type Target,
} from '$game/systems/weaponMath';
import { OrbitalRig } from '$game/weapons/orbitalRig';
import { ComponentRegistry } from '$game/entities/componentRegistry';
import type {
  HealthComponent,
  ShieldComponent,
  WeaponMountComponent,
} from '$game/entities/components';
import { createRng, type Rng } from '$game/utils/rng';
import { CirclePool } from '$game/utils/circlePool';

const PLAYER_ENTITY_ID = 'player';
const CONTACT_DAMAGE_INTERVAL_MS = 500;
const XP_MAGNET_SPEED = 320;
const HUD_TICK_INTERVAL_MS = 100;
/** Fixed blast radius for the "Enemies Explode" upgrade — the upgrade's `amount` supplies damage. */
const EXPLODE_ON_DEATH_RADIUS_PX = 80;
/** Fixed bounce-search radius for the "Projectiles Bounce" upgrade. */
const PROJECTILE_BOUNCE_RADIUS_PX = 160;

export class GameScene extends Phaser.Scene {
  private registries!: ConfigRegistries;
  private rng!: Rng;

  private ship!: Phaser.GameObjects.Arc;
  private shipHeading!: Phaser.GameObjects.Rectangle;
  private pointerTarget: Vec2 | null = null;
  private paused = false;
  private runActive = false;
  private awaitingUpgradeChoice = false;

  private enemiesGroup!: Phaser.Physics.Arcade.Group;
  private projectilesGroup!: Phaser.Physics.Arcade.Group;
  private xpGroup!: Phaser.Physics.Arcade.Group;
  private rigGroup!: Phaser.Physics.Arcade.Group;
  private enemyPool!: CirclePool;
  private projectilePool!: CirclePool;
  private xpPool!: CirclePool;
  private rigPool!: CirclePool;

  private readonly inputSystem = new InputSystem();
  private readonly weaponSystem = new WeaponSystem();
  private readonly damageSystem = new DamageSystem();
  private readonly levelSystem = new LevelSystem();
  private readonly runSystem = new RunSystem();
  private readonly statusEffectSystem = new StatusEffectSystem();
  private waveSystem!: WaveSystem;
  private waveIndex = 0;

  private readonly health = new ComponentRegistry<HealthComponent>();
  private readonly shields = new ComponentRegistry<ShieldComponent>();
  private readonly weapons = new ComponentRegistry<WeaponMountComponent>();
  /** One orbiting rig per weapon mount that needs one (drone/swarm/orbital types). */
  private readonly rigs = new Map<string, { rig: OrbitalRig; positions: Vec2[] }>();
  private stats!: StatSheet<PlayerStatKey>;
  private weaponId = 'pulse_cannon';

  // Special upgrade-effect state (reset per run in `startRun`) — see `applyUpgrade`.
  private bonusProjectileCount = 0;
  private projectilesBounce = false;
  private enemiesExplodeOnDeath = false;
  private explodeOnDeathDamage = 0;
  private companionDroneMountIds: string[] = [];

  private hudAccumulatorMs = 0;

  constructor() {
    super('Game');
  }

  create(): void {
    this.registries = this.registry.get(CONFIG_REGISTRY_KEY) as ConfigRegistries;

    this.ship = this.add.circle(this.scale.width / 2, this.scale.height * 0.75, 14, 0x66ccff);
    this.ship.setVisible(false);
    this.physics.add.existing(this.ship);
    (this.ship.body as Phaser.Physics.Arcade.Body).setCollideWorldBounds(true);
    this.shipHeading = this.add.rectangle(this.ship.x, this.ship.y - 18, 4, 14, 0xffffff);
    this.shipHeading.setVisible(false);

    this.enemiesGroup = this.physics.add.group();
    this.projectilesGroup = this.physics.add.group();
    this.xpGroup = this.physics.add.group();
    this.rigGroup = this.physics.add.group();
    this.enemyPool = new CirclePool(this, this.enemiesGroup, 14, 0xff5566);
    this.projectilePool = new CirclePool(this, this.projectilesGroup, 4, 0xffee88);
    this.xpPool = new CirclePool(this, this.xpGroup, 5, 0x66ffaa);
    // Orbiting rig sprites (drones/swarm/orbital blades) are hit-tested with pure math, not
    // physics overlap, so `rigGroup` is never wired into an `overlap()` call.
    this.rigPool = new CirclePool(this, this.rigGroup, 6, 0x99aaff);

    this.physics.add.overlap(this.projectilesGroup, this.enemiesGroup, (projObj, enemyObj) =>
      this.handleProjectileHitsEnemy(
        projObj as Phaser.GameObjects.Arc,
        enemyObj as Phaser.GameObjects.Arc,
      ),
    );
    this.physics.add.overlap(this.ship, this.enemiesGroup, (_shipObj, enemyObj) =>
      this.handleEnemyTouchesPlayer(enemyObj as Phaser.GameObjects.Arc),
    );
    this.physics.add.overlap(this.ship, this.xpGroup, (_shipObj, orbObj) =>
      this.handleXpPickup(orbObj as Phaser.GameObjects.Arc),
    );

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.pointerTarget = { x: pointer.x, y: pointer.y };
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown) this.pointerTarget = { x: pointer.x, y: pointer.y };
    });
    this.input.on('pointerup', () => {
      this.pointerTarget = null;
    });

    commandBridge.on('pause', () => {
      this.paused = true;
      this.updatePhysicsPauseState();
    });
    commandBridge.on('resume', () => {
      this.paused = false;
      this.updatePhysicsPauseState();
    });
    commandBridge.on('start-run', (payload) => this.startRun(payload?.loadoutWeaponId));
    commandBridge.on('select-upgrade', ({ upgradeId }) => this.applyUpgrade(upgradeId));

    eventBridge.emit('game-ready', undefined);
  }

  private startRun(loadoutWeaponId?: string): void {
    this.rng = createRng(Date.now() ^ 0x9e3779b9);
    this.weaponId = loadoutWeaponId ?? this.registries.weapons.all()[0].id;
    this.stats = createPlayerStatSheet(PLAYER_BASE_STATS);

    this.health.set(PLAYER_ENTITY_ID, {
      current: this.stats.get('health'),
      max: this.stats.get('health'),
    });
    this.shields.set(PLAYER_ENTITY_ID, {
      current: this.stats.get('shield'),
      max: this.stats.get('shield'),
    });
    for (const rigEntry of this.rigs.values()) rigEntry.rig.destroy();
    this.rigs.clear();
    this.weapons.clear();
    this.weapons.set(PLAYER_ENTITY_ID, { weaponId: this.weaponId, cooldownRemainingMs: 0 });
    this.statusEffectSystem.reset();
    this.bonusProjectileCount = 0;
    this.projectilesBounce = false;
    this.enemiesExplodeOnDeath = false;
    this.explodeOnDeathDamage = 0;
    this.companionDroneMountIds = [];
    this.levelSystem.reset();
    this.runSystem.start(this.time.now);

    this.waveIndex = 0;
    this.waveSystem = new WaveSystem(this.registries.waves.all()[0]);

    this.enemyPool.releaseAll();
    this.projectilePool.releaseAll();
    this.xpPool.releaseAll();
    this.rigPool.releaseAll();

    this.ship.setPosition(this.scale.width / 2, this.scale.height * 0.75);
    this.ship.setVisible(true);
    this.shipHeading.setVisible(true);
    this.pointerTarget = null;
    this.paused = false;
    this.awaitingUpgradeChoice = false;
    this.runActive = true;
    this.updatePhysicsPauseState();
  }

  /**
   * Arcade Physics keeps stepping every frame independent of `update()`'s early return — bodies
   * with existing velocity would otherwise keep moving (and colliding) while "paused". Pausing the
   * physics world itself is what actually freezes gameplay during the upgrade dialog/pause menu.
   */
  private updatePhysicsPauseState(): void {
    if (this.paused || this.awaitingUpgradeChoice || !this.runActive) {
      this.physics.world.pause();
    } else {
      this.physics.world.resume();
    }
  }

  private endRun(): void {
    this.runActive = false;
    this.ship.setVisible(false);
    this.shipHeading.setVisible(false);
    (this.ship.body as Phaser.Physics.Arcade.Body).setVelocity(0, 0);
    this.enemyPool.releaseAll();
    this.projectilePool.releaseAll();
    this.xpPool.releaseAll();
    for (const rigEntry of this.rigs.values()) rigEntry.rig.destroy();
    this.rigs.clear();
    this.rigPool.releaseAll();
    this.updatePhysicsPauseState();

    const stats = this.runSystem.finalize(this.time.now);
    const economy = this.registries.economy.all()[0];
    const creditsEarned = Math.round(
      calculateCredits(economy, {
        durationMs: stats.durationMs,
        kills: stats.kills,
        wavesCleared: this.waveIndex,
      }) *
        (1 + this.stats.get('creditGain')),
    );

    eventBridge.emit('run-ended', { ...stats, creditsEarned });
  }

  update(_time: number, delta: number): void {
    if (!this.runActive || this.paused || this.awaitingUpgradeChoice) return;

    this.updateMovement();
    this.updateEnemyAi();
    this.updateWaveSpawning(delta);
    this.updateRigs(delta);
    this.updateWeaponFiring(delta);
    this.updateMissiles(delta);
    this.updateXpMagnet();
    this.updateStatusEffects(delta);
    this.tickHud(delta);
  }

  private updateMovement(): void {
    const maxSpeed = this.stats.get('movementSpeed');
    const velocity = this.inputSystem.computeVelocity(
      { x: this.ship.x, y: this.ship.y },
      this.pointerTarget,
      maxSpeed,
    );
    (this.ship.body as Phaser.Physics.Arcade.Body).setVelocity(velocity.x, velocity.y);

    if (velocity.x !== 0 || velocity.y !== 0) {
      this.ship.rotation = Math.atan2(velocity.y, velocity.x) + Math.PI / 2;
    }
    const offsetAngle = this.ship.rotation - Math.PI / 2;
    this.shipHeading.setPosition(
      this.ship.x + Math.cos(offsetAngle) * -18,
      this.ship.y + Math.sin(offsetAngle) * -18,
    );
    this.shipHeading.rotation = this.ship.rotation;
  }

  /** SeekPlayer AI: every active enemy accelerates directly toward the player each frame. */
  private updateEnemyAi(): void {
    for (const child of this.enemiesGroup.getChildren()) {
      const enemy = child as Phaser.GameObjects.Arc;
      if (!enemy.active) continue;
      const moveSpeed = enemy.getData('moveSpeed') as number;
      const dx = this.ship.x - enemy.x;
      const dy = this.ship.y - enemy.y;
      const distance = Math.hypot(dx, dy) || 1;
      (enemy.body as Phaser.Physics.Arcade.Body).setVelocity(
        (dx / distance) * moveSpeed,
        (dy / distance) * moveSpeed,
      );
    }
  }

  private updateWaveSpawning(delta: number): void {
    if (this.waveSystem.isComplete) {
      const waves = this.registries.waves.all();
      this.waveIndex = Math.min(this.waveIndex + 1, waves.length - 1);
      this.waveSystem.setWave(waves[Math.min(this.waveIndex, waves.length - 1)]);
      this.runSystem.setWave(this.waveIndex + 1);
    }

    const enemyId = this.waveSystem.tick(delta, this.rng);
    if (enemyId) this.spawnEnemy(this.registries.enemies.get(enemyId));
  }

  private spawnEnemy(config: EnemyConfig): void {
    const spawn = this.randomEdgePosition();
    const obj = this.enemyPool.acquire(spawn.x, spawn.y);
    const entityId = `enemy_${Phaser.Utils.String.UUID()}`;
    obj.setData('entityId', entityId);
    obj.setData('contactDamage', config.contactDamage);
    obj.setData('xpReward', config.xpReward);
    obj.setData('lastContactAt', -Infinity);
    obj.setData('moveSpeed', config.moveSpeed);
    this.health.set(entityId, { current: config.health, max: config.health });
  }

  private randomEdgePosition(): Vec2 {
    const { width, height } = this.scale;
    const edge = Math.floor(this.rng() * 4);
    switch (edge) {
      case 0:
        return { x: this.rng() * width, y: -20 };
      case 1:
        return { x: width + 20, y: this.rng() * height };
      case 2:
        return { x: this.rng() * width, y: height + 20 };
      default:
        return { x: -20, y: this.rng() * height };
    }
  }

  // --- Weapon dispatch -------------------------------------------------------------------------
  // Every mount in `this.weapons` (the player's equipped weapon plus any `gain_drone` companions)
  // is ticked generically by `WeaponSystem`; `fireWeapon` dispatches by `WeaponConfig.type` so each
  // behavior lives in its own small method rather than one branch-heavy function.

  private updateWeaponFiring(delta: number): void {
    for (const [entityId, mount] of this.weapons.entries()) {
      this.ensureRig(entityId, this.registries.weapons.get(mount.weaponId));
    }

    const ready = this.weaponSystem.tick(delta, this.weapons);
    for (const entityId of ready) {
      const mount = this.weapons.get(entityId);
      if (!mount) continue;
      const weaponConfig = this.registries.weapons.get(mount.weaponId);
      this.fireWeapon(entityId, weaponConfig);
      mount.cooldownRemainingMs = weaponConfig.cooldownMs / (1 + this.stats.get('fireRate'));
    }
  }

  private fireWeapon(entityId: string, config: WeaponConfig): void {
    const positions = this.rigs.get(entityId)?.positions ?? [];
    switch (config.type) {
      case 'projectile':
        this.fireProjectileWeapon(config);
        break;
      case 'beam':
        this.fireBeamWeapon(config);
        break;
      case 'chain':
        this.fireChainWeapon(config);
        break;
      case 'drone':
        this.fireDroneWeapon(config, positions);
        break;
      case 'missile':
        this.fireMissileWeapon(config);
        break;
      case 'flamethrower':
        this.fireFlamethrowerWeapon(config);
        break;
      case 'gravity':
        this.fireGravityWeapon(config);
        break;
      case 'orbital':
        this.fireOrbitalWeapon(config, positions);
        break;
      case 'swarm':
        this.fireSwarmWeapon(config, positions);
        break;
    }
  }

  private resolveDamage(baseDamage: number): number {
    const isCrit = this.rng() < this.stats.get('criticalChance');
    return baseDamage * (isCrit ? this.stats.get('criticalDamage') : 1);
  }

  private resetProjectileFlags(projectile: Phaser.GameObjects.Arc): void {
    projectile.setData('splashRadiusPx', undefined);
    projectile.setData('targetId', undefined);
    projectile.setData('pierceRemaining', undefined);
    projectile.setData('hitIds', undefined);
    projectile.setData('hasBounced', undefined);
  }

  private spawnProjectileToward(origin: Vec2, target: Vec2, speed: number): Phaser.GameObjects.Arc {
    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    const distance = Math.hypot(dx, dy) || 1;
    const projectile = this.projectilePool.acquire(origin.x, origin.y);
    this.resetProjectileFlags(projectile);
    (projectile.body as Phaser.Physics.Arcade.Body).setVelocity(
      (dx / distance) * speed,
      (dy / distance) * speed,
    );
    return projectile;
  }

  private fireProjectileWeapon(config: Extract<WeaponConfig, { type: 'projectile' }>): void {
    const shipPos: Vec2 = { x: this.ship.x, y: this.ship.y };
    const target = findNearest(shipPos, this.enemiesAsTargets());
    if (!target) return;

    const speed = config.projectileSpeed * (1 + this.stats.get('projectileSpeed'));
    const baseAngle = Math.atan2(target.y - shipPos.y, target.x - shipPos.x);
    const count = config.projectileCount + this.bonusProjectileCount;
    const spreadStep = count > 1 ? 0.12 : 0;

    for (let i = 0; i < count; i++) {
      const angle = baseAngle + (i - (count - 1) / 2) * spreadStep;
      const aimPoint: Vec2 = {
        x: shipPos.x + Math.cos(angle) * 100,
        y: shipPos.y + Math.sin(angle) * 100,
      };
      const projectile = this.spawnProjectileToward(shipPos, aimPoint, speed);
      projectile.setData('damage', this.resolveDamage(config.damage));
      if (config.pierceCount > 0) {
        projectile.setData('pierceRemaining', config.pierceCount);
        projectile.setData('hitIds', new Set<string>());
      }
    }
  }

  private fireBeamWeapon(config: Extract<WeaponConfig, { type: 'beam' }>): void {
    const headingRad = this.ship.rotation - Math.PI / 2;
    const from: Vec2 = { x: this.ship.x, y: this.ship.y };
    const to: Vec2 = {
      x: from.x + Math.cos(headingRad) * config.rangePx,
      y: from.y + Math.sin(headingRad) * config.rangePx,
    };
    const hits = findWithinSegment(from, to, config.beamWidthPx / 2, this.enemiesAsTargets());
    for (const hit of hits) this.damageEnemyById(hit.id, this.resolveDamage(config.damage));
  }

  private fireChainWeapon(config: Extract<WeaponConfig, { type: 'chain' }>): void {
    const shipPos: Vec2 = { x: this.ship.x, y: this.ship.y };
    const enemies = this.enemiesAsTargets();
    const withinRange = findWithinRadius(shipPos, config.rangePx, enemies);
    const first = findNearest(shipPos, withinRange);
    if (!first) return;

    const remaining = enemies.filter((e) => e.id !== first.id);
    const chain = [
      first,
      ...findChainTargets(first, remaining, config.chainRangePx, config.chainCount - 1),
    ];

    let damage = this.resolveDamage(config.damage);
    for (const target of chain) {
      this.damageEnemyById(target.id, damage);
      damage *= 1 - config.damageFalloffPct;
    }
  }

  private fireDroneWeapon(
    config: Extract<WeaponConfig, { type: 'drone' }>,
    positions: Vec2[],
  ): void {
    const enemies = this.enemiesAsTargets();
    const speed = config.projectileSpeed * (1 + this.stats.get('projectileSpeed'));
    for (const pos of positions) {
      const target = findNearest(pos, enemies);
      if (!target) continue;
      const projectile = this.spawnProjectileToward(pos, target, speed);
      projectile.setData('damage', this.resolveDamage(config.damage));
    }
  }

  private fireMissileWeapon(config: Extract<WeaponConfig, { type: 'missile' }>): void {
    const shipPos: Vec2 = { x: this.ship.x, y: this.ship.y };
    const target = findNearest(shipPos, this.enemiesAsTargets());
    if (!target) return;

    const speed = config.projectileSpeed * (1 + this.stats.get('projectileSpeed'));
    const projectile = this.spawnProjectileToward(shipPos, target, speed);
    projectile.setData('damage', this.resolveDamage(config.damage));
    projectile.setData('targetId', target.id);
    projectile.setData('turnRateRadPerSec', config.turnRateRadPerSec);
    projectile.setData('missileSpeed', speed);
    projectile.setData('splashRadiusPx', config.splashRadiusPx);
  }

  private updateMissiles(delta: number): void {
    for (const child of this.projectilesGroup.getChildren()) {
      const proj = child as Phaser.GameObjects.Arc;
      if (!proj.active) continue;
      const targetId = proj.getData('targetId') as string | undefined;
      if (!targetId) continue;

      const targetSprite = this.findEnemySpriteById(targetId);
      if (!targetSprite) continue;

      const body = proj.body as Phaser.Physics.Arcade.Body;
      const turnRate = proj.getData('turnRateRadPerSec') as number;
      const speed = proj.getData('missileSpeed') as number;
      const newVelocity = computeHomingVelocity(
        { x: proj.x, y: proj.y },
        { x: body.velocity.x, y: body.velocity.y },
        { x: targetSprite.x, y: targetSprite.y },
        speed,
        turnRate,
        delta,
      );
      body.setVelocity(newVelocity.x, newVelocity.y);
    }
  }

  private fireFlamethrowerWeapon(config: Extract<WeaponConfig, { type: 'flamethrower' }>): void {
    const headingRad = this.ship.rotation - Math.PI / 2;
    const shipPos: Vec2 = { x: this.ship.x, y: this.ship.y };
    const hits = findWithinCone(
      shipPos,
      headingRad,
      config.coneAngleDeg / 2,
      config.coneRangePx,
      this.enemiesAsTargets(),
    );
    for (const hit of hits) {
      this.damageEnemyById(hit.id, this.resolveDamage(config.damage));
      this.statusEffectSystem.applyBurn(
        hit.id,
        config.burnDamagePerTick,
        config.burnTickMs,
        config.burnDurationMs,
      );
    }
  }

  private fireGravityWeapon(config: Extract<WeaponConfig, { type: 'gravity' }>): void {
    const shipPos: Vec2 = { x: this.ship.x, y: this.ship.y };
    const hits = findWithinRadius(shipPos, config.radiusPx, this.enemiesAsTargets());
    for (const hit of hits) {
      this.damageEnemyById(hit.id, this.resolveDamage(config.damage));
      const sprite = this.findEnemySpriteById(hit.id);
      if (!sprite) continue;
      const dx = shipPos.x - sprite.x;
      const dy = shipPos.y - sprite.y;
      const distance = Math.hypot(dx, dy) || 1;
      const pull = Math.min(config.pullStrength, distance);
      const nx = sprite.x + (dx / distance) * pull;
      const ny = sprite.y + (dy / distance) * pull;
      sprite.setPosition(nx, ny);
      (sprite.body as Phaser.Physics.Arcade.Body).reset(nx, ny);
    }
  }

  private fireOrbitalWeapon(
    config: Extract<WeaponConfig, { type: 'orbital' }>,
    positions: Vec2[],
  ): void {
    const shipPos: Vec2 = { x: this.ship.x, y: this.ship.y };
    const enemies = this.enemiesAsTargets();
    const hitIds = new Set<string>();
    for (const pos of positions) {
      for (const hit of findWithinSegment(shipPos, pos, config.beamWidthPx / 2, enemies)) {
        hitIds.add(hit.id);
      }
    }
    for (const id of hitIds) this.damageEnemyById(id, this.resolveDamage(config.damage));
  }

  private fireSwarmWeapon(
    config: Extract<WeaponConfig, { type: 'swarm' }>,
    positions: Vec2[],
  ): void {
    const enemies = this.enemiesAsTargets();
    const hitIds = new Set<string>();
    for (const pos of positions) {
      for (const hit of findWithinRadius(pos, 20, enemies)) hitIds.add(hit.id);
    }
    for (const id of hitIds) this.damageEnemyById(id, this.resolveDamage(config.damage));
  }

  // --- Orbiting rig lifecycle --------------------------------------------------------------------

  private ensureRig(entityId: string, config: WeaponConfig): void {
    if (config.type !== 'drone' && config.type !== 'swarm' && config.type !== 'orbital') return;
    if (this.rigs.has(entityId)) return;

    const count = config.type === 'orbital' ? 1 : config.droneCount;
    const rig = new OrbitalRig(
      this.rigPool,
      count,
      config.orbitRadiusPx,
      config.orbitSpeedRadPerSec,
    );
    rig.spawn(this.ship.x, this.ship.y);
    this.rigs.set(entityId, { rig, positions: [] });
  }

  private updateRigs(delta: number): void {
    for (const [entityId, entry] of this.rigs) {
      if (!this.weapons.get(entityId)) {
        entry.rig.destroy();
        this.rigs.delete(entityId);
        continue;
      }
      entry.positions = entry.rig.update(this.ship.x, this.ship.y, delta);
    }
  }

  // --- Shared targeting/damage helpers ------------------------------------------------------------

  private enemiesAsTargets(): Target[] {
    const result: Target[] = [];
    for (const child of this.enemiesGroup.getChildren()) {
      const enemy = child as Phaser.GameObjects.Arc;
      if (!enemy.active) continue;
      result.push({ id: enemy.getData('entityId') as string, x: enemy.x, y: enemy.y });
    }
    return result;
  }

  private findEnemySpriteById(entityId: string): Phaser.GameObjects.Arc | null {
    for (const child of this.enemiesGroup.getChildren()) {
      const enemy = child as Phaser.GameObjects.Arc;
      if (enemy.active && enemy.getData('entityId') === entityId) return enemy;
    }
    return null;
  }

  private damageEnemyById(entityId: string, damage: number): void {
    if (!this.health.get(entityId)) return;
    this.damageSystem.applyDamage(this.health, entityId, damage);
    this.runSystem.recordDamage(damage);
    if (this.damageSystem.isDead(this.health, entityId)) {
      const sprite = this.findEnemySpriteById(entityId);
      if (sprite) this.killEnemy(sprite, entityId);
    }
  }

  private updateXpMagnet(): void {
    const pickupRadius = this.stats.get('pickupRadius');
    for (const child of this.xpGroup.getChildren()) {
      const orb = child as Phaser.GameObjects.Arc;
      if (!orb.active) continue;
      const distance = Phaser.Math.Distance.Between(this.ship.x, this.ship.y, orb.x, orb.y);
      const body = orb.body as Phaser.Physics.Arcade.Body;
      if (distance <= pickupRadius) {
        const dx = this.ship.x - orb.x;
        const dy = this.ship.y - orb.y;
        body.setVelocity((dx / distance) * XP_MAGNET_SPEED, (dy / distance) * XP_MAGNET_SPEED);
      } else {
        body.setVelocity(0, 0);
      }
    }
  }

  private handleProjectileHitsEnemy(
    proj: Phaser.GameObjects.Arc,
    enemy: Phaser.GameObjects.Arc,
  ): void {
    if (!proj.active || !enemy.active) return;
    const entityId = enemy.getData('entityId') as string;

    // Piercing (railgun) projectiles stay alive and keep overlapping the same enemy every physics
    // step until they clear it — track already-hit ids so a pierce only damages each enemy once.
    const hitIds = proj.getData('hitIds') as Set<string> | undefined;
    if (hitIds?.has(entityId)) return;
    hitIds?.add(entityId);

    const damage = proj.getData('damage') as number;
    this.damageEnemyById(entityId, damage);

    const splashRadiusPx = proj.getData('splashRadiusPx') as number | undefined;
    if (splashRadiusPx) {
      const splashTargets = findWithinRadius(
        { x: enemy.x, y: enemy.y },
        splashRadiusPx,
        this.enemiesAsTargets(),
      ).filter((t) => t.id !== entityId);
      for (const target of splashTargets) this.damageEnemyById(target.id, damage);
    }

    if (this.projectilesBounce && !proj.getData('hasBounced')) {
      proj.setData('hasBounced', true);
      const bounceTarget = findNearest(
        { x: enemy.x, y: enemy.y },
        findWithinRadius(
          { x: enemy.x, y: enemy.y },
          PROJECTILE_BOUNCE_RADIUS_PX,
          this.enemiesAsTargets(),
        ).filter((t) => t.id !== entityId),
      );
      if (bounceTarget) this.damageEnemyById(bounceTarget.id, damage);
    }

    const pierceRemaining = proj.getData('pierceRemaining') as number | undefined;
    if (pierceRemaining && pierceRemaining > 0) {
      proj.setData('pierceRemaining', pierceRemaining - 1);
    } else {
      this.projectilePool.release(proj);
    }
  }

  private killEnemy(enemy: Phaser.GameObjects.Arc, entityId: string): void {
    const xpReward = enemy.getData('xpReward') as number;
    const enemyPos: Vec2 = { x: enemy.x, y: enemy.y };
    this.enemyPool.release(enemy);
    this.health.remove(entityId);
    this.statusEffectSystem.clear(entityId);
    this.runSystem.recordKill();

    const orb = this.xpPool.acquire(enemyPos.x, enemyPos.y);
    orb.setData('xpValue', xpReward);

    if (this.enemiesExplodeOnDeath) {
      const splashTargets = findWithinRadius(
        enemyPos,
        EXPLODE_ON_DEATH_RADIUS_PX,
        this.enemiesAsTargets(),
      );
      for (const target of splashTargets)
        this.damageEnemyById(target.id, this.explodeOnDeathDamage);
    }
  }

  private handleEnemyTouchesPlayer(enemy: Phaser.GameObjects.Arc): void {
    if (!enemy.active || !this.runActive) return;
    const now = this.time.now;
    const lastContact = enemy.getData('lastContactAt') as number;
    if (now - lastContact < CONTACT_DAMAGE_INTERVAL_MS) return;

    enemy.setData('lastContactAt', now);
    const contactDamage = enemy.getData('contactDamage') as number;
    this.damageSystem.applyMitigatedDamage(
      this.shields,
      this.health,
      PLAYER_ENTITY_ID,
      contactDamage,
      this.stats.get('armor'),
    );

    if (this.damageSystem.isDead(this.health, PLAYER_ENTITY_ID)) {
      this.endRun();
    }
  }

  private handleXpPickup(orb: Phaser.GameObjects.Arc): void {
    if (!orb.active || !this.runActive) return;
    const xpValue = (orb.getData('xpValue') as number) * (1 + this.stats.get('xpGain'));
    this.xpPool.release(orb);

    const levelUps = this.levelSystem.addXp(xpValue);
    if (levelUps > 0) this.triggerLevelUp();
  }

  private triggerLevelUp(): void {
    this.awaitingUpgradeChoice = true;
    this.updatePhysicsPauseState();
    const choices = rollChoices(this.rng, this.registries.upgrades.all(), 3);
    const payload: UpgradeChoice[] = choices.map((upgrade) => ({
      id: upgrade.id,
      name: upgrade.name,
      description: upgrade.description,
      rarity: upgrade.rarity,
    }));
    eventBridge.emit('level-up', { choices: payload });
  }

  private applyUpgrade(upgradeId: string): void {
    const upgrade = this.registries.upgrades.tryGet(upgradeId);
    this.awaitingUpgradeChoice = false;
    this.updatePhysicsPauseState();
    if (!upgrade) return;

    for (const effect of upgrade.effects) {
      if (effect.kind === 'statModifier') {
        if (effect.modifierType === 'flat') {
          this.stats.addFlat(effect.stat, effect.amount);
        } else {
          this.stats.addPercent(effect.stat, effect.amount);
        }
      } else {
        this.applySpecialEffect(effect.effectId, effect.amount);
      }
    }

    const health = this.health.get(PLAYER_ENTITY_ID);
    if (health) health.max = this.stats.get('health');
    const shield = this.shields.get(PLAYER_ENTITY_ID);
    if (shield) shield.max = this.stats.get('shield');
  }

  private applySpecialEffect(effectId: string, amount: number | undefined): void {
    switch (effectId) {
      case 'extra_projectile':
        this.bonusProjectileCount += amount ?? 1;
        break;
      case 'projectile_bounce':
        this.projectilesBounce = true;
        break;
      case 'explode_on_death':
        this.enemiesExplodeOnDeath = true;
        this.explodeOnDeathDamage += amount ?? 15;
        break;
      case 'gain_drone': {
        const mountId = `companion_drone_${this.companionDroneMountIds.length}`;
        this.weapons.set(mountId, { weaponId: 'combat_drone', cooldownRemainingMs: 0 });
        this.companionDroneMountIds.push(mountId);
        break;
      }
    }
  }

  private updateStatusEffects(delta: number): void {
    for (const { entityId, damage } of this.statusEffectSystem.tick(delta)) {
      this.damageEnemyById(entityId, damage);
    }
  }

  private tickHud(delta: number): void {
    this.hudAccumulatorMs += delta;
    if (this.hudAccumulatorMs < HUD_TICK_INTERVAL_MS) return;
    this.hudAccumulatorMs = 0;

    const health = this.health.get(PLAYER_ENTITY_ID);
    if (!health) return;

    eventBridge.emit('hud-tick', {
      hp: health.current,
      maxHp: health.max,
      xp: this.levelSystem.xp,
      xpToNext: this.levelSystem.xpToNext,
      level: this.levelSystem.level,
      elapsedMs: this.runSystem.finalize(this.time.now).durationMs,
      wave: this.waveIndex + 1,
    });
  }
}
