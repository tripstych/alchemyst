import { Container, Sprite, Texture, Rectangle, Graphics } from 'pixi.js';
import type { Tile as Cell, TexturePackData } from '../types';
import { CONFIG } from '../config/constants';
import { logger } from '../utils/logger';

export class CellRenderer {
  private container: Container;
  private texturePackData: TexturePackData;
  private baseTexture: Texture;
  private cellNodes: Map<string, Container> = new Map();

  constructor(container: Container, texturePackData: TexturePackData, baseTexture: Texture) {
    this.container = container;
    this.texturePackData = texturePackData;
    this.baseTexture = baseTexture;
  }

  renderTiles(tiles: Cell[]): void {
    // Clear existing sprites
    this.clearTiles();

    for (const cell of tiles) {
      this.renderTile(cell);
    }
  }

  private renderTile(cell: Cell): void {

    const tints = {
      'ally': '#00ff00',
      'tactical': '#fff000',
      'enemy': '#800000',
      'engaged': '#ff0000',
    }


    if (!cell.tile_ids || cell.tile_ids.length === 0) {
      logger.debug(`No tile_ids for tile at (${cell.x}, ${cell.y})`);
      return;
    }

    const key = `${cell.x},${cell.y}`;
    const cellContainer = new Container();
    cellContainer.x = cell.x * CONFIG.cellSize;
    cellContainer.y = cell.y * CONFIG.cellSize;

    // Render all tile_ids as layered sprites
    for (const cellId of cell.tile_ids) {
      const frameData = this.texturePackData.frames?.[cellId];
      // if (tile.tags) {console.log(tile.tags);}

      if (!frameData) {
        logger.warn(`Texture frame not found for tile ID: ${cellId}`);
        continue;
      }

      try {
        const sprite = this.createCellSprite(cellId, frameData);

        if ( tints.hasOwnProperty(cell.tags) ) {
          // sprite.tint = tints[tile.tags];
        }

        cellContainer.addChild(sprite);
      } catch (error) {
        logger.error(`Failed to create sprite for cell ${cellId}:`, error);
      }
    }

    this.renderEntityHpBar(cell, cellContainer);
    this.container.addChild(cellContainer);
    this.cellNodes.set(key, cellContainer);
  }

  private renderEntityHpBar(cell: Cell, cellContainer: Container): void {
    if (!cell.objectInfo) return;

    try {
      const decoded = JSON.parse(cell.objectInfo) as Record<string, any>;
      const objects = Object.values(decoded || {});
      const entity = objects.find((obj: any) => obj?.hit_points !== undefined);
      if (!entity) return;

      const hp = Number(entity.hit_points);
      const maxHp = Number(entity.max_hp);
      console.log(hp,maxHp);
      if (!Number.isFinite(hp) || !Number.isFinite(maxHp) || maxHp <= 0) return;

      const pct = Math.max(0, Math.min(1, hp / maxHp));
      const barHeight = 3;
      const barWidth = Math.max(0, Math.floor(CONFIG.cellSize * pct));

      const bar = new Graphics();
      bar.rect(0, 0, barWidth, barHeight).fill({ color: 0xff0000 });
      bar.x = 0;
      bar.y = -barHeight - 1;
      cellContainer.addChild(bar);
    } catch (error) {
      logger.debug('Failed to parse cell.objectInfo', error);
    }
  }

  i:number = 0;
  private createCellSprite(_tileId: string, frameData: any): Sprite {
    const sprite = new Sprite({
      texture: new Texture({
        source: this.baseTexture.source,
        frame: new Rectangle(
          frameData.frame.x,
          frameData.frame.y,
          frameData.frame.w,
          frameData.frame.h
        ),
      }),
    });

    sprite.width = CONFIG.cellSize;
    sprite.height = CONFIG.cellSize;
    
    // Set sprite properties for better rendering
    sprite.roundPixels = true;
    sprite.anchor.set(0, 0);


    return sprite;
  }

  updateTile(tile: Cell): void {
    // Remove existing sprite at this position
    const key = `${tile.x},${tile.y}`;
    const existingNode = this.cellNodes.get(key);
    if (existingNode) {
      this.container.removeChild(existingNode);
      this.cellNodes.delete(key);
    }

    // Render new tile
    this.renderTile(tile);
  }

  clearTiles(): void {
    this.container.removeChildren();
    this.cellNodes.clear();
  }

  getCellCount(): number {
    return this.cellNodes.size;
  }
}
