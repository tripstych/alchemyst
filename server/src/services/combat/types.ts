import { EntityObject } from "../../schema/EntityObject";

/**
 * Damage type enumeration - extensible for future resistance/vulnerability systems
 */
export enum DamageType {
  PHYSICAL = "physical",
  FIRE = "fire",
  COLD = "cold",
  LIGHTNING = "lightning",
  POISON = "poison",
  HOLY = "holy",
  NECROTIC = "necrotic",
  PSYCHIC = "psychic"
}

/**
 * Combat engagement - tracks a one-way relationship
 * Entity A is engaged with Entity B (A is attacking B)
 */
export interface Engagement {
  attacker: string; // entity object_id
  target: string;   // entity object_id
}

/**
 * Damage result after application
 */
export interface DamageResult {
  damageDealt: number;
  damageType: DamageType;
  targetId: string;
  targetPreviousHp: number;
  targetCurrentHp: number;
  isKilled: boolean; // reached 0 or below
  isDefeated: boolean; // entered defeated state
  overkill: number; // damage past 0 HP
}

/**
 * Attack action parameters
 */
export interface AttackAction {
  attackerId: string;
  targetId: string;
  weaponDamage: number;
  weaponType?: string;
  damageType?: DamageType;
}

/**
 * Combat stat calculations
 */
export interface CombatStats {
  hitChance: number;    // 0-100
  damageRoll: number;   // final damage value
  armorMitigation: number;
  initiative: number;
}

/**
 * Entity combat state
 */
export interface EntityCombatStatus {
  entityId: string;
  isInCombat: boolean;
  hp: number;
  maxHp: number;
  isDefeated: boolean; // 0 HP but not dead
  isDead: boolean;
  engagedWith: string[]; // array of entity IDs this entity is fighting
  engagedBy: string[];   // array of entity IDs fighting this entity
}
