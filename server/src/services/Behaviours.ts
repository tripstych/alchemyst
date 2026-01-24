import { EntityObject } from "../schema/EntityObject";
import { Graph } from "../schema/Graph";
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
    static async patrol(npc: EntityObject, target: EntityObject, map: Graph, detectionRange: number) {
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
    static async chase(npc: EntityObject, target: EntityObject, map: Graph) {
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
    static async moveTo(npc: EntityObject, targetX: number, targetY: number, map: Graph) {
        EntityService.moveToward(npc, targetX, targetY, map);
        console.log(`🗺️ ${npc.alias} moving to (${npc.x}, ${npc.y})`);

        const arrived = EntityService.isAt(npc, targetX, targetY);
        return { success: true, arrived };
    }

    /**
     * 5. FLEE - Move one step away from threat
     */
    static async flee(npc: EntityObject, threat: EntityObject, map: Graph) {
        EntityService.moveAwayFrom(npc, threat.x, threat.y, map);
        console.log(`🏃 ${npc.alias} fleeing from (${npc.x}, ${npc.y})`);
        return { success: true, fled: true };
    }

    /**
     * 6. INVESTIGATE - Move one step toward location
     */
    static async investigate(npc: EntityObject, locX: number, locY: number, map: Graph) {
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
    static async groupFormation(npcs: EntityObject[], targetX: number, targetY: number, map: Graph) {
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
    static async defendArea(npc: EntityObject, baseX: number, baseY: number, map: Graph, maxRange: number = 3) {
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
    static async returnToBase(npc: EntityObject, baseX: number, baseY: number, map: Graph) {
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
    static async wander(npc: EntityObject, map: Graph) {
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

    /**
     * THREAT ASSESSMENT - Evaluate if NPC should flee
     * Returns true if NPC is in danger
     */
    static assessThreat(npc: EntityObject, threats: EntityObject[], hpThreshold: number = 0.3): boolean {
        const hpPercent = npc.hit_points / npc.max_points;
        const isCritical = hpPercent < hpThreshold;

        if (isCritical) {
            console.log(`⚠️ ${npc.alias} assesses threat: CRITICAL HP (${hpPercent.toFixed(2)}%)`);
            return true;
        }

        // Could add threat count, damage taken, etc.
        return false;
    }

    /**
     * FOLLOW WALL - Move along wall edges
     * Keeps one wall adjacent while moving
     */
    static async followWall(npc: EntityObject, map: Graph, direction: 'random' | 'away' = 'random'): Promise<{ success: boolean; wallFollowing: boolean }> {
        const directions = [
            { dx: 0, dy: -1, name: 'up' },
            { dx: 0, dy: 1, name: 'down' },
            { dx: -1, dy: 0, name: 'left' },
            { dx: 1, dy: 0, name: 'right' }
        ];

        // Try each direction in random order until we find a non-wall
        const shuffled = [...directions].sort(() => Math.random() - 0.5);

        for (const dir of shuffled) {
            const nextX = npc.x + dir.dx;
            const nextY = npc.y + dir.dy;

            try {
                const nextCell = map.get(nextX, nextY);
                // Check if this direction is passable (not a wall)
                const hasWallObject = Array.from(nextCell.getObjects().values()).some((obj: any) => obj.lookup?.includes('wall'));

                if (!hasWallObject) {
                    const moved = EntityService.move(npc, nextX, nextY, map);
                    if (moved) {
                        console.log(`🚶 ${npc.alias} following wall, moved ${dir.name} to (${npc.x}, ${npc.y})`);
                        return { success: true, wallFollowing: true };
                    }
                }
            } catch (e) {
                // Out of bounds
                continue;
            }
        }

        // No valid move found
        console.log(`🧱 ${npc.alias} stuck against wall at (${npc.x}, ${npc.y})`);
        return { success: true, wallFollowing: false };
    }

    /**
     * HALLWAY FOLLOW - Move through hallways staying centered
     */
    static async hallwayFollow(npc: EntityObject, map: Graph): Promise<{ success: boolean; moving: boolean }> {
        // Prefer moving forward in hallway (same x or y)
        const directions = [
            { dx: 0, dy: -1 }, // forward
            { dx: 0, dy: 1 },  // backward
            { dx: -1, dy: 0 }, // left
            { dx: 1, dy: 0 }   // right
        ];

        for (const dir of directions) {
            const nextX = npc.x + dir.dx;
            const nextY = npc.y + dir.dy;

            try {
                const nextCell = map.get(nextX, nextY);
                const hasWallObject = Array.from(nextCell.getObjects().values()).some((obj: any) => obj.lookup?.includes('wall'));

                if (!hasWallObject) {
                    const moved = EntityService.move(npc, nextX, nextY, map);
                    if (moved) {
                        console.log(`🚶 ${npc.alias} hallway following at (${npc.x}, ${npc.y})`);
                        return { success: true, moving: true };
                    }
                }
            } catch (e) {
                continue;
            }
        }

        return { success: true, moving: false };
    }

    /**
     * PANIC RUN - Pick random direction and run until hitting wall
     */
    static async panicRun(npc: EntityObject, map: Graph): Promise<{ success: boolean; fled: boolean }> {
        const directions = [
            { dx: 0, dy: -1, name: 'north' },
            { dx: 0, dy: 1, name: 'south' },
            { dx: -1, dy: 0, name: 'west' },
            { dx: 1, dy: 0, name: 'east' }
        ];

        const dir = directions[Math.floor(Math.random() * directions.length)];
        const nextX = npc.x + dir.dx;
        const nextY = npc.y + dir.dy;

        try {
            const nextCell = map.get(nextX, nextY);
            const hasWallObject = Array.from(nextCell.getObjects().values()).some((obj: any) => obj.lookup?.includes('wall'));

            if (!hasWallObject) {
                const moved = EntityService.move(npc, nextX, nextY, map);
                if (moved) {
                    console.log(`🏃 ${npc.alias} panicking, running ${dir.name} to (${npc.x}, ${npc.y})`);
                    return { success: true, fled: true };
                }
            }
        } catch (e) {
            // Out of bounds or error
        }

        // Hit wall, try wall following
        console.log(`🏃 ${npc.alias} hit wall while panicking, switching to wall follow`);
        return { success: true, fled: false };
    }
}
