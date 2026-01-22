import { EntityObject } from "../schema/EntityObject";
import { TileGrid } from "../schema/TileGrid";
import { Pathfinder } from "./Pathfinder";
import { CombatService } from "./combat/CombatService";
import { ActionEventBus } from "./Action";
import { EntityService } from "./EntityService";

/**
 * Reusable NPC behavior functions
 * Each behavior executes ONE step and returns immediately
 * The Action framework with minInterval controls the pacing
 */
export class Behaviours {
    /**
     * 1. PATROL - Random movement with distance detection
     */
    static async patrol(npc: EntityObject, target: EntityObject, map: TileGrid, detectionRange: number) {
        const dist = EntityService.distance(npc, target);

        if (dist < detectionRange) {
            console.log(`🔔 ${npc.alias} detects ${target.alias} at distance ${dist.toFixed(1)}`);
            return { success: true, targetDetected: true, distance: dist };
        }

        const moved = EntityService.moveRandom(npc, map);
        if (moved) {
            console.log(`🚶 ${npc.alias} patrolling at (${npc.x}, ${npc.y})`);
        }

        return { success: true, moved };
    }

    /**
     * 2. ALERT - Stop and focus on target
     */
    static async alert(npc: EntityObject, target: EntityObject) {
        console.log(`🚨 ${npc.alias} is on ALERT! Target: ${target.alias}`);
        return { success: true, alerted: true };
    }

    /**
     * 3. CHASE - Move one step toward target
     */
    static async chase(npc: EntityObject, target: EntityObject, map: TileGrid) {
        EntityService.moveToward(npc, target.x, target.y, map);
        console.log(`⚔️ ${npc.alias} chasing ${target.alias} at (${npc.x}, ${npc.y})`);

        if (EntityService.isAt(npc, target.x, target.y)) {
            console.log(`💀 ${npc.alias} caught ${target.alias}!`);
            return { success: true, caught: true };
        }

        return { success: true, moved: true };
    }

    /**
     * 4. MOVETO - Move one step toward target location
     */
    static async moveTo(npc: EntityObject, targetX: number, targetY: number, map: TileGrid) {
        EntityService.moveToward(npc, targetX, targetY, map);
        console.log(`🗺️ ${npc.alias} moving to (${npc.x}, ${npc.y})`);

        const arrived = EntityService.isAt(npc, targetX, targetY);
        return { success: true, arrived };
    }

    /**
     * 5. FLEE - Move one step away from threat
     */
    static async flee(npc: EntityObject, threat: EntityObject, map: TileGrid) {
        EntityService.moveAwayFrom(npc, threat.x, threat.y, map);
        console.log(`🏃 ${npc.alias} fleeing from (${npc.x}, ${npc.y})`);
        return { success: true, fled: true };
    }

    /**
     * 6. INVESTIGATE - Move one step toward location
     */
    static async investigate(npc: EntityObject, locX: number, locY: number, map: TileGrid) {
        if (EntityService.isNear(npc, locX, locY, 1)) {
            console.log(`✓ ${npc.alias} completed investigation`);
            return { success: true, investigated: true };
        }

        EntityService.moveToward(npc, locX, locY, map);
        return { success: true, moving: true };
    }

    /**
     * 7. ATTACK - Execute one combat attack
     */
    static async attack(npc: EntityObject, target: EntityObject, combatService: CombatService) {
        try {
            const result = combatService.executeAttack(npc.object_id, target.object_id);

            if (result) {
                console.log(`💥 ${npc.alias} hits ${target.alias} for ${result.damageDealt} damage!`);
                return { success: true, hit: true, damage: result.damageDealt };
            } else {
                console.log(`❌ ${npc.alias} misses ${target.alias}!`);
                return { success: true, hit: false, damage: 0 };
            }
        } catch (err) {
            console.log(`⚠️ ${npc.alias} cannot attack: ${err}`);
            return { success: false, error: String(err) };
        }
    }

    /**
     * 8. REST - One healing tick
     */
    static async rest(npc: EntityObject, combatService: CombatService, healAmount: number = 10) {
        console.log(`😴 ${npc.alias} is resting...`);

        try {
            const healed = combatService.applyHealing(npc.object_id, healAmount);
            console.log(`✓ ${npc.alias} recovered ${healed} HP`);
            return { success: true, healed, currentHp: npc.hit_points };
        } catch (err) {
            console.log(`⚠️ ${npc.alias} rest failed: ${err}`);
            return { success: false, error: String(err) };
        }
    }

    /**
     * 9. GROUPFORMATION - Move one step toward target as group
     */
    static async groupFormation(npcs: EntityObject[], targetX: number, targetY: number, map: TileGrid) {
        let allArrived = true;

        for (const npc of npcs) {
            if (EntityService.isAt(npc, targetX, targetY)) continue;
            allArrived = false;

            EntityService.moveToward(npc, targetX, targetY, map);
        }

        if (allArrived) {
            console.log(`✓ Formation reached destination`);
            return { success: true, arrived: true };
        }

        return { success: true, moving: true };
    }

    /**
     * 10. DEFENDAREA - Check if displaced from base, return if needed
     */
    static async defendArea(npc: EntityObject, baseX: number, baseY: number, map: TileGrid, maxRange: number = 3) {
        const distFromBase = EntityService.distance(
            npc,
            { x: baseX, y: baseY } as EntityObject
        );

        if (distFromBase > maxRange) {
            console.log(`🛡️ ${npc.alias} returning to base`);
            EntityService.moveToward(npc, baseX, baseY, map);
            return { success: true, returning: true };
        }

        console.log(`🛡️ ${npc.alias} defending area`);
        return { success: true, defending: true };
    }

    /**
     * 11. RETURNTOBASE - Move one step back to base
     */
    static async returnToBase(npc: EntityObject, baseX: number, baseY: number, map: TileGrid) {
        EntityService.moveToward(npc, baseX, baseY, map);
        console.log(`🏠 ${npc.alias} returning to base (${npc.x}, ${npc.y})`);

        const arrived = EntityService.isAt(npc, baseX, baseY);
        return { success: true, arrived };
    }

    /**
     * 12. WAITFOR - Check if condition is met
     */
    static async waitFor(npc: EntityObject, condition: () => boolean) {
        if (condition()) {
            console.log(`✓ ${npc.alias} condition met`);
            return { success: true, conditionMet: true };
        }

        console.log(`⏳ ${npc.alias} waiting...`);
        return { success: true, waiting: true };
    }

    /**
     * 13. CALLFORHELP - Emit event to alert nearby allies
     */
    static async callForHelp(npc: EntityObject, threatType: string = "unknown") {
        console.log(`📢 ${npc.alias} calling for help! Threat: ${threatType}`);

        const bus = ActionEventBus.getInstance();
        bus.emit(`npc.${npc.id}.called_for_help`, {
            actionId: npc.id,
            npcId: npc.id,
            actionType: 'call_for_help',
            timestamp: Date.now(),
            data: { caller: npc.alias, threat: threatType, position: { x: npc.x, y: npc.y } }
        });

        return { success: true, helpCalled: true };
    }

    /**
     * WANDER - Move one step randomly
     */
    static async wander(npc: EntityObject, map: TileGrid) {
        EntityService.moveRandom(npc, map);
        return { success: true, wandered: true };
    }

    /**
     * IDLE - Do nothing, just exist
     */
    static async idle(npc: EntityObject) {
        console.log(`💤 ${npc.alias} is idle`);
        return { success: true, idle: true };
    }
}
