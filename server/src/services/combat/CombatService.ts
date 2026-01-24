import { EntityObject } from "../../schema/EntityObject";
import { DamageType, AttackAction, DamageResult, EntityCombatStatus } from "./types";
import { CombatCalculator } from "./CombatCalculator";
import { CombatStateManager } from "./CombatStateManager";
import { DamageApplier } from "./DamageApplier";

/**
 * CombatService - Main orchestrator for combat system
 * Coordinates CombatCalculator, CombatStateManager, and DamageApplier
 * Entry point for all combat actions
 * Focused on flow control and coordination
 */
export class CombatService {
  private calculator: CombatCalculator;
  private stateManager: CombatStateManager;
  private damageApplier: DamageApplier;

  // Map of entities in the system (for quick lookups)
  private entities: Map<string, EntityObject> = new Map();

  constructor() {
    this.calculator = new CombatCalculator();
    this.stateManager = new CombatStateManager();
    this.damageApplier = new DamageApplier();
  }

  registerAndAttack(attacker: EntityObject, defender: EntityObject) {
    this.registerEntity(attacker);
    this.registerEntity(defender);
    this.engage(attacker.id, defender.id);

    const result = this.executeAttack(attacker.id, defender.id);
    return result;
  }

  /**
   * Register an entity with the combat system
   * Must be called before any combat actions with the entity
   */
  registerEntity(entity: EntityObject): void {
    if (!entity.id) {
      throw new Error("Entity must have an id");
    }
    this.entities.set(entity.id, entity);
  }

  /**
   * Unregister an entity from the combat system
   */
  unregisterEntity(entityId: string): void {
    this.stateManager.clearAllEngagements(entityId);
    this.damageApplier.clearDamageHistory(entityId);
    this.entities.delete(entityId);
  }

  /**
   * Execute an attack action
   * Handles hit roll, damage calculation, and state updates
   *
   * @returns DamageResult if hit, null if miss
   */
  executeAttack(
    attackerId: string,
    targetId: string,
    damageType: DamageType = DamageType.PHYSICAL
  ): DamageResult | null {
    const attacker = this.getEntity(attackerId);
    const target = this.getEntity(targetId);

    // Check if attacker is alive
    if (this.damageApplier.isDead(attacker)) {
      throw new Error("Dead entities cannot attack");
    }

    // Check if target is alive (can attack defeated entities)
    if (this.damageApplier.isDead(target)) {
      throw new Error("Cannot attack dead entities");
    }

    // Ensure engagement exists
    if (!this.stateManager.isEngaged(attackerId, targetId)) {
      this.stateManager.addEngagement(attackerId, targetId);
    }

    // Calculate hit chance and roll
    const hitChance = this.calculator.calculateHitChance(attacker, target);
    const hits = this.calculator.rollHit(hitChance);

    if (!hits) {
      // Miss - return null or could track misses separately
      return null;
    }

    // Calculate damage and apply it
    const damage = this.calculator.calculateFinalDamage(
      attacker,
      target,
      damageType
    );
    const result = this.damageApplier.applyDamage(
      target,
      damage,
      damageType,
      attackerId
    );

    // If target is defeated, they can no longer engage
    if (result.isDefeated) {
      this.stateManager.clearAllEngagements(targetId);
    }

    return result;
  }

  /**
   * Engage two entities in combat (create engagement)
   * This establishes that A is attacking B
   */
  engage(attackerId: string, targetId: string): void {
    const attacker = this.getEntity(attackerId);
    const target = this.getEntity(targetId);

    if (this.damageApplier.isDead(attacker)) {
      throw new Error("Dead entities cannot engage in combat");
    }

    if (this.damageApplier.isDead(target)) {
      throw new Error("Cannot engage dead entities");
    }

    this.stateManager.addEngagement(attackerId, targetId);
  }

  /**
   * Disengage one entity from another
   * This breaks the A -> B engagement
   */
  disengage(attackerId: string, targetId: string): void {
    this.stateManager.removeEngagement(attackerId, targetId);
  }

  /**
   * End all combat for an entity
   * Clears all engagements and resets combat state
   */
  endCombat(entityId: string): void {
    this.stateManager.clearAllEngagements(entityId);
    const entity = this.getEntity(entityId);
    if (!this.damageApplier.isDead(entity)) {
      entity.setState("idle", {});
    }
  }

  /**
   * Apply damage directly (for effects, traps, etc.)
   */
  applyDirectDamage(
    targetId: string,
    amount: number,
    damageType: DamageType = DamageType.PHYSICAL,
    sourceId: string = "environment"
  ): DamageResult {
    const target = this.getEntity(targetId);

    if (this.damageApplier.isDead(target)) {
      throw new Error("Cannot damage dead entities");
    }

    const result = this.damageApplier.applyDamage(
      target,
      amount,
      damageType,
      sourceId
    );

    // If target is defeated, clear their engagements
    if (result.isDefeated) {
      this.stateManager.clearAllEngagements(targetId);
    }

    return result;
  }

  /**
   * Apply healing to an entity
   */
  applyHealing(targetId: string, amount: number, sourceId: string = "unknown"): number {
    const target = this.getEntity(targetId);
    return this.damageApplier.applyHealing(target, amount, sourceId);
  }

  /**
   * Mark an entity as dead (after defeated state)
   */
  killEntity(entityId: string, killInfo: { source: string; reason: string }): void {
    const entity = this.getEntity(entityId);
    this.damageApplier.killEntity(entity, killInfo);
    this.stateManager.clearAllEngagements(entityId);
  }

  /**
   * Get combat status for an entity
   */
  getEntityCombatStatus(entityId: string): EntityCombatStatus {
    const entity = this.getEntity(entityId);

    return {
      entityId,
      isInCombat: this.stateManager.isInCombat(entityId),
      hp: entity.hit_points,
      maxHp: entity.max_points,
      isDefeated: this.damageApplier.isDefeated(entity),
      isDead: this.damageApplier.isDead(entity),
      engagedWith: this.stateManager.getTargets(entityId),
      engagedBy: this.stateManager.getAttackers(entityId)
    };
  }

  /**
   * Check if two entities are fighting
   */
  areFighting(entityAId: string, entityBId: string): boolean {
    return this.stateManager.isFighting(entityAId, entityBId);
  }

  /**
   * Get all active engagements in the system
   */
  getAllEngagements() {
    return this.stateManager.getAllEngagements();
  }

  /**
   * Reset entire combat system
   */
  reset(): void {
    this.stateManager.reset();
    this.damageApplier.reset();
    this.entities.clear();
  }

  /**
   * Helper: Get entity by ID with validation
   */
  private getEntity(entityId: string): EntityObject {
    const entity = this.entities.get(entityId);
    if (!entity) {
      throw new Error(`Entity ${entityId} not found in combat system`);
    }
    return entity;
  }
}
