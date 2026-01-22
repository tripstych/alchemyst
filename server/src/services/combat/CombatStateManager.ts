import { Engagement } from "./types";

/**
 * CombatStateManager - Tracks engagement relationships between entities
 * No combat logic, pure relationship tracking
 * Supports many-to-many engagements (entity can fight multiple opponents)
 */
export class CombatStateManager {
  // Map of attacker -> Set of targets
  private engagements: Map<string, Set<string>> = new Map();

  /**
   * Create an engagement (A attacks B)
   */
  addEngagement(attackerId: string, targetId: string): void {
    if (attackerId === targetId) {
      throw new Error("Cannot engage self in combat");
    }

    if (!this.engagements.has(attackerId)) {
      this.engagements.set(attackerId, new Set());
    }

    this.engagements.get(attackerId)!.add(targetId);
  }

  /**
   * Remove an engagement
   */
  removeEngagement(attackerId: string, targetId: string): void {
    const targets = this.engagements.get(attackerId);
    if (targets) {
      targets.delete(targetId);
      // Clean up empty sets
      if (targets.size === 0) {
        this.engagements.delete(attackerId);
      }
    }
  }

  /**
   * Check if A is engaged with B (A is attacking B)
   */
  isEngaged(attackerId: string, targetId: string): boolean {
    const targets = this.engagements.get(attackerId);
    return targets ? targets.has(targetId) : false;
  }

  /**
   * Check if two entities are fighting each other (bidirectional)
   */
  isFighting(entityAId: string, entityBId: string): boolean {
    return (
      this.isEngaged(entityAId, entityBId) ||
      this.isEngaged(entityBId, entityAId)
    );
  }

  /**
   * Get all entities that a specific entity is fighting
   */
  getTargets(attackerId: string): string[] {
    const targets = this.engagements.get(attackerId);
    return targets ? Array.from(targets) : [];
  }

  /**
   * Get all entities fighting a specific entity (who's attacking them)
   */
  getAttackers(targetId: string): string[] {
    const attackers: string[] = [];

    this.engagements.forEach((targets, attackerId) => {
      if (targets.has(targetId)) {
        attackers.push(attackerId);
      }
    });

    return attackers;
  }

  /**
   * Check if entity is in any combat
   */
  isInCombat(entityId: string): boolean {
    return (
      this.engagements.has(entityId) ||
      this.getAttackers(entityId).length > 0
    );
  }

  /**
   * End all engagements for an entity (both attacking and being attacked)
   */
  clearAllEngagements(entityId: string): void {
    // Remove all their targets
    this.engagements.delete(entityId);

    // Remove them from being attacked
    this.engagements.forEach((targets) => {
      targets.delete(entityId);
    });
  }

  /**
   * Get all active engagements in the system
   */
  getAllEngagements(): Engagement[] {
    const engagements: Engagement[] = [];

    this.engagements.forEach((targets, attackerId) => {
      targets.forEach((targetId) => {
        engagements.push({ attacker: attackerId, target: targetId });
      });
    });

    return engagements;
  }

  /**
   * Reset all engagements
   */
  reset(): void {
    this.engagements.clear();
  }
}
