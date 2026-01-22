export interface Tile {
  x: number;
  y: number;
  types: string[];
  tile_ids: string[];
  tags: string;
  movementCost?: number;
}

export interface ViewMap {
  width: number;
  height: number;
  tiles: Tile[];
}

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

export interface GameState {
  viewMap?: ViewMap;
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
  tileSize: number;
  viewportWidth: number;
  viewportHeight: number;
  serverUrl: string;
  roomName: string;
}
