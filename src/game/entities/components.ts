/** Plain-data components attached to entities via `ComponentRegistry`. */

export interface HealthComponent {
  current: number;
  max: number;
}

export interface ShieldComponent {
  current: number;
  max: number;
}

export interface MovementComponent {
  velocityX: number;
  velocityY: number;
}

export interface WeaponMountComponent {
  weaponId: string;
  cooldownRemainingMs: number;
}
