import { Schema, MapSchema, type } from "@colyseus/schema";
import { GameObject } from "./GameObject";

/**
 * Cell - A single grid tile in the Graph.
 * Contains GameObjects and their resolved Sprites for rendering.
 * Extends Colyseus Schema for networked synchronization.
 */
export class Cell extends Schema {
    /** X coordinate of this cell in the parent Graph */
    @type("number") x: number = 0;
    /** Y coordinate of this cell in the parent Graph */
    @type("number") y: number = 0;
    /** Movement cost for pathfinding/traversal (default 0) */
    /** GameObjects contained in this cell (terrain and entities) */
    @type("string") tag: string;
    @type("string") objectInfo:string = "";
    @type("string") spritePaths:string = "";
    _objects: MapSchema<GameObject> = new MapSchema<GameObject>;
    movement_cost = 0;
    /** Resolved sprites for rendering GameObjects - matched from SpriteDB using lookup patterns */
    // sprites: MapSchema<object> = new MapSchema<object>;
    tags: Set<string>;

    set objects(objects:MapSchema<GameObject>) {
        this._objects = objects;
    }

    get objects():MapSchema<GameObject> {
        return this._objects;
    }

    /**
     * Creates a new Cell at the specified coordinates
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     */
    constructor(x: number, y: number) {
        super();
        this.x = x;
        this.y = y;
    }

    getTag():string {
        return this.tag;
    }

    setTag(tag:string):Cell {
        this.clearCell();
        let gameObject;
        if (tag=='wall') {
            gameObject = new GameObject(tag,tag+',crystal@0')
        } else {
            gameObject = new GameObject(tag,tag+',stone@0')
        }
        gameObject.tag = tag;
        this.tag = tag;
        if (tag==='wall') {
            this.movement_cost = 100;
        }
        this.addObject(gameObject);
        return this;
    }

    /**
     * Clears all contents from this cell.
     */
    clearCell(): Cell {
        this.tag = "";
        this.movement_cost = 0;
        this.objects.clear();
        this.spritePaths = "";
        return this;
    }

    /**
     * Adds a GameObject to this cell
     * @param {GameObject} gameObject - The GameObject to add
     */
    addObject(gameObject: GameObject) {
        this.setObject(gameObject);
    }
    setObject(gameObject: GameObject) {
        this.objects.set(gameObject.id, gameObject);
        // Immediately rebuild spritePaths from all GameObjects' fixed sprite paths
        this.updateEncoded();
    }
    updateEncoded() {
        this.spritePaths = Array.from(this.objects.values())
            .filter(obj => obj.spritePath)
            .map(obj => obj.spritePath)
            .join(";");
        const data: Record<string, any> = {};
        this.objects.forEach((val: GameObject, key: string) => {
            const anyVal = val as any;
            data[key] = {
                id: val.id,
                tag: val.tag,
                type: val.type,
                lookup: val.lookup,
                spritePath: val.spritePath,
                data: val.data,
                hit_points: anyVal.hit_points,
                max_hp: anyVal.max_hp,
                x: anyVal.x,
                y: anyVal.y,
            };
        });
        this.objectInfo = JSON.stringify(data);
    }

    /**
     * Retrieves a GameObject by ID from this cell
     * @param {string} id - The GameObject ID
     * @returns {GameObject} The GameObject if found
     */
    getObject(id: string) {
        return this.objects.get(id);
    }

    /**
     * Gets all GameObjects in this cell
     * @returns {MapSchema<GameObject>} All objects in the cell
     */
    getObjects() {
        return this.objects;
    }

    /**
     * Sets all objects in this cell (replaces entire collection)
     * @param {MapSchema<GameObject>} value - MapSchema of GameObjects to set
     */
    setObjects(value: MapSchema<GameObject>): void {
        this.objects = value;
        // Rebuild spritePaths from new object collection
        this.spritePaths = Array.from(this.objects.values())
            .filter(obj => obj.spritePath)
            .map(obj => obj.spritePath)
            .join(";");
    }


    removeObject(gameObject:GameObject) {
        this.objects.delete(gameObject.id);
        // Rebuild spritePaths after removing object
        this.updateEncoded();
    }

    /**
     * Just an alias for setObjects
     * @param {any} value - MapSchema of GameObjects to set
     */
    setValue(value: any): void {
        this.setObjects(value);
    }

}
