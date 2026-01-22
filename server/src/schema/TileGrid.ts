import { GameConfig } from "../config/GameConfig";

import { Schema, type, ArraySchema, MapSchema } from "@colyseus/schema";
import { Random } from "../services/Random";
import { GameObject } from "./GameObject";
import { Sprites } from "../services/Sprites";
import { isNumber } from "lodash";


export class Tile extends Schema {
  @type("number") x: number;
  @type("number") y: number;
  @type("number") movement_cost: number = 0;
  @type(["string"]) tile_tokens: string[] = ["wall"];
  @type(["string"]) tile_ids: string[] = [];
  @type({ map: "string" }) tags: MapSchema<string> = new MapSchema<string>();

  // Private Set for object_ids (not serialized)
  private object_ids_set: Set<string> = new Set();

  // -1 is the 'unset' state;
  sprites: any;

  constructor(x: number, y: number) {
    super();
    this.x = x;
    this.y = y;
    new Sprites();
  }

  set movementCost(cost: number) {
    this.movement_cost = cost;
  }

  get movementCost(): number {
    return this.movement_cost;
  }

  clearTile() {
    this.tile_tokens = [];
    this.tile_ids = [];
  }

  /**
   * Swap all content (tokens, tile_ids, objects) with another tile
   * Useful for moving entities - swap the source and target tiles
   * Forces Colyseus schema synchronization after swap
   */
  swapWith(otherTile: Tile): Tile {
    // Swap tokens
    [this.tile_tokens, otherTile.tile_tokens] = [otherTile.tile_tokens, this.tile_tokens];
    // Swap tile_ids
    [this.tile_ids, otherTile.tile_ids] = [otherTile.tile_ids, this.tile_ids];
    // Swap object_ids_set
    [this.object_ids_set, otherTile.object_ids_set] = [otherTile.object_ids_set, this.object_ids_set];

    [this.tags, otherTile.tags] = [otherTile.tags, this.tags];

    // Force Colyseus schema synchronization by reassigning arrays
    otherTile.tile_ids = [...otherTile.tile_ids];
    return this;
  }

  getTileTokens() {
    return this.tile_tokens;
  }

  /* Add's an _Object by Id to the tile - 
  ALSO [possibly] do a 'magic' (object.alias -> sprite.id match) 
  set the GameObject.tile_id so we can remove it later */

  addObjectId(objectId:string):Tile {
    // let found = false;
    const gameObj = GameObject.getObjectById(objectId);
    this.tags.set(gameObj.id,gameObj.tag);
    if (this.tags) {console.log(`Tile.addObjectId this.tags='${this.tags}'`);}
    this.object_ids_set.add(objectId)
    // gameObj.tile_id = this.tile_ids[this.tile_ids.length-1];
    // Trigger schema sync
    this.tags;
    return this;
  }

  /* remove object id from the tile */
  removeObjectId(objectId:string): Tile {
    this.object_ids_set.delete(objectId);
    const gameObject = GameObject.getObjectById(objectId);
    this.tags.delete(gameObject.id);
    // if (gameObject.tile_id) { this.removeTileId(gameObject.tile_id); }
    return this;
  }

  getObjectIds() {
    return this.object_ids_set;
  }
  
  hasObjectId(objectId:string) {
    return this.object_ids_set.has(objectId);
  }

  // Add a tile_id to the array
  addTileId(tileId: string): Tile {
    if (!tileId || tileId.trim() === "") return this;

    // this lets us use 'shorthand' in our code to look up 'ugly' tile_id's 
    const spriteValue = this.getSpritesData(tileId);
    const actualTileId = spriteValue ? spriteValue[0] : tileId; // Use first ID from config if it's a type

    if (!this.tile_ids.includes(actualTileId)) {
      this.tile_ids.push(actualTileId);
    }
    return this;
  }

  // Remove a tile_id from the array
  removeTileId(tileId: string): Tile {
    if (!tileId || tileId.trim() === "") return this;

    const index = this.tile_ids.indexOf(tileId);
    if (index >= 0) {
      this.tile_ids.splice(index, 1);
      return this;
    }
    
    return this;
  }

  getTileIds() {
    return this.tile_ids;
  }

  // Helper function to look up sprite value for tile ID
  private getSpritesData(tileId: string): string[] | null {
    return Sprites.data[tileId];
    // return CONFIG.tileMap[tileId as keyof typeof CONFIG.tileMap] || null;
  }

  // Resolve tile ID through config (returns single actual tile ID)
  lookupSpriteValues(tileId: string): string[] {
    return this.getSpritesData(tileId);
  }

  getTileIdByToken(tileId: string, _index?:number): string {
    const spriteValue = this.getSpritesData(tileId);
    if (Array.isArray(spriteValue)) {
      if (isNumber(_index)) {
        return spriteValue[_index];
      }
      return new Random().pick(spriteValue);
    }
    return spriteValue;
  }

  // Get all tile IDs to process (returns array from config or single ID)
  getTileIdsToProcess(tileId: string): string[] {
    const spriteValue = this.getSpritesData(tileId);
    return spriteValue || [tileId];
  }

  // check to see if this tile contains that tile ID, also check config equiv's
  hasTileId(tileId: string): boolean {
    return this.tile_ids.includes(tileId);
  }

  hasTileToken(type: string): boolean {
    return this.tile_tokens.includes(type);
  }
  
  // Get tile_ids as an array (now just returns the array)
  getTileIdArray(): string[] {
    return [...this.tile_ids];
  }

  getFirstTileId(): string {
    const iterator = this.tile_ids.values();
    const first = iterator.next();
    return first.value ? first.value : "empty";
  }

  // Check if the tile has any tile_ids (not empty)
  hasAnyTileIds(): boolean {
    return this.tile_ids.length > 0;
  }

  addTileToken(token: string): Tile {
    this.tile_tokens.push(token);
    this.tile_ids.push(this.getTileIdByToken(token));
    return this;
  }

  /* this isn't being used ANYWHERE */
  removeTileToken(type: string): Tile {
    const index = this.tile_tokens.indexOf(type);
    if (index > -1) {
      this.tile_tokens.splice(index, 1);
      const spriteIds = this.getSpritesData(type) || [type];
      for (const id of spriteIds) {
        const idIndex = this.tile_ids.indexOf(id);
        if (idIndex > -1) {
          this.tile_ids.splice(idIndex, 1);
        }
      }
    }
    return this;
  }

  setCost(cost:number): Tile {
    this._movementCost = cost;
    return this;
  }

  resetCost(): Tile {
    this._movementCost = this.originalCost;
    return this;
  }
}
import md5 from 'md5';
export class TileGrid extends Schema {
  @type([Tile]) tiles: ArraySchema<Tile> = new ArraySchema<Tile>();
  @type("number") width: number = 0;
  @type("number") height: number = 0;

  private id: string;
  private static _registry:MapSchema<TileGrid> = new MapSchema<TileGrid>;

  constructor(width: number, height: number) {
    super();
    this.id = md5(new Date().toString());
    this.width = width;
    this.height = height;
    this.initializeGrid();
    TileGrid._registry.set(this.id,this);
  }

  getId() {
    return this.id;
  }
  getRegistry(id:string) {
    return TileGrid._registry.get(id);
  }

  private initializeGrid(): void {
    this.tiles.clear();
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        this.tiles.push(new Tile(x, y));
      }
    }
  }


  setTileIdByToken(x: number, y: number, type: string): boolean {
    const tile = this.getTile(x, y);
    tile.tile_tokens = [type];
    if (tile) {
      tile.tile_ids = [];
      const actualTileId = tile.getTileIdByToken(type);
      tile.tile_ids.push(actualTileId);
      return true;
    }
    return false;
  }

  setTileToken(x: number, y: number, type: string) {
    const tile = this.getTile(x, y);
    tile.addTileToken(type);
  }


  // get width(): number {
  //   return this._width;
  // }

  // get height(): number {
  //   return this._height;
  // }

  private getIndex(x: number, y: number): number {
    // Toroidal wrapping: coordinates wrap around edges
    const wrappedX = ((x % this.width) + this.width) % this.width;
    const wrappedY = ((y % this.height) + this.height) % this.height;
    return wrappedY * this.width + wrappedX;
  }

  getTile(x: number, y: number): Tile {
    const index = this.getIndex(x, y);
    return this.tiles[index];
  }

  neighbourIncludes(x: number, y: number, tileToken: string) {
    const m = [[-1,-1],[0,-1],[1,0],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
    for (const p of m) {
      const tile = this.getTile(x+p[0],y+p[1]);
      if (tile.getTileTokens().includes(tileToken)) {
        return true;
      }
    }
    return false;
  }

  getRegion(x1: number, y1: number, x2: number, y2: number): Tile[] {
    const region: Tile[] = [];
    const minX = Math.max(0, Math.min(x1, x2));
    const maxX = Math.min(this.width - 1, Math.max(x1, x2));
    const minY = Math.max(0, Math.min(y1, y2));
    const maxY = Math.min(this.height - 1, Math.max(y1, y2));

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const tile = this.getTile(x, y);
        if (tile) {
          region.push(tile);
        }
      }
    }
    return region;
  }

  static copyRegion(fromMap: TileGrid, toMap: TileGrid, destX: number, destY: number, x1?: number, y1?: number, x2?: number, y2?: number): void {
    const sourceX1 = x1 ?? 0;
    const sourceY1 = y1 ?? 0;
    const sourceX2 = x2 ?? fromMap.width - 1;
    const sourceY2 = y2 ?? fromMap.height - 1;

    const region = fromMap.getRegion(sourceX1, sourceY1, sourceX2, sourceY2);
    
    region.forEach(tile => {
      const relativeX = tile.x - sourceX1;
      const relativeY = tile.y - sourceY1;
      const targetX = destX + relativeX;
      const targetY = destY + relativeY;
      
      // if (targetX >= 0 && targetX < toMap.width && targetY >= 0 && targetY < toMap.height) {
      //Toroidal means no boundary check
        const targetTile = toMap.getTile(targetX, targetY);
        if (targetTile) {
          // Copy tile properties
          targetTile.tile_tokens = [...tile.tile_tokens];
          targetTile.tile_ids = tile.tile_ids;
          targetTile.tags = tile.tags;
          targetTile.movementCost = tile.movementCost;
        }
      // }
    });
  }

  static copyView(fromMap: TileGrid, toMap: TileGrid, centerX: number, centerY: number): void {
    const halfWidth = Math.floor(toMap.width / 2);
    const halfHeight = Math.floor(toMap.height / 2);
    const startX = centerX - halfWidth;
    const startY = centerY - halfHeight;

    // Iterate through destination grid with toroidal wrapping
    for (let destY = 0; destY < toMap.height; destY++) {
      for (let destX = 0; destX < toMap.width; destX++) {
        // Calculate source coordinates - getTile handles toroidal wrapping
        const sourceX = startX + destX;
        const sourceY = startY + destY;

        const sourceTile = fromMap.getTile(sourceX, sourceY);
        const destTile = toMap.getTile(destX, destY);

        if (sourceTile && destTile) {
          destTile.tile_tokens = [...sourceTile.tile_tokens];
          destTile.tile_ids = [...sourceTile.tile_ids];
          destTile.tags = sourceTile.tags;
          destTile.movementCost = sourceTile.movementCost;
          // Trigger schema sync
          destTile.tags;
        }
      }
    }
  }

  setTile(x: number, y: number, tile: Tile): boolean {
    const index = this.getIndex(x, y);
    tile.x = x;
    tile.y = y;
    this.tiles[index] = tile;
    return true;
  }

  resetTileCost(x: number, y: number) {
    const tile = this.getTile(x, y);
    tile.resetCost();
  }

  setTileCost(x: number, y: number, movementCost: number) {
    const tile = this.getTile(x, y);
    tile.movementCost = movementCost;
  }

  // ==================== OBJECT_ID MANAGEMENT ====================

  /**
   * Add an object_id to a tile
   */
  addObjectId(x: number, y: number, objectId: string): Tile {
    const tile = this.getTile(x, y);
    tile.addObjectId(objectId);
    return tile;
  }

  /**
   * Remove an object_id from a tile
   */
  removeObjectId(x: number, y: number, objectId: string): Tile {
    const tile = this.getTile(x, y);
    tile.removeObjectId(objectId);
    return tile;
  }

  /**
   * Check if a tile contains a specific object_id
   */
  hasObjectId(x: number, y: number, objectId: string): boolean {
    const tile = this.getTile(x, y);
    return tile.tile_ids.includes(objectId);
  }

  /**
   * Get all object_ids on a tile
   */
  getObjectIds(x: number, y: number): string[] {
    const tile = this.getTile(x, y);
    if (!tile) {
      console.error("Missing tile!");
      console.trace();
      return [''];
    }
    return [...tile.tile_ids];
  }

  /**
   * Find tile coordinates by object_id
   */
  findTileByObjectId(objectId: string): { x: number; y: number } | null {
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (this.hasObjectId(x, y, objectId)) {
          return { x, y };
        }
      }
    }
    return null;
  }

  setTileId(x: number, y: number, tileId: string): Tile {
    return this.addTileId(x, y, tileId);
  }

  addTileId(x: number, y: number, tileId: string): Tile {
    const tile = this.getTile(x, y);
    const actualTileId = tile.getTileIdByToken(tileId);
    return tile.addTileId(actualTileId);
  }

  removeTileId(x: number, y: number, tileId: string): boolean {
    const tile = this.getTile(x, y);
    const idsToRemove = tile.getTileIdsToProcess(tileId);
    let removed = false;
    for (const id of idsToRemove) {
      if (tile.removeTileId(id)) {
        removed = true;
      }
    }
    return removed;
  }

  removeTileToken(x: number, y: number, type: string): Tile {
    const tile = this.getTile(x, y);
    tile.removeTileToken(type);
    return tile;
  }

  addTileToken(x: number, y: number, type: string): Tile {
    const tile = this.getTile(x, y);
    tile.addTileToken(type);
    return tile;
  }

  hasTileId(x: number, y: number, tileId: string): boolean {
    const tile = this.getTile(x, y);
    const result = tile.hasTileId(tileId);
    if (tileId === "player" || tileId === "enemy") {
      console.log(`Checking hasTileId(${x},${y}) for ${tileId}: tile_ids="${tile.tile_ids}", result=${result}`);
    }
    return result;
  }

  hasTileToken(x: number, y: number, type: string): boolean {
    const tile = this.getTile(x, y);
    return tile.hasTileToken(type);
  }

  getRow(y: number): Tile[] {
    const row: Tile[] = [];
    for (let x = 0; x < this.width; x++) {
      const tile = this.getTile(x, y);
      row.push(tile);
    }
    return row;
  }

  getColumn(x: number): Tile[] {
    const column: Tile[] = [];
    for (let y = 0; y < this.height; y++) {
      const tile = this.getTile(x, y);
      column.push(tile);
    }
    return column;
  }

  resize(newWidth: number, newHeight: number): void {
    const newTiles: Tile[] = [];

    for (let y = 0; y < newHeight; y++) {
      for (let x = 0; x < newWidth; x++) {
        if (x < this.width && y < this.height) {
          const existingTile = this.getTile(x, y);
          newTiles.push(existingTile);
        } else {
          newTiles.push(new Tile(x, y));
        }
      }
    }

    this.width = newWidth;
    this.height = newHeight;
    this.tiles.clear();
    newTiles.forEach(tile => this.tiles.push(tile));
  }

  clear(): void {
    this.tiles.forEach(tile => {
      tile.tile_ids = [];
    });
  }

  getTilesInRange(startX: number, startY: number, endX: number, endY: number): Tile[] {
    const result: Tile[] = [];
    const minX = Math.max(0, Math.min(startX, endX));
    const maxX = Math.min(this.width - 1, Math.max(startX, endX));
    const minY = Math.max(0, Math.min(startY, endY));
    const maxY = Math.min(this.height - 1, Math.max(startY, endY));

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const tile = this.getTile(x, y);
        if (tile) result.push(tile);
      }
    }
    return result;
  }

  getTilesWithToken(tileToken: string): Tile[] {
    const result: Tile[] = [];
    for (const tile of this.tiles) {
      if (tile.hasTileToken(tileToken)) {
        result.push(tile);
      }
    }
    return result;
  }

  getFreeTile():Tile {
    return new Random().pick(this.getTilesWithToken('floor'));
  }

  static render(grid: TileGrid) {
    console.log("----------📷📷📷📷📷📷-------------");   
    let rows = "";
    const w = grid.width;
    const h = grid.height;
    for (let y = 0; y < h; y++) {
      let row = "";
      for (let x = 0; x < w; x++) {
        const tile = grid.getTile(x, y);
        let char="";
        // if (tile.tags.includes('corridor')) { char = "="; } 
        if (tile.hasTileToken("wall")) {
          char = '🧱';
        } else if (tile.hasTileToken("floor")) {
          char = '⬛';
        } else if (tile.hasTileToken("player")) {
          char = '🚶';
        } else if (tile.hasTileToken("enemy")) {
          char = '👹';
        } else if (tile.hasTileToken("ally")) {
          char = '😁';
        } else {
          char = '❓';
        }
        row+=char;
      }
      rows+=row+"\n";
    }
    return rows;
  }

  renderConsole(): void {
    console.log(TileGrid.render(this));
  }
}
