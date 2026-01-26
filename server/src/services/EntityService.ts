import { CombatService } from "./combat";
import { Graph } from "../schema/Graph";
import { GameObject } from "../schema/GameObject";
import { EntityObject } from "../schema/EntityObject";
import { Random } from "./Random";
import { GameConfig } from "../config/GameConfig";
import { GraphService } from "./GraphService";
import { Behaviours } from "./Behaviours";
import { BehaviorService } from "./BehaviorService";

export class EntityService {

    private static _player: EntityObject;

    static pickupItem(player: EntityObject, map: Graph) {
        const cell = map.get(player.x, player.y);
        cell.getObjects().forEach((gameObject: GameObject, key: string) => {
            if (gameObject.tag.indexOf('item_') === 0) {
                player.addObject(gameObject);
                cell.removeObject(gameObject);
            }
        });
    }

    static setPlayer(player: EntityObject) {
        this._player = player;
    }

    static getPlayer(): EntityObject {
        return this._player;
    }

    static getVision(sightStat: number, maxDistMeters: number) {
        // Clamp stat between 0 and 63 to prevent errors
        const stat = Math.max(0, Math.min(63, sightStat));
        const tileSize = 1.5;

        // Linear Calculation
        // Ratio is between 0.0 (blind) and 1.0 (eagle)
        const ratio = stat / 63;

        const viewDistanceMeters = ratio * maxDistMeters;

        // Convert to tiles (floor rounds down to whole tiles)
        const viewDistanceTiles = Math.floor(viewDistanceMeters / tileSize);

        return viewDistanceTiles;
    }

    static randomizeStats(entity: EntityObject) {
        const rand = new Random();
        const rando = "speed,strength,dexterity,constitution,intelligence,charisma,wisdom";
        const arando = rando.split(",")
        for (const prop of arando) {
            (this as any)[prop] = rand.integer(10, 20);
        }
        entity.sight = rand.integer(32, 64);
        // Make sure we do this -- 
        entity.class.push(rand.pick(GameConfig.entityClasses));
        // BEFOFE this .. 
        EntityService.calculateMaxHp(entity);
    }


    static calculateMaxHp(entity: EntityObject): void {
        if (entity.class.length == 0) {
            return;
        }

        const BASE_HP = 16;

        // 1. Constitution Contribution (50% of Con)
        // Range: 0 to 32
        const conBonus = Math.floor((entity.constitution || 10) / 2);

        // 2. Class Scaling
        let classMultiplier = 2; // Default (Mage/Generic)
        if (entity.class && entity.class.includes("warrior")) {
            classMultiplier = 4;
        } else if (entity.class && entity.class.includes("cleric")) {
            classMultiplier = 3;
        }

        const levelBonus = (entity.level || 1) * classMultiplier;

        // 3. Total Calculation
        let total = BASE_HP + conBonus + levelBonus;

        // 4. The Hard Cap (1-64 System)
        entity.hit_points = Math.min(64, total);
        entity.max_hp = entity.hit_points;

        // Ensure at least 1 HP
        entity.hit_points = Math.max(1, entity.hit_points);
    }

    static spawn(entity: EntityObject, map: Graph) {
        const cell = map.getFreeCell();
        entity.x = cell.x;
        entity.y = cell.y;
        cell.setObject(entity);
        return;
    }

    static terminate(entity: EntityObject) {
        const cell = Graph.getGraph('mainMap').get(entity.x, entity.y);
        entity.getItems().forEach((item: GameObject) => {
            cell.addObject(item);
        });

        // CRITICAL: Stop all behaviors and cleanup services
        BehaviorService.detach(entity.id);
        cell.removeObject(entity);
    }

    /**
     * Move entity to a new position
     */
    static move(ent: EntityObject, xTobe: number, yTobe: number, map: Graph): boolean {
        const MAX = 90;
        // this is here for debugging more than anything.. SHIT WE FORGET
        try {
            const newCell = map.get(xTobe, yTobe);
            const curCell = map.get(ent.x, ent.y);

            if (newCell.movement_cost >= MAX) {
                console.log('🧱BLOCKED')
                return false;
            }


            /* Combt engagement triggers */

            let enemy: EntityObject | null = null;
            newCell.getObjects().forEach((gameObject: GameObject) => {
                if (gameObject instanceof EntityObject && gameObject.tag.indexOf('enemy') === 0) {
                    enemy = gameObject as EntityObject;
                }
            });

            if (enemy) {
                console.log(`⚔️ COMBAT ENGAGED: ${ent.tag} vs ${enemy.tag}`);
                const combatService = new CombatService();
                const result = combatService.registerAndAttack(ent, enemy);

                if (result) {
                    console.log(`💥 ${ent.tag} hits ${enemy.tag} for ${result.damageDealt} damage!`);
                } else {
                    console.log(`❌ ${ent.tag} misses ${enemy.tag}!`);
                }
                return false;
            }

            // console.log("currentCell.objects",currentCell.getObjects().entries());
            // console.log("newCell.objects",newCell.getObjects().entries());
            curCell.removeObject(ent);
            ent.updatePosition(xTobe, yTobe);
            newCell.setObject(ent);
            return true;
        } catch (e) {
            console.error(`Move failed: ${e}`);
            // console.trace();
            return false;
        }
    }

    /**
     * Move entity toward target position one step
     */
    static moveToward(npc: EntityObject, targetX: number, targetY: number, map: Graph): boolean {
        const dx = Math.sign(targetX - npc.x);
        const dy = Math.sign(targetY - npc.y);
        const newX = npc.x + dx;
        const newY = npc.y + dy;

        // Simple logging for debugging
        if (npc.id !== this.getPlayer().id) {
            const direction = `${dx < 0 ? '⬅️' : dx > 0 ? '➡️' : '•'}${dy < 0 ? '⬆️' : dy > 0 ? '⬇️' : '•'}`;
            console.log(`${direction} Guard: (${npc.x},${npc.y}) → (${newX},${newY})`);
        }

        return this.move(npc, newX, newY, map);
    }

    /**
     * Move entity away from source position one step
     */
    static moveAwayFrom(npc: EntityObject, sourceX: number, sourceY: number, map: Graph): boolean {
        const dx = Math.sign(npc.x - sourceX);
        const dy = Math.sign(npc.y - sourceY);
        return this.move(npc, npc.x + dx, npc.y + dy, map);
    }

    /**
     * Move entity in random direction
     */
    static moveRandom(npc: EntityObject, map: Graph): boolean {
        const directions = [
            { dx: 0, dy: -1 },
            { dx: 0, dy: 1 },
            { dx: -1, dy: 0 },
            { dx: 1, dy: 0 }
        ];
        const dir = directions[Math.floor(Math.random() * directions.length)];
        return this.move(npc, npc.x + dir.dx, npc.y + dir.dy, map);
    }

    /**
     * Calculate distance between two entities
     */
    static distance(entity1: EntityObject, entity2: EntityObject): number {
        return Math.sqrt(
            Math.pow(entity2.x - entity1.x, 2) + Math.pow(entity2.y - entity1.y, 2)
        );
    }

    /**
     * Check if entity is at a location
     */
    static isAt(npc: EntityObject, x: number, y: number): boolean {
        return npc.x === x && npc.y === y;
    }

    /**
     * Check if entity is near a location (within range)
     */
    static isNear(npc: EntityObject, x: number, y: number, range: number): boolean {
        return Math.abs(npc.x - x) <= range && Math.abs(npc.y - y) <= range;
    }

    /**
     * Queue movement to target with pathfinding
     * Returns promise that resolves when movement completes
     */
    static async autoMove(npc: EntityObject, targetX: number, targetY: number, map: Graph): Promise<{ arrived: boolean }> {
        const MOVE_INTERVAL = 100;

        return new Promise((resolve) => {
            // Simple pathfinding: move toward target one step at a time
            const moveLoop = () => {
                if (EntityService.isAt(npc, targetX, targetY)) {
                    resolve({ arrived: true });
                    return;
                }

                const moved = EntityService.moveToward(npc, targetX, targetY, map);
                if (moved) {
                    setTimeout(moveLoop, MOVE_INTERVAL);
                } else {
                    // Can't move further
                    resolve({ arrived: EntityService.isAt(npc, targetX, targetY) });
                }
            };

            moveLoop();
        });
    }

}