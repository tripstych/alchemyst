import { Assets, Texture } from 'pixi.js';
import type { TexturePackData } from '../types';
import { ASSETS } from '../config/constants';
import { logger } from './logger';

export class AssetLoader {
  private texturePackData: TexturePackData | null = null;
  private baseTexture: Texture | null = null;
  private loadPromise: Promise<void> | null = null;

  async loadAssets(): Promise<void> {
    if (this.loadPromise) {
      return this.loadPromise;
    }

    this.loadPromise = this._loadAssets();
    return this.loadPromise;
  }

  private async _loadAssets(): Promise<void> {
    try {
      logger.info('Loading assets...');
      
      // Load texture pack data and image in parallel
      const [texturePackData, baseTexture] = await Promise.all([
        this.loadTexturePackData(),
        this.loadBaseTexture()
      ]);

      this.texturePackData = texturePackData;
      this.baseTexture = baseTexture;

      logger.info('Assets loaded successfully');
    } catch (error) {
      logger.error('Failed to load assets:', error);
      throw error;
    }
  }

  private async loadTexturePackData(): Promise<TexturePackData> {
    const response = await fetch(ASSETS.texturePackData);
    if (!response.ok) {
      throw new Error(`Failed to load texture pack data: ${response.statusText}`);
    }
    return response.json();
  }

  private async loadBaseTexture(): Promise<Texture> {
    return await Assets.load(ASSETS.texturePack);
  }

  getTexturePackData(): TexturePackData {
    if (!this.texturePackData) {
      throw new Error('Assets not loaded. Call loadAssets() first.');
    }
    return this.texturePackData;
  }

  getBaseTexture(): Texture {
    if (!this.baseTexture) {
      throw new Error('Assets not loaded. Call loadAssets() first.');
    }
    return this.baseTexture;
  }

  hasTexture(tileId: string): boolean {
    if (!this.texturePackData) return false;
    return tileId in this.texturePackData.frames;
  }

  getTextureFrame(tileId: string) {
    if (!this.texturePackData) return null;
    return this.texturePackData.frames[tileId];
  }
}
