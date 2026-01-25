import { Client, Room } from 'colyseus.js';
import type { GameState } from '../types';
import { CONFIG } from '../config/constants';
import { logger } from '../utils/logger';

export interface NetworkEvents {
  'state-changed': (state: GameState) => void;
  'connected': () => void;
  'disconnected': () => void;
  'error': (error: Error) => void;
}

export class NetworkManager extends EventTarget {
  private client: Client;
  private room: Room | null = null;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;

  constructor() {
    super();
    this.client = new Client(CONFIG.serverUrl);
  }

  async connect(): Promise<void> {
    try {
      logger.info(`Connecting to server at ${CONFIG.serverUrl}...`);
      
      this.room = await this.client.joinOrCreate(CONFIG.roomName);
      
      // Listen for state changes on the room itself
      this.room.onStateChange(() => {
        logger.debug('Room state changed');
        this.handleStateChange();
      });
      
      this.setupRoomListeners();
      this.reconnectAttempts = 0;
      
      logger.info(`Connected to room`);
      this.dispatchEvent(new Event('connected'));
      
    } catch (error) {
      logger.error('Failed to connect to server:', error);
      this.dispatchEvent(new CustomEvent('error', { detail: error }));
      throw error;
    }
  }

  private setupRoomListeners(): void {
    if (!this.room) return;

    logger.debug('Setting up room listeners...');
    logger.debug('Room state structure:', {
      hasViewMap: !!this.room.state.viewMap,
      stateKeys: Object.keys(this.room.state),
      fullState: this.room.state
    });

    // Handle playground message types to suppress warning
    this.room.onMessage('__playground_message_types', () => {});

    // Listen for viewMap changes using the correct Colyseus schema pattern
    if (this.room.state.viewMap) {
      logger.debug('Setting up viewMap listener');
      this.room.state.viewMap.onChange(() => {
        logger.debug('viewMap onChange triggered');
        this.handleStateChange();
      });
    } else {
      logger.warn('viewMap not found in room state, will retry...');
      // Retry checking for viewMap in case it gets added later
      this.retryViewMapListener();
    }

    // Handle disconnection
    this.room.onLeave((code) => {
      logger.info(`Left room with code: ${code}`);
      this.handleDisconnection(code);
    });

    // Handle connection errors
    this.room.onError((error) => {
      logger.error('Room error:', error);
      this.dispatchEvent(new CustomEvent('error', { detail: error }));
    });

    logger.debug('Room listeners setup complete');
  }

  private retryViewMapListener(): void {
    let retryCount = 0;
    const maxRetries = 10;
    const retryInterval = 100; // 100ms

    const checkForViewMap = () => {
      if (!this.room) return;

      retryCount++;
      logger.debug(`Checking for viewMap (attempt ${retryCount}/${maxRetries})`);

      if (this.room.state.viewMap) {
        logger.info('viewMap found! Setting up listener...');
        
        // Skip individual tile listeners - just use the viewMap listener above
        logger.debug('Skipping cells collection listeners - using viewMap onChange');
        
        // Skip individual cell listeners too - they don't work properly
        logger.debug('Skipping individual cell listeners');
        
        // Trigger initial state change since we have the viewMap now
        this.handleStateChange();
      } else if (retryCount < maxRetries) {
        setTimeout(checkForViewMap, retryInterval);
      } else {
        logger.error('viewMap never appeared after retries');
      }
    };

    setTimeout(checkForViewMap, retryInterval);
  }

  private handleStateChange(): void {
    if (!this.room) return;

    logger.debug('State change detected, extracting game state...');
    const gameState = this.extractGameState(this.room.state);
    
    // Debug the extracted state
    logger.debug('Extracted game state:', {
      hasViewMap: !!gameState.viewMap,
      viewMapWidth: gameState.viewMap?.width,
      viewMapHeight: gameState.viewMap?.height,
      cellCount: gameState.viewMap?.tiles?.length
    });
    
    this.dispatchEvent(new CustomEvent('state-changed', { detail: gameState }));
  }

  private extractGameState(state: any): GameState {
    (window as any).viewMap = state.viewMap;
    return {
      viewMap: state.viewMap ? {
        width: state.viewMap.width,
        height: state.viewMap.height,
        tiles: Array.from(state.viewMap.tiles).map((cell: any) => ({
          x: cell.x,
          y: cell.y,
          tags: cell.tag,
          types: cell.tag ? [cell.tag] : [],
          tile_ids: cell.spritePaths ? cell.spritePaths.split(';').filter((path: string) => path.length > 0) : [],
          objectInfo: cell.objectInfo,
          movementCost: cell.movement_cost
        }))
      } : undefined
    };
  }

  private handleDisconnection(code: number): void {
    this.room = null;
    this.dispatchEvent(new Event('disconnected'));

    // Attempt to reconnect if it wasn't a deliberate disconnect
    if (code !== 1000 && this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
      
      logger.info(`Attempting to reconnect in ${delay}ms... (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(() => {
        this.connect().catch(error => {
          logger.error('Reconnection failed:', error);
        });
      }, delay);
    }
  }

  sendMessage(type: string, data: any): void {
    if (!this.room) {
      logger.warn('Cannot send message: not connected to room');
      return;
    }

    try {
      this.room.send(type, data);
      logger.debug(`Sent message: ${type}`, data);
    } catch (error) {
      logger.error(`Failed to send message ${type}:`, error);
    }
  }

  isConnected(): boolean {
    return this.room !== null;
  }

  getRoomId(): string | null {
    return this.room ? 'room' : null;
  }

  disconnect(): void {
    if (this.room) {
      this.room.leave();
      this.room = null;
    }
  }
}
