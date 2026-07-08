import Phaser from 'phaser';
import { commandBridge, eventBridge, type UpgradeChoice } from '$app/services/gameBridge';
import { CONFIG_REGISTRY_KEY } from './BootstrapScene';
import type { ConfigRegistries } from '$game/config/loader';
import type { EnemyConfig } from '$game/config/schemas';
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
import { ComponentRegistry } from '$game/entities/componentRegistry';
import type { HealthComponent, WeaponMountComponent } from '$game/entities/components';
import { createRng, type Rng } from '$game/utils/rng';
import { CirclePool } from '$game/utils/circlePool';

const PLAYER_ENTITY_ID = 'player';
const CONTACT_DAMAGE_INTERVAL_MS = 500;
const XP_MAGNET_SPEED = 320;
const HUD_TICK_INTERVAL_MS = 100;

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
  private enemyPool!: CirclePool;
  private projectilePool!: CirclePool;
  private xpPool!: CirclePool;

  private readonly inputSystem = new InputSystem();
  private readonly weaponSystem = new WeaponSystem();
  private readonly damageSystem = new DamageSystem();
  private readonly levelSystem = new LevelSystem();
  private readonly runSystem = new RunSystem();
  private waveSystem!: WaveSystem;
  private waveIndex = 0;

  private readonly health = new ComponentRegistry<HealthComponent>();
  private readonly weapons = new ComponentRegistry<WeaponMountComponent>();
  private stats!: StatSheet<PlayerStatKey>;
  private weaponId = 'pulse_cannon';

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
    this.enemyPool = new CirclePool(this, this.enemiesGroup, 14, 0xff5566);
    this.projectilePool = new CirclePool(this, this.projectilesGroup, 4, 0xffee88);
    this.xpPool = new CirclePool(this, this.xpGroup, 5, 0x66ffaa);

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
    this.weapons.set(PLAYER_ENTITY_ID, { weaponId: this.weaponId, cooldownRemainingMs: 0 });
    this.levelSystem.reset();
    this.runSystem.start(this.time.now);

    this.waveIndex = 0;
    this.waveSystem = new WaveSystem(this.registries.waves.all()[0]);

    this.enemyPool.releaseAll();
    this.projectilePool.releaseAll();
    this.xpPool.releaseAll();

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
    this.updateWeaponFiring(delta);
    this.updateXpMagnet();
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

  private updateWeaponFiring(delta: number): void {
    const ready = this.weaponSystem.tick(delta, this.weapons);
    if (ready.length === 0) return;

    const weaponConfig = this.registries.weapons.get(this.weaponId);
    const target = this.findNearestEnemy();
    const mount = this.weapons.get(PLAYER_ENTITY_ID);
    if (!mount) return;

    if (target) {
      const dx = target.x - this.ship.x;
      const dy = target.y - this.ship.y;
      const distance = Math.hypot(dx, dy) || 1;
      const speed = weaponConfig.projectileSpeed * (1 + this.stats.get('projectileSpeed'));
      const projectile = this.projectilePool.acquire(this.ship.x, this.ship.y);
      (projectile.body as Phaser.Physics.Arcade.Body).setVelocity(
        (dx / distance) * speed,
        (dy / distance) * speed,
      );

      const isCrit = this.rng() < this.stats.get('criticalChance');
      const damage = weaponConfig.damage * (isCrit ? this.stats.get('criticalDamage') : 1);
      projectile.setData('damage', damage);
    }

    const cooldownMs = weaponConfig.cooldownMs / (1 + this.stats.get('fireRate'));
    mount.cooldownRemainingMs = cooldownMs;
  }

  private findNearestEnemy(): Phaser.GameObjects.Arc | null {
    let nearest: Phaser.GameObjects.Arc | null = null;
    let nearestDistance = Infinity;
    for (const child of this.enemiesGroup.getChildren()) {
      const enemy = child as Phaser.GameObjects.Arc;
      if (!enemy.active) continue;
      const distance = Phaser.Math.Distance.Between(this.ship.x, this.ship.y, enemy.x, enemy.y);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = enemy;
      }
    }
    return nearest;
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
    const damage = proj.getData('damage') as number;

    this.projectilePool.release(proj);
    this.damageSystem.applyDamage(this.health, entityId, damage);
    this.runSystem.recordDamage(damage);

    if (this.damageSystem.isDead(this.health, entityId)) {
      this.killEnemy(enemy, entityId);
    }
  }

  private killEnemy(enemy: Phaser.GameObjects.Arc, entityId: string): void {
    const xpReward = enemy.getData('xpReward') as number;
    this.enemyPool.release(enemy);
    this.health.remove(entityId);
    this.runSystem.recordKill();

    const orb = this.xpPool.acquire(enemy.x, enemy.y);
    orb.setData('xpValue', xpReward);
  }

  private handleEnemyTouchesPlayer(enemy: Phaser.GameObjects.Arc): void {
    if (!enemy.active || !this.runActive) return;
    const now = this.time.now;
    const lastContact = enemy.getData('lastContactAt') as number;
    if (now - lastContact < CONTACT_DAMAGE_INTERVAL_MS) return;

    enemy.setData('lastContactAt', now);
    const contactDamage = enemy.getData('contactDamage') as number;
    this.damageSystem.applyDamage(this.health, PLAYER_ENTITY_ID, contactDamage);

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
      if (effect.kind !== 'statModifier') continue;
      if (effect.modifierType === 'flat') {
        this.stats.addFlat(effect.stat, effect.amount);
      } else {
        this.stats.addPercent(effect.stat, effect.amount);
      }
    }

    const health = this.health.get(PLAYER_ENTITY_ID);
    if (health) health.max = this.stats.get('health');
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
