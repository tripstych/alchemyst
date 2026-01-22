# Elmantel Client

A modern, TypeScript-based game client built with PixiJS for rendering and Colyseus.js for networking.

## Architecture

The client is built with a clean, modular architecture:

### Core Components

- **Game**: Main game controller that orchestrates all systems
- **NetworkManager**: Handles server communication and state synchronization
- **InputManager**: Processes keyboard and mouse input
- **AssetLoader**: Manages texture loading and caching
- **TileRenderer**: Renders the game world using PixiJS

### Key Features

- **TypeScript**: Full type safety and modern JavaScript features
- **Modular Architecture**: Clean separation of concerns
- **Error Handling**: Comprehensive error handling and user feedback
- **Logging**: Configurable logging system for debugging
- **Asset Management**: Efficient texture loading and caching
- **Network Resilience**: Automatic reconnection with exponential backoff
- **Responsive Design**: Adapts to window resizing

## Development

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Lint

```bash
npm run lint
```

## Configuration

The client configuration is located in `src/config/constants.ts`:

- `CONFIG.tileSize`: Size of each tile in pixels
- `CONFIG.viewportWidth/Height`: Viewport dimensions in tiles
- `CONFIG.serverUrl`: WebSocket server URL
- `CONFIG.roomName`: Colyseus room name

## Asset Structure

Assets are expected to be in the `public/assets/` directory:

- `pixi.pack.png`: Texture atlas image
- `pixi.pack.json`: Texture atlas data (JSON format)

## Controls

- **W/Arrow Up**: Move up
- **S/Arrow Down**: Move down
- **A/Arrow Left**: Move left
- **D/Arrow Right**: Move right
- **Mouse Click**: Interact with game world

## Error Handling

The client includes comprehensive error handling:

- Network disconnections with automatic reconnection
- Asset loading failures with user-friendly error messages
- Unhandled errors and promise rejections
- Graceful shutdown on page unload

## Logging

The logging system supports different levels:

- `DEBUG`: Detailed debugging information
- `INFO`: General information messages
- `WARN`: Warning messages
- `ERROR`: Error messages

Log level is automatically set based on the environment (development vs production).

## Browser Support

- Modern browsers with ES2020+ support
- WebGL support for optimal performance
- WebSocket support for real-time networking

## Performance Considerations

- Texture atlas for efficient rendering
- Object pooling for frequently created objects
- Efficient event handling with proper cleanup
- Memory management with proper disposal patterns
