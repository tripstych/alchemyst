import { Game } from './core/Game';
import { logger } from './utils/logger';

/**
 * Main entry point for the game client
 */
async function main(): Promise<void> {
  try {
    logger.info('Starting game client...');
    
    // Create and initialize game
    const game = new Game();
    await game.initialize();
    
    // Start the game
    await game.start();
    
    // Handle graceful shutdown
    setupShutdownHandlers(game);
    
    logger.info('Game client started successfully');
    
  } catch (error) {
    logger.error('Failed to start game client:', error);
    
    // Show error message to user
    showErrorToUser(error);
    
    // Exit with error code (not available in browser, but we can show error)
    // In browser environment, we'll just show the error and let user reload
  }
}

/**
 * Setup handlers for graceful shutdown
 */
function setupShutdownHandlers(game: Game): void {
  // Handle window close/unload
  window.addEventListener('beforeunload', () => {
    logger.info('Window closing, destroying game...');
    game.destroy();
  });

  // Handle page visibility changes
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      logger.debug('Page hidden - pausing game activities');
    } else {
      logger.debug('Page visible - resuming game activities');
    }
  });

  // Handle errors
  window.addEventListener('error', (event) => {
    logger.error('Unhandled error:', event.error);
  });

  window.addEventListener('unhandledrejection', (event) => {
    logger.error('Unhandled promise rejection:', event.reason);
  });
}

/**
 * Show error message to user
 */
function showErrorToUser(error: any): void {
  const errorMessage = error?.message || 'Unknown error occurred';
  
  // Create error overlay
  const errorDiv = document.createElement('div');
  errorDiv.style.cssText = `
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: #333;
    color: white;
    padding: 20px;
    border-radius: 8px;
    text-align: center;
    z-index: 10000;
    font-family: Arial, sans-serif;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.3);
  `;
  
  errorDiv.innerHTML = `
    <h2>Game Error</h2>
    <p>${errorMessage}</p>
    <button onclick="location.reload()" style="
      background: #4a90e2;
      color: white;
      border: none;
      padding: 10px 20px;
      border-radius: 4px;
      cursor: pointer;
      margin-top: 10px;
    ">Reload</button>
  `;
  
  document.body.appendChild(errorDiv);
}

// Start the game when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', main);
} else {
  main();
}
