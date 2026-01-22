import { Sprites } from "./Sprites";
import { TileGrid } from "../schema/TileGrid";
import { Enemy, EntityObject } from "../schema/EntityObject";
import { Random } from "./Random";
import { GameConfig } from "../config/GameConfig";
import { Position } from "./Action";
import { GameObject } from "../schema/GameObject";

export class EntityService {

    private static _player:EntityObject;
    static setPlayer(player:EntityObject) {
        this._player = player;
    }
    static getPlayer():EntityObject {
        return this._player;
    }
    
    static randomizeStats(entity:EntityObject) {
        const rand = new Random();
        const rando = "speed,strength,dexterity,constitution,intelligence,charisma,wisdom";
        const arando = rando.split(",")
        for (const prop of arando) {
            (this as any)[prop] = rand.integer(10, 20);
        }
        // Make sure we do this -- 
        entity.class.push(rand.pick(GameConfig.entityClasses));
        // BEFOFE this .. 
        EntityService.calculateMaxHp(entity);
    }

    
    static calculateMaxHp(entity:EntityObject): void {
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
        entity.max_points = entity.hit_points;

        // Ensure at least 1 HP
        entity.hit_points = Math.max(1, entity.hit_points);
    }

    static spawn(entity:EntityObject, map:TileGrid) {
        const tile = map.getFreeTile();
        tile.addObjectId(entity.id);
        const res = Sprites.findSprite("player");
        tile.addTileId(res.path);

        entity.x = tile.x;
        entity.y = tile.y;
        return;
    }

    /**
     * Move entity to a new position
     */
    static move(pc: EntityObject, newX: number, newY: number, map: TileGrid): boolean {
        // console.log(pc.$constructor_name,newX,newY);
        const MAX = 90;
        const newTile = map.getTile(newX, newY);
        const thisTile = map.getTile(pc.x,pc.y);
        thisTile.getObjectIds().forEach((objectId) => {
            const obj = GameObject.getObjectById(objectId);
            if (obj.id!=EntityService.getPlayer().id) {
            }
        })

        if (!newTile) {
            return false;
        }
        if (newTile.movementCost>=MAX) {
            // TODO :: TRIGGER SOME SHIT
            return;
        }
        // console.log('movestep',newX,newY)

        const currentTile = map.getTile(pc.x, pc.y);
        currentTile.swapWith(newTile);
        pc.x = newX;
        pc.y = newY;

        return true;
    }

    /**
     * Move entity toward target position one step
     */
    static moveToward(npc: EntityObject, targetX: number, targetY: number, map: TileGrid): boolean {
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
    static moveAwayFrom(npc: EntityObject, sourceX: number, sourceY: number, map: TileGrid): boolean {
        const dx = Math.sign(npc.x - sourceX);
        const dy = Math.sign(npc.y - sourceY);
        return this.move(npc, npc.x + dx, npc.y + dy, map);
    }

    /**
     * Move entity in random direction
     */
    static moveRandom(npc: EntityObject, map: TileGrid): boolean {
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
    static async autoMove(npc: EntityObject, targetX: number, targetY: number, map: TileGrid): Promise<{ arrived: boolean }> {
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