import type { GameConfig } from '../types';

export const CONFIG: GameConfig = {
  tileSize: 24,
  viewportWidth: 20,
  viewportHeight: 20,
  serverUrl: 'ws://localhost:2567',
  roomName: 'my_room'
};

export const COLORS = {
  background: '#1a1a1a',
  loading: '#4a90e2',
  error: '#e74c3c',
  success: '#27ae60'
};

export const ASSETS = {
  texturePack: '/assets/pixi.pack.png',
  texturePackData: '/assets/pixi.pack.json'
};
