import _, { isNumber } from 'lodash';
import { Random } from 'random-js';
import { type, Schema, MapSchema, ArraySchema } from "@colyseus/schema";
import { GameObject } from './GameObject';

import * as fs from "fs";
import md5 from 'md5';

/**
 * Needle - Utility for matching sprite IDs against lookup patterns.
 * Performs partial string matching where all parts must be found in a sprite ID.
 */
class Needle {
    /**
     * Searches for sprite IDs that match all provided pattern parts
     * @param {string[]} parts - Array of strings that must all appear in the sprite ID
     * @param {any} haystack - MapSchema keys iterator of sprite IDs to search
     * @returns {string[]} Array of matching sprite IDs
     */
    static needle(parts: string[], haystack: any): any {
        // Convert MapSchema keys iterator to array using spread operator
        const haystackArray = [...haystack];
        const result = _.filter(haystackArray, (item) => {
            return _.every(parts, (part) => item.includes(part));
        });
        return result;
    }
}


/**
 * Sprite - Represents a sprite asset loaded from the SpriteDB
 */
export class Sprite {
    /** Unique identifier for the sprite */
    tile_id: string = "";
    /** File path to the sprite asset */
    tile_path: string = "";

    /**
     * Creates a new Sprite reference
     * @param {string} id - Unique identifier for the sprite
     * @param {string} path - File path to the sprite asset
     */
    constructor(id: string, path: string) {
        this.tile_id = id;
        this.tile_path = path;
    }
}

/**
 * SpriteDB - Singleton database for all sprite assets in the game.
 * Loaded from ./assets/sprite.db.json on first instantiation.
 */
export class SpriteDB {
    /** Global MapSchema containing all available sprites */
    static spriteDb: MapSchema<Sprite> = new MapSchema<Sprite>;
    /** Flag to prevent multiple loads */
    static isLoaded: boolean = false;

    /**
     * Creates SpriteDB instance and loads sprites if not already loaded.
     * Instantiation is called once globally to ensure sprites are available.
     */
    constructor() {
        if (!SpriteDB.isLoaded) {
            const data = fs.readFileSync("./assets/sprite.db.json").toString();
            const spriteDb = JSON.parse(data);
            for (const key in spriteDb) {
                const sprite = spriteDb[key];
                sprite.path = sprite.path.replace('./tiles/','');
                const newSprite = new Sprite(sprite.id, sprite.path);
                SpriteDB.spriteDb.set(sprite.id, newSprite);
            }
            SpriteDB.isLoaded = true;
            console.log(`SpriteDB loaded with ${SpriteDB.spriteDb.size} sprites`);
        }
    }
}
const sprite = new SpriteDB();
// console.log(SpriteDB.spriteDb.entries())
// Ensure the spriteDb loads at run-time


/**
 * Position - Simple 2D coordinate pair
 */
export class Position {
    /** X coordinate */
    x: number = 0;
    /** Y coordinate */
    y: number = 0;

    /**
     * Creates a new Position
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     */
    constructor(x: number, y: number) {
        this.x = x;
        this.y = y;
    }
}
// console.log(SpriteDB.spriteDb.keys());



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
    @type("string") spritePaths:string = "";
    _objects: MapSchema<GameObject> = new MapSchema<GameObject>;
    _sprites: MapSchema<Sprite> = new MapSchema<Sprite>;
    movement_cost = 0;
    /** Resolved sprites for rendering GameObjects - matched from SpriteDB using lookup patterns */
    // sprites: MapSchema<object> = new MapSchema<object>;
    tags: Set<string>;

    set sprites(val:MapSchema<Sprite>) { 
        this._sprites = val;
    }

    get sprites():MapSchema<Sprite> {
        return this._sprites;
    }

    set objects(objects:MapSchema<GameObject>) {
        this._objects = objects;
    }

    get objects():MapSchema<GameObject> {
        return this._objects;
    }

    /**
     * Rebuilds spritePaths from all GameObjects in the cell
     * GameObjects have fixed spritePath values that are sent from the server
     */
    rebuildSpritePaths(): void {
        const newSpritePaths = Array.from(this.objects.values())
            .filter(obj => obj.spritePath)
            .map(obj => obj.spritePath)
            .join(";");

        if (this.spritePaths !== newSpritePaths) {
            this.spritePaths = newSpritePaths;
        }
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
        const gameObject = new GameObject(tag,tag+',stone@0')
        this.objects.set(tag, gameObject);
        this.rebuildSpritePaths();
        this.tag = tag;
        return this;
    }


    /**
     * Clears all contents from this cell.
     * INTERNAL ONLY - should only be called during dungeon generation via DungeonHelper
     */
    clearCell(): Cell {
        this.tag = "";
        this.objects.clear();
        this.spritePaths = "";
        return this;
    }

    /**
     * Adds a GameObject to this cell
     * @param {GameObject} gameObject - The GameObject to add
     */
    setObject(gameObject: GameObject) {
        this.objects.set(gameObject.id, gameObject);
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
    }

    /**
     * Sets all objects in this cell (replaces entire collection)
     * @param {any} value - MapSchema of GameObjects to set
     */
    setValue(value: any): void {
        this.objects = value;
        /* how do we use this?a*/
        // this.setDirty();
    }
}



/**
 * Graph - 2D grid-based toroidal map system using getter/setter for 2D array simulation.
 * Coordinates wrap at boundaries (toroidal topology).
 * Extends Colyseus Schema for networked synchronization.
 * Stores Cells in a flat array with toroidal coordinate wrapping.
 */
export class Graph extends Schema {
    @type("number") width: number;
    @type("number") height: number;
    @type([Cell]) tiles: ArraySchema<Cell> = new ArraySchema<Cell>();
    /**
     * Creates a new Graph with fixed dimensions
     * @param {number} width - Width of the graph
     * @param {number} height - Height of the graph
     */
    constructor(width: number, height: number) {
        super();
        this.width = width;
        this.height = height;
        this.initializeGrid();
    }

    /**
     * Initializes the grid with Cell instances at each coordinate
     * @private
     */
    private initializeGrid(): void {
        this.tiles.clear();
        for (let y = 0; y < this.height; y++) {
            for (let x = 0; x < this.width; x++) {
                this.tiles.push(new Cell(x, y));
            }
        }
    }

    getFreeCell():Cell {
        return this.pickCell({tag:'floor'});
    }

    /**
     * Fills a rectangular region with a cell type
     * Coordinates wrap toroidally at boundaries
     * @param {number} x - Starting X coordinate
     * @param {number} y - Starting Y coordinate
     * @param {number} width - Width of the rectangle
     * @param {number} height - Height of the rectangle
     * @param {Cell} cell - Cell to fill with (references are shared)
     */
    fillRect(x: number, y: number, width: number, height: number, cell: Cell): void {
        for (let ix = x; ix < x + width; ix++) {
            for (let iy = y; iy < y + height; iy++) {
                this.set(ix, iy, cell);
            }
        }
    }

    findCells(search: any): Cell[] {
        const allCells = Array.from(this.tiles);
        
        if (!search) return allCells;
        
        // If search is a function, use it as a predicate
        if (typeof search === 'function') {
            return _.filter(allCells, search);
        }
        
        // If search is an object, use _.where for property matching
        if (typeof search === 'object') {
            return _.filter(allCells, cell => _.isMatch(cell as any, search));
        }
        
        return allCells;
    }

    pickCell(search: any):Cell {
        return new Random().pick(this.findCells(search));
    }

    /**
     * Checks if a cell matches the search criteria
     * @private
     * @param {Cell} cell - The cell to check
     * @param {any} search - Search criteria object
     * @returns {boolean} True if cell matches search criteria
     */
    private matchesSearch(cell: Cell, search: any): boolean {
        if (!search) return true;
        
        // If search is a function, use it as a predicate
        if (typeof search === 'function') {
            return search(cell);
        }
        
        // If search is an object, check all properties
        if (typeof search === 'object') {
            return _.isMatch(cell as any, search);
        }
        
        return true;
    }

    /**
     * Gets the width of the graph
     * @returns {number} Width in tiles
     */
    getWidth(): number {
        return this.width;
    }

    /**
     * Gets the height of the graph
     * @returns {number} Height in tiles
     */
    getHeight(): number {
        return this.height;
    }

    /**
     * Normalizes coordinates to wrap around toroidally
     * @private
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     * @returns {[number, number]} Normalized [x, y] coordinates
     */
    private normalizeCoordinates(x: number, y: number): [number, number] {
        const wrappedX = ((x % this.width) + this.width) % this.width;
        const wrappedY = ((y % this.height) + this.height) % this.height;
        return [wrappedX, wrappedY];
    }

    /**
     * Gets the index for x,y coordinates in the flat array
     * Coordinates wrap toroidally at boundaries
     * @private
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     * @returns {number} Index in the cells array
     */
    private getIndex(x: number, y: number): number {
        const [wrappedX, wrappedY] = this.normalizeCoordinates(x, y);
        return wrappedY * this.width + wrappedX;
    }

    /**
     * Retrieves a Cell at the specified coordinates
     * Coordinates wrap toroidally at boundaries
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     * @returns {Cell} The Cell at the given coordinates
     */
    get(x: number, y: number): Cell {
        const index = this.getIndex(x, y);
        return this.tiles[index];
    }

    /**
     * Sets a Cell at the specified coordinates
     * Coordinates wrap toroidally at boundaries
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     * @param {Cell} cell - The Cell to place
     */
    set(x: number, y: number, cell: Cell): void {
        const [wrappedX, wrappedY] = this.normalizeCoordinates(x, y);
        const index = this.getIndex(wrappedX, wrappedY);
        cell.x = wrappedX;
        cell.y = wrappedY;
        this.tiles[index] = cell;
    }

    /**
     * String representation of the Graph
     * @returns {string} Formatted graph dimensions
     */
    toString(): string {
        return `Graph(${this.width}x${this.height})`;
    }

    /**
     * Creates a viewport from mainGraph centered on player position and copies to viewGraph.
     * Operates on a toroidal map - coordinates wrap at boundaries.
     * Resolves GameObjects to sprites using SpriteDB lookup patterns.
     * Creates shallow copies of Cells - modifications to shared data propagate across views.
     *
     * @static
     * @param {Graph} mainGraph - Source graph (world map) - operates toroidally
     * @param {Graph} viewGraph - Destination graph (viewport)
     * @param {number} playerX - Player's X coordinate (viewport center)
     * @param {number} playerY - Player's Y coordinate (viewport center)
     */
    static createView(mainGraph: Graph, viewGraph: Graph, playerX: number, playerY: number): void {
        const viewWidth = viewGraph.getWidth();
        const viewHeight = viewGraph.getHeight();

        // Calculate viewport boundaries centered on player
        const halfWidth = Math.floor(viewWidth / 2);
        const halfHeight = Math.floor(viewHeight / 2);

        const startX = playerX - halfWidth;
        const startY = playerY - halfHeight;

        // Copy cells from mainGraph to viewGraph with toroidal wrapping
        for (let vx = 0; vx < viewWidth; vx++) {
            for (let vy = 0; vy < viewHeight; vy++) {
                const mx = startX + vx;
                const my = startY + vy;
                const cell = mainGraph.get(mx, my);
                viewGraph.set(vx, vy, cell);
            }
        }
    }
}
