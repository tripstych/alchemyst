import { Container, Sprite, Texture, Rectangle } from 'pixi.js';
import type { Tile, TexturePackData } from '../types';
import { CONFIG } from '../config/constants';
import { logger } from '../utils/logger';

export class TileRenderer {
  private container: Container;
  private texturePackData: TexturePackData;
  private baseTexture: Texture;
  private tileSprites: Map<string, Sprite> = new Map();

  constructor(container: Container, texturePackData: TexturePackData, baseTexture: Texture) {
    this.container = container;
    this.texturePackData = texturePackData;
    this.baseTexture = baseTexture;
  }

  renderTiles(tiles: Tile[]): void {
    // Clear existing sprites
    this.clearTiles();

    for (const tile of tiles) {
      this.renderTile(tile);
    }
  }

  private renderTile(tile: Tile): void {

    const tints = {
      'ally': '#00ff00',
      'tactical': '#fff000',
      'enemy': '#800000',
      'engaged': '#ff0000',
    }


    if (!tile.tile_ids || tile.tile_ids.length === 0) {
      logger.debug(`No tile_ids for tile at (${tile.x}, ${tile.y})`);
      return;
    }
    // Render all tile_ids as layered sprites
    for (const tileId of tile.tile_ids) {
      const frameData = this.texturePackData.frames?.[tileId];
      // if (tile.tags) {console.log(tile.tags);}

      if (!frameData) {
        logger.warn(`Texture frame not found for tile ID: ${tileId}`);
        continue;
      }

      try {
        const sprite = this.createTileSprite(tileId, frameData);
        sprite.x = tile.x * CONFIG.tileSize;
        sprite.y = tile.y * CONFIG.tileSize;

        if ( tints.hasOwnProperty(tile.tags) ) {
          // sprite.tint = tints[tile.tags];
        }


        this.container.addChild(sprite);
        
        // Store sprites as an array per tile position for layering
        const key = `${tile.x},${tile.y}`;
        if (!this.tileSprites.has(key)) {
          this.tileSprites.set(key, sprite);
        } else {
          // For multiple sprites, we could store as array or just let them layer
          // For now, just add to container - they'll layer in order of tile_ids
        }
      } catch (error) {
        logger.error(`Failed to create sprite for tile ${tileId}:`, error);
      }
    }
  }

  private createTileSprite(_tileId: string, frameData: any): Sprite {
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

    sprite.width = CONFIG.tileSize;
    sprite.height = CONFIG.tileSize;
    
    // Set sprite properties for better rendering
    sprite.roundPixels = true;
    sprite.anchor.set(0, 0);

    return sprite;
  }

  updateTile(tile: Tile): void {
    // Remove existing sprite at this position
    const existingSprite = this.tileSprites.get(`${tile.x},${tile.y}`);
    if (existingSprite) {
      this.container.removeChild(existingSprite);
      this.tileSprites.delete(`${tile.x},${tile.y}`);
    }

    // Render new tile
    this.renderTile(tile);
  }

  clearTiles(): void {
    this.container.removeChildren();
    this.tileSprites.clear();
  }

  getTileCount(): number {
    return this.tileSprites.size;
  }
}
