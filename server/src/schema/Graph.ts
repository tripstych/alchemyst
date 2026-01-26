import md5 from 'md5';
import { Cell } from "./Cell";
import { Random } from 'random-js';
import { Position } from "./Position";
export { GameObject } from "./GameObject";
import _, { isNumber, uniqueId } from 'lodash';
import { type, Schema, MapSchema, ArraySchema } from "@colyseus/schema";
import { EntityObject } from './EntityObject';
import { EntityService } from '../services/EntityService';



/**
 * Graph - 2D grid-based toroidal map system using getter/setter for 2D array simulation.
 * Coordinates wrap at boundaries (toroidal topology).
 * Extends Colyseus Schema for networked synchronization.
 * Stores Cells in a flat array with toroidal coordinate wrapping.
 */
export class Graph extends Schema {
    id: string;
    static graphs:MapSchema<Graph> = new MapSchema<Graph>();
    @type("number") width: number;
    @type("number") height: number;
    @type([Cell]) tiles: ArraySchema<Cell> = new ArraySchema<Cell>();
    /**
     * Creates a new Graph with fixed dimensions
     * @param {number} width - Width of the graph
     * @param {number} height - Height of the graph
     */
    constructor(width: number, height: number, id?:string) {
        super();
        this.id = id || md5(uniqueId());
        this.width = width;
        this.height = height;
        this.initializeGrid();
        Graph.graphs.set(this.id,this);
    }

    static getGraph(id:string):Graph {
        return Graph.graphs.get(id);
    }

    static setGraph(id:string,graph:Graph):void {
        Graph.graphs.set(id,graph);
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
     * @returns {number} Width in cells
     */
    getWidth(): number {
        return this.width;
    }

    /**
     * Gets the height of the graph
     * @returns {number} Height in cells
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

  manhattan(x1: number, y1: number, x2: number, y2: number): number {
    return Graph.Manhattan(x1,y1,x2,y2);
  }
  static Manhattan(x1: number, y1: number, x2: number, y2: number): number {
    return Math.abs(x1 - x2) + Math.abs(y1 - y2);
  }

  /**
   * Euclidean distance heuristic
   */
  euclidean(x1: number, y1: number, x2: number, y2: number): number {
    return Graph.Euclidean(x1,y1,x2,y2);
  }
  static Euclidean(x1: number, y1: number, x2: number, y2: number): number {
    const dx = x1 - x2;
    const dy = y1 - y2;
    return Math.sqrt(dx * dx + dy * dy);
  }


    /**
     * String representation of the Graph
     * @returns {string} Formatted graph dimensions
     */
    toString(): string {
        return `Graph(${this.width}x${this.height})`;
    }


    // argument-less via registeries
    static createPlayerView() {
        const graph = Graph.getGraph('mainMap')
        const viewGraph = Graph.getGraph('viewMap')
        const player = EntityService.getPlayer()
        Graph.createView(graph, viewGraph, player);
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
     * @param {number} player - Player's X coordinate (viewport center)
     */
    static createView(mainGraph: Graph, viewGraph: Graph, player:EntityObject): void {
        const playerX = player.x;
        const playerY = player.y;
        const viewWidth = viewGraph.getWidth();
        const viewHeight = viewGraph.getHeight();
        const mainWidth = mainGraph.getWidth();
        const mainHeight = mainGraph.getHeight();

        // Calculate viewport boundaries centered on player
        const halfWidth = Math.floor(viewWidth / 2);
        const halfHeight = Math.floor(viewHeight / 2);

        const startX = playerX - halfWidth;
        const startY = playerY - halfHeight;

        // Copy cells from mainGraph to viewGraph
        for (let vx = 0; vx < viewWidth; vx++) {
            for (let vy = 0; vy < viewHeight; vy++) {
                const mx = startX + vx;
                const my = startY + vy;
                const index = vy * viewWidth + vx;
                const source = mainGraph.get(mx, my);
                const cell = viewGraph.get(vx, vy);

                // Update cell properties from source with proper serialization tracking
                cell.tag = source.tag;
                cell.movement_cost = source.movement_cost;
                cell.spritePaths = source.spritePaths || "";
                cell.objectInfo = source.objectInfo || "";
            }
        }
    }
}
