import { CONFIG } from "../../../shared/Config";
import { Schema, type, ArraySchema } from "@colyseus/schema";
import { Random } from "random-js";

export class Tile extends Schema {
  x: number;
  y: number;
  tile_tokens: string[] = ["wall"];
  tile_ids: string[] = [];
  serCost: number = 0;

  private _movementCost: number = -1;
  // -1 is the 'unset' state;
  private originalCost: number = -1;

  constructor(x: number, y: number) {
    super();
    this.x = x;
    this.y = y;
  }

  set movementCost(cost: number) {
    if (this.originalCost == -1) {
      this.originalCost = cost;
    }
    this._movementCost = cost;
    this.serCost = cost;
  }

  get movementCost(): number {
    return this._movementCost;
  }

  getTileTypes() {
    return this.tokens;
  }

  // Helper methods for tile_ids string management

  // Add a tile_id to the array
  addTileId(tileId: string): boolean {
    if (!tileId || tileId.trim() === "") return false;

    // Check if this is a tile type that needs conversion
    const configValue = this.getTileConfigValue(tileId);
    const actualTileId = configValue ? configValue[0] : tileId; // Use first ID from config if it's a type

    if (!this.tile_ids.includes(actualTileId)) {
      this.tile_ids.push(actualTileId);
      return true;
    }
    return false;
  }

  // Remove a tile_id from the array
  removeTileId(tileId: string): boolean {
    if (!tileId || tileId.trim() === "") return false;

    // Check if this is a tile type that needs conversion
    const configValue = this.getTileConfigValue(tileId);
    if (configValue) {
      // This is a tile type - remove all matching IDs from this type
      let removed = false;
      for (const id of configValue) {
        const index = this.tile_ids.indexOf(id);
        if (index > -1) {
          this.tile_ids.splice(index, 1);
          removed = true;
        }
      }
      return removed;
    } else {
      // This is a direct tile ID
      const index = this.tile_ids.indexOf(tileId);
      if (index > -1) {
        this.tile_ids.splice(index, 1);
        return true;
      }
    }
    return false;
  }

  // Helper function to look up CONFIG value for tile ID
  private getTileConfigValue(tileId: string): string[] | null {
    return CONFIG.tileMap[tileId as keyof typeof CONFIG.tileMap] || null;
  }

  // Resolve tile ID through config (returns single actual tile ID)
  resolveToActualTileId(tileId: string): string {
    const configValue = this.getTileConfigValue(tileId);
    if (configValue) {
      const rand = new Random();
      return rand.pick(configValue) as string;
    }
    return tileId;
  }

  // Get all tile IDs to process (returns array from config or single ID)
  getTileIdsToProcess(tileId: string): string[] {
    const configValue = this.getTileConfigValue(tileId);
    return configValue || [tileId];
  }

  // Set the tile_ids to a specific value (replaces entire array)
  setTileIds(tileIds: string | string[]): void {
    if (Array.isArray(tileIds)) {
      this.tile_ids = [...tileIds];
    } else if (tileIds && tileIds.trim() !== "") {
      this.tile_ids = [tileIds];
    } else {
      this.tile_ids = [];
    }
  }

  // check to see if this tile contains that tile ID, also check config equiv's
  hasTileId(tileId: string): boolean {
    const tileMap = CONFIG.tileMap[tileId as keyof typeof CONFIG.tileMap];
    let hasTileId = false;
    const tileIds = this.getTileIdArray();
    tileIds.forEach((value)=>{
      tileMap.forEach((mapID)=>{
        if (mapID===value) {
          hasTileId = true;
        }
      })
      if (value === tileId) {
        hasTileId = true;
      }
    });
    
    return hasTileId;


  }

  hasTileType(type: string): boolean {
    return this.tokens.includes(type);
  }

  
  // Get tile_ids as an array
  // Clear all tile_ids
  clearTileIds(): void {
    this.tile_ids = [];
  }

  // Get the count of tile_ids
  getTileIdCount(): number {
    return this.tile_ids.length;
  }

  // Get tile_ids as an array (now just returns the array)
  getTileIdArray(): string[] {
    return [...this.tile_ids];
  }

  getFirstTileId(): string {
    return this.tile_ids.length > 0 ? this.tile_ids[0] : "empty";
  }

  // Check if the tile has any tile_ids (not empty)
  hasAnyTileIds(): boolean {
    return this.tile_ids.length > 0;
  }

  // Tile type management methods
  addTileType(type: string): boolean {
    if (!type || type.trim() === "") return false;
    if (!this.tokens.includes(type)) {
      this.tokens.push(type);
      return true;
    }
    return false;
  }

  removeTileType(type: string): boolean {
    if (!type || type.trim() === "") return false;
    const index = this.tokens.indexOf(type);
    if (index > -1) {
      this.tokens.splice(index, 1);
      return true;
    }
    return false;
  }

  setCost(cost:number) {
    this._movementCost = cost;
  }

  resetCost() {
    this._movementCost = this.originalCost;
  }
}

export class TileGrid extends Schema {
  @type([Tile]) tiles: ArraySchema<Tile> = new ArraySchema<Tile>();

  private _width: number = 0;
  private _height: number = 0;

  constructor(width: number, height: number) {
    super();
    this._width = width;
    this._height = height;
    this.initializeGrid();
  }

  private initializeGrid(): void {
    this.tiles.clear();
    for (let y = 0; y < this._height; y++) {
      for (let x = 0; x < this._width; x++) {
        this.tiles.push(new Tile(x, y));
      }
    }
  }


  /* WARNING DO NOT USE EXCEPT IN GENERATORS -> DESTRUCTION OF TILE TYPE / Tile.type */
  setTileIdByType(x: number, y: number, type: string): boolean {
    const tile = this.getTile(x, y);
    tile.tokens = [type];
    if (tile) {
      tile.tile_ids = [];
      const actualTileId = tile.resolveToActualTileId(type);
      tile.tile_ids.push(actualTileId);
      return true;
    }
    return false;
  }

  /* DO NOT TOUCH! */
  setTileType(x: number, y: number, type: string) {
    const tile = this.getTile(x, y);
    tile.addTileType(type);
  }

  get width(): number {
    return this._width;
  }

  get height(): number {
    return this._height;
  }

  private getIndex(x: number, y: number): number {
    // Toroidal wrapping: coordinates wrap around edges
    const wrappedX = ((x % this._width) + this._width) % this._width;
    const wrappedY = ((y % this._height) + this._height) % this._height;
    return wrappedY * this._width + wrappedX;
  }

  getTile(x: number, y: number): Tile {
    const index = this.getIndex(x, y);
    return this.tiles[index];
  }

  getRegion(x1: number, y1: number, x2: number, y2: number): Tile[] {
    const region: Tile[] = [];

    // Calculate the number of tiles in each dimension
    const countX = Math.abs(x2 - x1) + 1;
    const countY = Math.abs(y2 - y1) + 1;

    // Start from the minimum coordinate in each dimension
    const startX = Math.min(x1, x2);
    const startY = Math.min(y1, y2);

    // Iterate through the region, letting getTile handle toroidal wrapping
    for (let i = 0; i < countY; i++) {
      for (let j = 0; j < countX; j++) {
        const x = startX + j;
        const y = startY + i;
        const tile = this.getTile(x, y);
        region.push(tile);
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
      
      // No bounds checking needed as we are using toroidal coordinates
      const targetTile = toMap.getTile(targetX, targetY);
      if (targetTile) {
        // Copy tile properties
        targetTile.tokens = [...tile.tokens];
        targetTile.tile_ids = [...tile.tile_ids];
        targetTile.movementCost = tile.movementCost;
      }

    });
  }

  static copyView(fromMap: TileGrid, toMap: TileGrid, centerX: number, centerY: number): void {
    const halfWidth = Math.floor(toMap.width / 2);
    const halfHeight = Math.floor(toMap.height / 2);
    const startX = centerX - halfWidth;
    const startY = centerY - halfHeight;
    
    // For even dimensions, adjust start to center properly
    const adjustedStartX = startX;
    const adjustedStartY = startY;
    
    const endX = adjustedStartX + toMap.width - 1;
    const endY = adjustedStartY + toMap.height - 1;

    TileGrid.copyRegion(fromMap, toMap, 0, 0, adjustedStartX, adjustedStartY, endX, endY);
  }

  setTile(x: number, y: number, tile: Tile): boolean {
    const index = this.getIndex(x, y);
    tile.x = x;
    tile.y = y;
    this.tiles[index] = tile;
    return true;
  }

  setTileIds(x: number, y: number, tileIds: string | string[]): boolean {
    const tile = this.getTile(x, y);
    tile.setTileIds(tileIds);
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
  addObjectId(x: number, y: number, objectId: string): boolean {
    const tile = this.getTile(x, y);
    return tile.addTileId(objectId);
  }

  /**
   * Remove an object_id from a tile
   */
  removeObjectId(x: number, y: number, objectId: string): boolean {
    const tile = this.getTile(x, y);
    return tile.removeTileId(objectId);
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

  setTileId(x: number, y: number, tileId: string): boolean {
    return this.addTileId(x, y, tileId);
  }

  addTileId(x: number, y: number, tileId: string): boolean {
    const tile = this.getTile(x, y);
    const actualTileId = tile.resolveToActualTileId(tileId);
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

  removeTileType(x: number, y: number, type: string): boolean {
    const tile = this.getTile(x, y);
    return tile.removeTileType(type);
  }

  addTileType(x: number, y: number, type: string): boolean {
    const tile = this.getTile(x, y);
    return tile.addTileType(type);
  }

  hasTileId(x: number, y: number, tileId: string): boolean {
    const tile = this.getTile(x, y);
    const result = tile.hasTileId(tileId);
    if (tileId === "player" || tileId === "enemy") {
      console.log(`Checking hasTileId(${x},${y}) for ${tileId}: tile_ids="${tile.tile_ids}", result=${result}`);
    }
    return result;
  }

  hasTileType(x: number, y: number, type: string): boolean {
    const tile = this.getTile(x, y);
    return tile.hasTileType(type);
  }

  getRow(y: number): Tile[] {
    const row: Tile[] = [];
    for (let x = 0; x < this._width; x++) {
      const tile = this.getTile(x, y);
      row.push(tile);
    }
    return row;
  }

  getColumn(x: number): Tile[] {
    const column: Tile[] = [];
    for (let y = 0; y < this._height; y++) {
      const tile = this.getTile(x, y);
      column.push(tile);
    }
    return column;
  }

  resize(newWidth: number, newHeight: number): void {
    const newTiles: Tile[] = [];

    for (let y = 0; y < newHeight; y++) {
      for (let x = 0; x < newWidth; x++) {
        if (x < this._width && y < this._height) {
          const existingTile = this.getTile(x, y);
          newTiles.push(existingTile);
        } else {
          newTiles.push(new Tile(x, y));
        }
      }
    }

    this._width = newWidth;
    this._height = newHeight;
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
    const maxX = Math.min(this._width - 1, Math.max(startX, endX));
    const minY = Math.max(0, Math.min(startY, endY));
    const maxY = Math.min(this._height - 1, Math.max(startY, endY));

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const tile = this.getTile(x, y);
        if (tile) result.push(tile);
      }
    }
    return result;
  }

  getByTilesType(tileType: string): Tile[] {
    const result: Tile[] = [];
    for (const tile of this.tiles) {
      if (tile.hasTileType(tileType)) {
        result.push(tile);
      }
    }
    return result;
  }

  renderConsole(): void {
    console.log("=== MAP RENDER ===");
    for (let y = 0; y < this._height; y++) {
      let row = "";
      for (let x = 0; x < this._width; x++) {
        const tile = this.getTile(x, y);
        if (tile.hasTileType("wall")) {
          row += "▓";
        } else if (tile.hasTileType("player")) {
          row += "‍╳";
        } else if (tile.hasTileType("enemy")) {
          row += "╬";
        } else if (tile.hasTileType("entity")) {
          row += "▞";
        } else if (tile.hasTileType("floor")) {
          row += " ";
        } else {
          row += "?";
        }
      }
      console.log(row);
    }
    console.log("==================");
  }
}