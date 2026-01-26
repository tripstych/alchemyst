import { EntityObject } from "../../schema/EntityObject";
import { Graph } from "../../schema/Graph";
import { EntityService } from "../EntityService";
import { DamageResult, DamageType } from "./types";

/**
 * DamageApplier - Single responsibility: apply damage to entities
 * Handles HP changes, defeat states, death states, and damage tracking
 */
export class DamageApplier {
  // AUTO_RESTORE: Restore HP when player drops below this threshold (for testing)
  private static readonly AUTO_RESTORE_ENABLED = true;
  private static readonly AUTO_RESTORE_THRESHOLD = 1;
  private static readonly AUTO_RESTORE_TARGET_ID = "player";

  /**
   * Track damage history for each entity
   * Maps entityId -> array of damage records
   */
  private damageHistory: Map<
    string,
    Array<{
      timestamp: number;
      damageDealt: number;
      damageType: DamageType;
      source: string;
    }>
  > = new Map();

  /**
   * Apply damage to an entity
   *
   * @param target The entity taking damage
   * @param amount Damage amount to apply
   * @param damageType Type of damage (for future resistance/vulnerability systems)
   * @param sourceId ID of the entity causing damage
   * @returns DamageResult with all information about the damage
   */
  applyDamage(
    target: EntityObject,
    amount: number,
    damageType: DamageType = DamageType.PHYSICAL,
    sourceId: string = "unknown"
  ): DamageResult {
    if (amount < 0) {
      throw new Error("Damage amount cannot be negative");
    }

    if (!target.id) {
      throw new Error("Target entity missing id");
    }

    const previousHp = target.hit_points;
    let currentHp = Math.max(0, target.hit_points - amount);
    const overkill = Math.max(0, amount - previousHp);

    // Apply the damage
    target.hit_points = currentHp;

    // AUTO_RESTORE: Restore HP if below threshold (for testing)
    const shouldAutoRestore = DamageApplier.AUTO_RESTORE_ENABLED &&
                              target.id === DamageApplier.AUTO_RESTORE_TARGET_ID &&
                              currentHp < DamageApplier.AUTO_RESTORE_THRESHOLD;

    if (shouldAutoRestore) {
      const restoredHp = target.max_points;
      target.hit_points = restoredHp;
      console.log(`✨ AUTO_RESTORE: Player HP restored ${currentHp} → ${restoredHp}/${target.max_points}`);
      currentHp = restoredHp;
    }

    // Determine defeat/death state
    const isDefeated = currentHp <= 0 && previousHp > 0;
    const isDead = currentHp <= 0;
    if (isDead) {
      target.setState("dead",{});
      EntityService.terminate(target);
    }

    // Record in damage history
    this.recordDamage(target.id, amount, damageType, sourceId);

    Graph.createView(Graph.getGraph('mainMap'),Graph.getGraph('viewMap'),EntityService.getPlayer());

    return {
      damageDealt: amount,
      damageType,
      targetId: target.id,
      targetPreviousHp: previousHp,
      targetCurrentHp: currentHp,
      isKilled: isDead,
      isDefeated,
      overkill
    };
  }

  /**
   * Heal an entity
   * Caps healing at max HP
   *
   * @returns Amount actually healed
   */
  applyHealing(
    target: EntityObject,
    amount: number,
    sourceId: string = "unknown"
  ): number {
    if (amount < 0) {
      throw new Error("Healing amount cannot be negative");
    }

    const previousHp = target.hit_points;
    const newHp = Math.min(target.max_points, target.hit_points + amount);
    const actualHealing = newHp - previousHp;

    target.hit_points = newHp;

    // Clear defeated state if entity is healed above 0
    if (previousHp === 0 && newHp > 0) {
      target.setState("alive", { revivedAt: Date.now() });
    }

    return actualHealing;
  }

  /**
   * Mark entity as permanently dead
   * Should be called after defeat state, when ready to remove from combat
   */
  killEntity(target: EntityObject, killInfo: { source: string; reason: string }): void {
    if (!target.id) {
      throw new Error("Target entity missing id");
    }

    target.setState("dead", {
      diedAt: Date.now(),
      source: killInfo.source,
      reason: killInfo.reason
    });

    // Set HP to 0 and unrecoverable
    target.hit_points = 0;
  }

  /**
   * Check if entity is in defeated state
   */
  isDefeated(entity: EntityObject): boolean {
    const state = entity.getState();
    return state.state === "defeated";
  }

  /**
   * Check if entity is dead
   */
  isDead(entity: EntityObject): boolean {
    const state = entity.getState();
    return state.state === "dead";
  }

  /**
   * Get damage history for an entity
   */
  getDamageHistory(entityId: string): Array<{
    timestamp: number;
    damageDealt: number;
    damageType: DamageType;
    source: string;
  }> {
    return this.damageHistory.get(entityId) || [];
  }

  /**
   * Get total damage taken by an entity
   */
  getTotalDamageTaken(entityId: string): number {
    const history = this.getDamageHistory(entityId);
    return history.reduce((total, record) => total + record.damageDealt, 0);
  }

  /**
   * Clear damage history for an entity
   */
  clearDamageHistory(entityId: string): void {
    this.damageHistory.delete(entityId);
  }

  /**
   * Record damage in history
   */
  private recordDamage(
    entityId: string,
    damageAmount: number,
    damageType: DamageType,
    sourceId: string
  ): void {
    if (!this.damageHistory.has(entityId)) {
      this.damageHistory.set(entityId, []);
    }

    this.damageHistory.get(entityId)!.push({
      timestamp: Date.now(),
      damageDealt: damageAmount,
      damageType,
      source: sourceId
    });
  }

  /**
   * Reset all damage history
   */
  reset(): void {
    this.damageHistory.clear();
  }
}
