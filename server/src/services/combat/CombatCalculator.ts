import { EntityObject } from "../../schema/EntityObject";
import { DamageType, CombatStats } from "./types";
import { Random } from "../Random";

/**
 * CombatCalculator - Pure functions for all combat calculations
 * No side effects, no state mutations
 * All calculations based on entity stats
 */
export class CombatCalculator {
  private random: Random;

  constructor() {
    this.random = new Random();
  }

  /**
   * Calculate hit chance based on attacker accuracy and target armor
   * Returns 0-100 as percentage
   */
  calculateHitChance(attacker: EntityObject, defender: EntityObject): number {
    // Base hit chance: 60%
    let hitChance = 60;

    // Attacker's dexterity improves hit chance (+0.5% per point)
    hitChance += (attacker.dexterity || 10) * 0.5;

    // Attacker's attack bonus from weapon
    hitChance += attacker.main_weapon_attack_bonus || 0;

    // Defender's armor class reduces hit chance (-1% per AC point)
    hitChance -= (defender.armor_class || 0);

    // Defender's dexterity helps dodge (-0.25% per point)
    hitChance -= (defender.dexterity || 10) * 0.25;

    // Clamp between 5% and 95% (always possible to hit/miss)
    return Math.max(5, Math.min(95, hitChance));
  }

  /**
   * Roll to see if attack hits
   */
  rollHit(hitChance: number): boolean {
    const roll = this.random.integer(1, 100);
    return roll <= hitChance;
  }

  /**
   * Calculate base damage from weapon and attacker stats
   * Returns raw damage value before armor mitigation
   */
  calculateBaseDamage(attacker: EntityObject): number {
    // Weapon damage
    let damage = attacker.main_weapon_damage || 5;

    // Strength contributes to physical damage (+10% per point)
    const strengthBonus = Math.floor((attacker.strength || 10) * 0.1);
    damage += strengthBonus;

    // Add variance (80-120% of calculated damage)
    const variance = this.random.integer(80, 120) / 100;
    damage = Math.floor(damage * variance);

    // Minimum 1 damage
    return Math.max(1, damage);
  }

  /**
   * Calculate armor mitigation
   * Returns amount of damage reduced by defender's armor
   */
  calculateArmorMitigation(
    damage: number,
    defender: EntityObject
  ): number {
    const armorClass = defender.armor_class || 0;

    // AC reduces damage by 5% per point, max 50% reduction
    const mitigationPercent = Math.min(50, armorClass * 5);
    const mitigatedDamage = Math.floor(damage * (mitigationPercent / 100));

    return mitigatedDamage;
  }

  /**
   * Calculate final damage after all modifiers
   */
  calculateFinalDamage(
    attacker: EntityObject,
    defender: EntityObject,
    damageType: DamageType = DamageType.PHYSICAL
  ): number {
    const baseDamage = this.calculateBaseDamage(attacker);
    const mitigation = this.calculateArmorMitigation(baseDamage, defender);
    const finalDamage = baseDamage - mitigation;

    return Math.max(1, finalDamage);
  }

  /**
   * Calculate initiative for turn order
   * Higher is better (goes first)
   */
  calculateInitiative(entity: EntityObject): number {
    const dexterityBonus = entity.dexterity || 10;
    const initiativeBonus = entity.initiative_bonus || 0;
    const rollResult = this.random.integer(1, 20);

    return rollResult + dexterityBonus + initiativeBonus;
  }

  /**
   * Get full combat stats for an attack
   */
  getAttackStats(
    attacker: EntityObject,
    defender: EntityObject,
    damageType: DamageType = DamageType.PHYSICAL
  ): CombatStats {
    const hitChance = this.calculateHitChance(attacker, defender);
    const damageRoll = this.calculateFinalDamage(
      attacker,
      defender,
      damageType
    );
    const armorMitigation = this.calculateArmorMitigation(
      this.calculateBaseDamage(attacker),
      defender
    );
    const initiative = this.calculateInitiative(attacker);

    return {
      hitChance,
      damageRoll,
      armorMitigation,
      initiative
    };
  }
}
