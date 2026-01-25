// Import Graph from the schema
import { Graph } from '../schema/Graph';

export interface Player {
  id: string;
  x: number;
  y: number;
  health?: number;
  maxHealth?: number;
}

export interface Enemy {
  id: string;
  x: number;
  y: number;
  health?: number;
  maxHealth?: number;
  type?: string;
}

// Define ViewMap interface for compatibility with existing code
export interface ViewMap {
  width: number;
  height: number;
  tiles: Tile[];
}

// Define Tile interface for compatibility with renderer
export interface Tile {
  x: number;
  y: number;
  tags: string;
  types: string[];
  tile_ids: string[];
  objectInfo?: string;
  movementCost?: number;
}

export interface GameState {
  viewMap?: ViewMap | Graph;
}

export interface TexturePackFrame {
  frame: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
  rotated?: boolean;
  trimmed?: boolean;
  spriteSourceSize?: {
    x: number;
    y: number;
    w: number;
    h: number;
  };
  sourceSize?: {
    w: number;
    h: number;
  };
}

export interface TexturePackData {
  frames: Record<string, TexturePackFrame>;
  meta?: {
    app?: string;
    version?: string;
    image?: string;
    format?: string;
    size?: {
      w: number;
      h: number;
    };
    scale?: string;
  };
}

export interface GameConfig {
  cellSize: number;
  viewportWidth: number;
  viewportHeight: number;
  serverUrl: string;
  roomName: string;
}
