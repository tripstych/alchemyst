import { logger } from '../utils/logger';

export interface InputEvents {
  'move': (x: number, y: number) => void;
  'auto-move': (x: number, y: number) => void;
  'click': (x: number, y: number) => void;
  'key-down': (key: string) => void;
  'key-up': (key: string) => void;
}

export class InputManager extends EventTarget {
  private keysPressed: Set<string> = new Set();
  private isInitialized: boolean = false;

  constructor() {
    super();
  }

  initialize(): void {
    if (this.isInitialized) {
      logger.warn('InputManager already initialized');
      return;
    }

    this.setupKeyboardListeners();
    this.setupMouseListeners();
    this.isInitialized = true;
    
    logger.info('InputManager initialized');
  }

  private setupKeyboardListeners(): void {
    document.addEventListener('keydown', this.handleKeyDown.bind(this));
    document.addEventListener('keyup', this.handleKeyUp.bind(this));
  }

  private setupMouseListeners(): void {
    document.addEventListener('click', this.handleClick.bind(this));
  }

  private handleKeyDown(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();
    
    if (this.keysPressed.has(key)) {
      return; // Ignore repeat key presses
    }

    this.keysPressed.add(key);
    
    // Dispatch key down event
    this.dispatchEvent(new CustomEvent('key-down', { detail: key }));

    // Handle movement keys
    this.handleMovementKeys(key);
  }

  private handleKeyUp(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();
    this.keysPressed.delete(key);
    
    // Dispatch key up event
    this.dispatchEvent(new CustomEvent('key-up', { detail: key }));
  }

  private handleClick(event: MouseEvent): void {
    // This would need to be implemented based on your game's coordinate system
    // For now, just dispatch the click event with mouse coordinates
    this.dispatchEvent(new CustomEvent('click', { 
      detail: { x: event.clientX, y: event.clientY } 
    }));
  }

  private handleMovementKeys(key: string): void {
    let dx = 0;
    let dy = 0;

    switch (key) {
      case 'w':
      case 'arrowup':
        dy = -1;
        break;
      case 's':
      case 'arrowdown':
        dy = 1;
        break;
      case 'a':
      case 'arrowleft':
        dx = -1;
        break;
      case 'd':
      case 'arrowright':
        dx = 1;
        break;
      default:
        return; // Not a movement key
    }

    // Dispatch movement event
    this.dispatchEvent(new CustomEvent('move', { 
      detail: { x: dx, y: dy } 
    }));
  }

  isKeyPressed(key: string): boolean {
    return this.keysPressed.has(key.toLowerCase());
  }

  getPressedKeys(): string[] {
    return Array.from(this.keysPressed);
  }

  destroy(): void {
    if (!this.isInitialized) {
      return;
    }

    document.removeEventListener('keydown', this.handleKeyDown.bind(this));
    document.removeEventListener('keyup', this.handleKeyUp.bind(this));
    document.removeEventListener('click', this.handleClick.bind(this));
    
    this.keysPressed.clear();
    this.isInitialized = false;
    
    logger.info('InputManager destroyed');
  }
}
