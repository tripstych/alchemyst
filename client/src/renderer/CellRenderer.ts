import { Container, Sprite, Texture, Rectangle } from 'pixi.js';
import type { Tile as Cell, TexturePackData } from '../types';
import { CONFIG } from '../config/constants';
import { logger } from '../utils/logger';

export class CellRenderer {
  private container: Container;
  private texturePackData: TexturePackData;
  private baseTexture: Texture;
  private cellSprites: Map<string, Sprite> = new Map();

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
    console.log(cell.tile_ids);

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
        sprite.x = cell.x * CONFIG.cellSize;
        sprite.y = cell.y * CONFIG.cellSize;

        if ( tints.hasOwnProperty(cell.tags) ) {
          // sprite.tint = tints[tile.tags];
        }


        this.container.addChild(sprite);
        
        // Store sprites as an array per tile position for layering
        const key = `${cell.x},${cell.y}`;
        if (!this.cellSprites.has(key)) {
          this.cellSprites.set(key, sprite);
        } else {
          // For multiple sprites, we could store as array or just let them layer
          // For now, just add to container - they'll layer in order of tile_ids
        }
      } catch (error) {
        logger.error(`Failed to create sprite for cell ${cellId}:`, error);
      }
    }
  }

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
    const existingSprite = this.cellSprites.get(`${tile.x},${tile.y}`);
    if (existingSprite) {
      this.container.removeChild(existingSprite);
      this.cellSprites.delete(`${tile.x},${tile.y}`);
    }

    // Render new tile
    this.renderTile(tile);
  }

  clearTiles(): void {
    this.container.removeChildren();
    this.cellSprites.clear();
  }

  getCellCount(): number {
    return this.cellSprites.size;
  }
}
