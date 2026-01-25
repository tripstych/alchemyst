import { BehaviorTemplate } from "../services/BehaviorService";
import { Behaviours } from "../services/Behaviours";
import { EntityService } from "../services/EntityService";

/**
 * Guard behavior template - patrol, chase, combat, flee state machine
 * Uses data-driven configuration instead of hardcoded logic
 */
export const GuardBehaviorTemplate: BehaviorTemplate = {
  id: "guard_combat_patrol",

  /**
   * Parameters - externalized for easy tuning
   */
  parameters: {
    detectionRange: 5,
    meleeRange: 1.5,
    fleeHpThreshold: 0.3,
    tickInterval: 500
  },

  /**
   * States - map to Behaviours service functions
   */
  states: {
    patrol: {
      handler: "moveTo",
      args: (ctx) => {
        const waypoint = ctx.waypoints[ctx.currentWaypointIndex];
        return [ctx.entity, waypoint.x, waypoint.y, ctx.map];
      },
      onEnter: (ctx) => {
        // Log when entering patrol state
        const waypoint = ctx.waypoints[ctx.currentWaypointIndex];
        console.log(`🗺️  Guard patrolling to waypoint ${ctx.currentWaypointIndex} at (${waypoint.x}, ${waypoint.y})`);
      },
      transitions: {
        arrived: "patrol" // Cycle waypoints when arrived
      }
    },

    chase: {
      handler: "chase",
      args: (ctx) => [ctx.entity, ctx.target, ctx.map],
      transitions: {
        caught: "combat"
      }
    },

    combat: {
      handler: "attack",
      args: (ctx) => [ctx.entity, ctx.target, ctx.combatService],
      onEnter: (ctx) => {
        if (ctx.combatService && !ctx.combatService.areFighting(ctx.entity.id, ctx.target!.id)) {
          ctx.combatService.engage(ctx.entity.id, ctx.target!.id);
          console.log(`🔥 Guard engaged in combat!`);
        }
      }
    },

    flee: {
      handler: "panicRun",
      args: (ctx) => [ctx.entity, ctx.map],
      onFail: {
        handler: "followWall",
        args: (ctx) => [ctx.entity, ctx.map]
      }
    }
  },

  /**
   * Global transitions - checked every tick, ordered by priority
   * These override any state-specific transitions
   */
  globalTransitions: {
    // Flee takes priority: threat assessment based on HP
    flee: (ctx) => {
      return Behaviours.assessThreat(ctx.entity, [ctx.target!], ctx.params.fleeHpThreshold);
    },

    // Combat: within melee range
    combat: (ctx) => {
      const dist = EntityService.distance(ctx.entity, ctx.target!);
      return dist <= ctx.params.meleeRange && !Behaviours.assessThreat(ctx.entity, [ctx.target!], ctx.params.fleeHpThreshold);
    },

    // Chase: within detection range but not melee
    chase: (ctx) => {
      const dist = EntityService.distance(ctx.entity, ctx.target!);
      return (
        dist < ctx.params.detectionRange &&
        dist > ctx.params.meleeRange &&
        !Behaviours.assessThreat(ctx.entity, [ctx.target!], ctx.params.fleeHpThreshold)
      );
    },

    // Patrol: default state
    patrol: (ctx) => true
  },

  /**
   * Initialize - set up patrol waypoints and state variables
   */
  initialize: (ctx) => {
    // Create waypoints at random free cells
    ctx.waypoints = Array.from({ length: 4 }, (): any => ctx.map!.getFreeCell());
    ctx.currentWaypointIndex = 0;
    console.log(`🗺️  Guard waypoints initialized at: ${ctx.waypoints.map((w: any) => `(${w.x},${w.y})`).join(", ")}`);

    // Store target reference for easier access
    if (ctx.target) {
      ctx.targetId = ctx.target.id;
    }
  },

  /**
   * Cleanup - unregister from combat service and clear state
   */
  cleanup: (ctx) => {
    // Unregister from combat engagement tracking
    if (ctx.combatService) {
      ctx.combatService.unregisterEntity(ctx.entity.id);
      console.log(`🛑 Guard unregistered from combat system`);
    }

    // Clear custom state
    ctx.waypoints = null;
    ctx.currentWaypointIndex = -1;
  }
};
