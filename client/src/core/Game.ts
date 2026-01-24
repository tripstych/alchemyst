import { Application, Container } from 'pixi.js';
import type { GameState } from '../types';
import { COLORS } from '../config/constants';
import { logger, LogLevel } from '../utils/logger';
import { AssetLoader } from '../utils/assetLoader';
import { CellRenderer } from '../renderer/CellRenderer';
import { NetworkManager } from '../network/NetworkManager';
import { InputManager } from '../input/InputManager';

export class Game {
  private app: Application | null = null;
  private assetLoader: AssetLoader;
  private networkManager: NetworkManager;
  private inputManager: InputManager;
  private cellRenderer: CellRenderer | null = null;
  private isInitialized: boolean = false;
  private isRunning: boolean = false;

  constructor() {
    this.assetLoader = new AssetLoader();
    this.networkManager = new NetworkManager();
    this.inputManager = new InputManager();
    
    this.setupEventListeners();
    this.setLogLevel();
  }

  private setLogLevel(): void {
    // Set log level based on environment
    const isDevelopment = import.meta.env.DEV;
    logger.setLevel(isDevelopment ? LogLevel.DEBUG : LogLevel.INFO);
  }

  private setupEventListeners(): void {
    // Network events
    this.networkManager.addEventListener('connected', () => this.handleConnected());
    this.networkManager.addEventListener('disconnected', () => this.handleDisconnected());
    this.networkManager.addEventListener('state-changed', (event: Event) => {
      const customEvent = event as CustomEvent<GameState>;
      this.handleStateChanged(customEvent);
    });
    this.networkManager.addEventListener('error', (event: Event) => {
      const customEvent = event as CustomEvent<Error>;
      this.handleError(customEvent);
    });

    // Input events
    this.inputManager.addEventListener('move', (event: Event) => {
      const customEvent = event as CustomEvent<{ x: number; y: number }>;
      this.handleMove(customEvent);
    });
    this.inputManager.addEventListener('click', (event: Event) => {
      const customEvent = event as CustomEvent<{ x: number; y: number }>;
      this.handleClick(customEvent);
    });
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) {
      logger.warn('Game already initialized');
      return;
    }

    try {
      logger.info('Initializing game...');
      
      await this.initializePixi();
      await this.assetLoader.loadAssets();
      this.initializeRenderer();
      this.inputManager.initialize();
      
      // Show loader screen
      await this.showLoaderScreen();
      
      this.isInitialized = true;
      logger.info('Game initialized successfully');
      
    } catch (error) {
      logger.error('Failed to initialize game:', error);
      throw error;
    }
  }

  private async initializePixi(): Promise<void> {
    this.app = new Application();
    
    await this.app.init({
      background: COLORS.background,
      resizeTo: window,
      antialias: true,
      resolution: window.devicePixelRatio || 1,
      autoDensity: true,
    });

    // Add canvas to DOM
    const container = document.getElementById('pixi-container');
    if (!container) {
      throw new Error('Pixi container not found');
    }
    
    container.appendChild(this.app.canvas);
    
    // Handle window resize
    window.addEventListener('resize', this.handleResize.bind(this));
    
    logger.info('PixiJS application initialized');
  }

  private initializeRenderer(): void {
    if (!this.app) {
      throw new Error('PixiJS application not initialized');
    }

    const container = new Container();
    this.app.stage.addChild(container);

    this.cellRenderer = new CellRenderer(
      container,
      this.assetLoader.getTexturePackData(),
      this.assetLoader.getBaseTexture()
    );

    logger.info('Tile renderer initialized');
  }

  private async showLoaderScreen(): Promise<void> {
    if (!this.cellRenderer) {
      throw new Error('Tile renderer not initialized');
    }

    logger.info('Showing loader screen...');

    // Get all available tile IDs from the texture pack
    const texturePackData = this.assetLoader.getTexturePackData();
    const availableTileIds = Object.keys(texturePackData.frames || {});
    
    if (availableTileIds.length === 0) {
      logger.warn('No tile IDs found in texture pack');
      return;
    }

    // Create random Cells for loader
    const loaderCells = [];
    const loaderWidth = 20;
    const loaderHeight = 15;
    
    for (let y = 0; y < loaderHeight; y++) {
      for (let x = 0; x < loaderWidth; x++) {
        const randomTileId = availableTileIds[Math.floor(Math.random() * availableTileIds.length)];
        loaderCells.push({
          x,
          y,
          tags: 'floor',
          types: ['floor'],
          tile_ids: [randomTileId],
          movementCost: 1
        });
      }
    }

    // Render the loader tiles
    this.cellRenderer.renderTiles(loaderCells);

    // Wait 250ms
    await new Promise(resolve => setTimeout(resolve, 250));

    // Clear the loader screen
    this.cellRenderer.clearTiles();

    logger.info('Loader screen completed');
  }

  async start(): Promise<void> {
    if (!this.isInitialized) {
      throw new Error('Game not initialized');
    }

    if (this.isRunning) {
      logger.warn('Game already running');
      return;
    }

    try {
      logger.info('Starting game...');
      
      await this.networkManager.connect();
      this.isRunning = true;
      
      logger.info('Game started successfully');
      
    } catch (error) {
      logger.error('Failed to start game:', error);
      throw error;
    }
  }

  private handleConnected(): void {
    logger.info('Connected to server');
  }

  private handleDisconnected(): void {
    logger.info('Disconnected from server');
    this.isRunning = false;
  }

  private handleStateChanged(event: CustomEvent<GameState>): void {
    const gameState = event.detail;
    
    logger.info('Game state changed:', {
      hasViewMap: !!gameState.viewMap,
      cellCount: gameState.viewMap?.tiles?.length || 0
    });
    
    if (gameState.viewMap && this.cellRenderer) {
      // Handle both ViewMap (with Tile objects) and Graph (with Cell objects)
      let tiles: any[] = [];
      
      if ('tiles' in gameState.viewMap && Array.isArray(gameState.viewMap.tiles)) {
        tiles = gameState.viewMap.tiles;
      }
      
      if (tiles.length > 0) {
        // Debug a few sample tiles
        const sampleCells = tiles.slice(0, 3);
        logger.debug('Sample cells:', sampleCells.map(cell => ({
          x: cell.x,
          y: cell.y,
          types: cell.types || (cell.tag ? [cell.tag] : []),
          cell_ids: cell.tile_ids || (cell.spritePaths ? cell.spritePaths.split(';') : []),
          hasCellId: (cell.tile_ids && cell.tile_ids.length > 0) || (cell.spritePaths && cell.spritePaths.length > 0)
        })));
      }

      // Render tiles (converted from Graph cells if necessary)
      this.cellRenderer.renderTiles(tiles);
      logger.info(`Rendered ${tiles.length} tiles`);
    } else {
      logger.warn('No viewMap or tileRenderer available for rendering');
    }
  }

  private handleMove(event: CustomEvent<{ x: number; y: number }>): void {
    const { x, y } = event.detail;
    this.networkManager.sendMessage('move', { x, y });
    logger.debug(`Move command sent: (${x}, ${y})`);
  }

  private handleClick(event: CustomEvent<{ x: number; y: number }>): void {
    const { x, y } = event.detail;
    // Convert screen coordinates to game coordinates
    // This would need to be implemented based on your coordinate system
    logger.debug(`Click at: (${x}, ${y})`);
  }

  private handleError(event: CustomEvent<Error>): void {
    const error = event.detail;
    logger.error('Game error:', error);
  }

  private handleResize(): void {
    if (this.app) {
      this.app.resize();
    }
  }

  stop(): void {
    if (!this.isRunning) {
      return;
    }

    logger.info('Stopping game...');
    
    this.networkManager.disconnect();
    this.isRunning = false;
    
    logger.info('Game stopped');
  }

  destroy(): void {
    if (this.isRunning) {
      this.stop();
    }

    logger.info('Destroying game...');
    
    this.inputManager.destroy();
    this.networkManager.disconnect();
    
    if (this.app) {
      this.app.destroy(true);
      this.app = null;
    }
    
    this.cellRenderer = null;
    this.isInitialized = false;
    
    logger.info('Game destroyed');
  }

  getStatus(): {
    initialized: boolean;
    running: boolean;
    connected: boolean;
  } {
    return {
      initialized: this.isInitialized,
      running: this.isRunning,
      connected: this.networkManager.isConnected()
    };
  }
}
