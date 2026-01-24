// import { TileGrid } from "../schema/TileGrid";
import { Graph } from "../schema/Graph";

interface PathNode {
  x: number;
  y: number;
  g: number; // Cost from start
  h: number; // Heuristic cost to end
  f: number; // Total cost (g + h)
  parent: PathNode | null;
}

interface SearchNode {
  x: number;
  y: number;
}

export class Pathfinder {
  private readonly WALL_THRESHOLD = 100; // Tiles with movementCost >= this are impassable

  constructor(private map: Graph) {
    // Map is provided via constructor injection
  }

  /**
   * Get the current game world map
   */
  private getMap(): Graph {
    return this.map;
  }

  /**
   * Find a path using A* algorithm
   */
  findPathAStar(
    startX: number,
    startY: number,
    endX: number,
    endY: number
  ): [number, number][] | null {
    // Validate positions
    if (!this.isValidPosition(startX, startY) || !this.isValidPosition(endX, endY)) {
      console.error(`❌ Invalid position: start(${startX},${startY}) valid=${this.isValidPosition(startX, startY)}, end(${endX},${endY}) valid=${this.isValidPosition(endX, endY)}`);
      return null;
    }

    if (startX === endX && startY === endY) {
      return [[startX, startY]];
    }

    // Check if end position is walkable
    if (!this.isWalkable(endX, endY)) {
      const tile = this.getMap().get(endX, endY);
      console.error(`❌ End position not walkable: (${endX},${endY}) cost=${tile?.movement_cost}`);
      return null;
    }

    // const walls = this.getMap().getByTilesType('wall')
    // console.log(walls.length,'walls');
    // const floor = this.getMap().getByTilesType('floor')
    // console.log(floor.length,'floor');

    const openSet = new Map<string, PathNode>();
    const closedSet = new Set<string>();

    const startNode: PathNode = {
      x: startX,
      y: startY,
      g: 0,
      h: this.manhattan(startX, startY, endX, endY),
      f: 0,
      parent: null
    };
    startNode.f = startNode.g + startNode.h;

    const startKey = this.key(startX, startY);
    openSet.set(startKey, startNode);

    while (openSet.size > 0) {
      // Find node with lowest f cost
      let current: PathNode | null = null;
      let currentKey = "";

      for (const [key, node] of openSet) {
        if (current === null || node.f < current.f) {
          current = node;
          currentKey = key;
        }
      }

      if (!current) break;

      openSet.delete(currentKey);
      closedSet.add(currentKey);

      // Check if we reached the goal
      if (current.x === endX && current.y === endY) {
        return this.reconstructPath(current);
      }

      // Examine neighbors
      for (const neighbor of this.getCardinalNeighbors(current.x, current.y)) {
        const neighborKey = this.key(neighbor.x, neighbor.y);

        // Skip if already processed
        if (closedSet.has(neighborKey)) {
          continue;
        }

        // Skip if not walkable
        if (!this.isWalkable(neighbor.x, neighbor.y)) {
          continue;
        }

        const tile = this.getMap().get(neighbor.x, neighbor.y);
        const movementCost = tile.movement_cost ?? 1;
        const tentativeG = current.g + movementCost;
        const existingNode = openSet.get(neighborKey);

        if (!existingNode) {
          // Add new node to open set
          const h = this.manhattan(neighbor.x, neighbor.y, endX, endY);
          const newNode: PathNode = {
            x: neighbor.x,
            y: neighbor.y,
            g: tentativeG,
            h,
            f: tentativeG + h,
            parent: current
          };
          openSet.set(neighborKey, newNode);
        } else if (tentativeG < existingNode.g) {
          // Found a better path
          existingNode.g = tentativeG;
          existingNode.f = existingNode.g + existingNode.h;
          existingNode.parent = current;
        }
      }
    }

    console.log("No path found");
    console.trace();
    return null; // No path found
  }

  /**
   * Find a path using Dijkstra's algorithm (uniform cost search)
   * Useful when movement costs vary acrosss cells
   */
  findPathDijkstra(
    startX: number,
    startY: number,
    endX: number,
    endY: number
  ): [number, number][] | null {
    if (!this.isValidPosition(startX, startY) || !this.isValidPosition(endX, endY)) {
      return null;
    }

    if (startX === endX && startY === endY) {
      return [[startX, startY]];
    }

    if (!this.isWalkable(endX, endY)) {
      return null;
    }

    const distances = new Map<string, number>();
    const previous = new Map<string, SearchNode | null>();
    const unvisited = new Set<string>();

    // Initialize
    for (let y = 0; y < this.getMap().height; y++) {
      for (let x = 0; x < this.getMap().width; x++) {
        const k = this.key(x, y);
        distances.set(k, Infinity);
        previous.set(k, null);
        if (this.isWalkable(x, y)) {
          unvisited.add(k);
        }
      }
    }

    const startKey = this.key(startX, startY);
    distances.set(startKey, 0);

    while (unvisited.size > 0) {
      // Find unvisited node with smallest distance
      let current = "";
      let minDistance = Infinity;

      for (const k of unvisited) {
        const dist = distances.get(k) ?? Infinity;
        if (dist < minDistance) {
          minDistance = dist;
          current = k;
        }
      }

      if (minDistance === Infinity) {
        break; // No path possible
      }

      unvisited.delete(current);
      const [currentX, currentY] = this.parseKey(current);

      if (currentX === endX && currentY === endY) {
        return this.reconstructPathDijkstra(previous, endX, endY);
      }

      const currentDist = distances.get(current)!;

      for (const neighbor of this.getCardinalNeighbors(currentX, currentY)) {
        const neighborKey = this.key(neighbor.x, neighbor.y);

        if (!unvisited.has(neighborKey)) {
          continue;
        }

        const tile = this.getMap().get(neighbor.x, neighbor.y);
        const movementCost = tile.movement_cost ?? 1;
        const altDistance = currentDist + movementCost;

        if (altDistance < (distances.get(neighborKey) ?? Infinity)) {
          distances.set(neighborKey, altDistance);
          previous.set(neighborKey, { x: currentX, y: currentY });
        }
      }
    }

    return null;
  }

  /**
   * Simple BFS pathfinding (fastest for uniform cost grids)
   */
  findPathBFS(
    startX: number,
    startY: number,
    endX: number,
    endY: number
  ): [number, number][] | null {
    if (!this.isValidPosition(startX, startY) || !this.isValidPosition(endX, endY)) {
      return null;
    }

    if (startX === endX && startY === endY) {
      return [[startX, startY]];
    }

    if (!this.isWalkable(endX, endY)) {
      return null;
    }

    const queue: SearchNode[] = [{ x: startX, y: startY }];
    const visited = new Set<string>();
    const parent = new Map<string, SearchNode | null>();

    const startKey = this.key(startX, startY);
    visited.add(startKey);
    parent.set(startKey, null);

    while (queue.length > 0) {
      const current = queue.shift()!;

      if (current.x === endX && current.y === endY) {
        return this.reconstructPathBFS(parent, endX, endY);
      }

      for (const neighbor of this.getCardinalNeighbors(current.x, current.y)) {
        const neighborKey = this.key(neighbor.x, neighbor.y);

        if (visited.has(neighborKey)) {
          continue;
        }

        if (!this.isWalkable(neighbor.x, neighbor.y)) {
          continue;
        }

        visited.add(neighborKey);
        parent.set(neighborKey, current);
        queue.push(neighbor);
      }
    }

    return null;
  }

  /**
   * Check if a position is valid and in bounds
   */
  private isValidPosition(x: number, y: number): boolean {
    return x >= 0 && x < this.getMap().width && y >= 0 && y < this.getMap().height;
  }

  /**
   * Check if a tile is walkable (based on movement cost only)
   */
  private isWalkable(x: number, y: number): boolean {
    if (!this.isValidPosition(x, y)) {
      return false;
    }

    const tile = this.getMap().get(x, y);
    if (!tile) {
      return false;
    }

    // Only check movement cost - cells with cost >= WALL_THRESHOLD are impassable
    const cost = tile.movement_cost ?? 1;
    return cost < this.WALL_THRESHOLD;
  }

  /**
   * Get cardinal direction neighbors (4-way movement)
   */
  private getCardinalNeighbors(x: number, y: number): SearchNode[] {
    const neighbors: SearchNode[] = [];
    const directions = [
      { x: 0, y: -1 }, // North
      { x: 1, y: 0 },  // East
      { x: 0, y: 1 },  // South
      { x: -1, y: 0 }  // West
    ];

    for (const dir of directions) {
      const nx = x + dir.x;
      const ny = y + dir.y;

      if (this.isValidPosition(nx, ny)) {
        neighbors.push({ x: nx, y: ny });
      }
    }

    return neighbors;
  }

  /**
   * Get diagonal neighbors (8-way movement)
   */
  private getDiagonalNeighbors(x: number, y: number): SearchNode[] {
    const neighbors = this.getCardinalNeighbors(x, y);
    const diagonals = [
      { x: 1, y: -1 },  // NE
      { x: 1, y: 1 },   // SE
      { x: -1, y: 1 },  // SW
      { x: -1, y: -1 }  // NW
    ];

    for (const dir of diagonals) {
      const nx = x + dir.x;
      const ny = y + dir.y;

      if (this.isValidPosition(nx, ny)) {
        neighbors.push({ x: nx, y: ny });
      }
    }

    return neighbors;
  }

  /**
   * Manhattan distance heuristic
   */
  manhattan(x1: number, y1: number, x2: number, y2: number): number {
    return Pathfinder.Manhattan(x1,y1,x2,y2);
  }
  static Manhattan(x1: number, y1: number, x2: number, y2: number): number {
    return Math.abs(x1 - x2) + Math.abs(y1 - y2);
  }

  /**
   * Euclidean distance heuristic
   */
  euclidean(x1: number, y1: number, x2: number, y2: number): number {
    return Pathfinder.Euclidean(x1,y1,x2,y2);
  }
  static Euclidean(x1: number, y1: number, x2: number, y2: number): number {
    const dx = x1 - x2;
    const dy = y1 - y2;
    return Math.sqrt(dx * dx + dy * dy);
  }

  /**
   * Convert coordinates to string key
   */
  private key(x: number, y: number): string {
    return `${x},${y}`;
  }

  /**
   * Parse key back to coordinates
   */
  private parseKey(key: string): [number, number] {
    const [x, y] = key.split(",").map(Number);
    return [x, y];
  }

  /**
   * Reconstruct path from A* search
   */
  private reconstructPath(endNode: PathNode): [number, number][] {
    const path: [number, number][] = [];
    let current: PathNode | null = endNode;

    while (current) {
      path.unshift([current.x, current.y]);
      current = current.parent;
    }

    return path;
  }

  /**
   * Reconstruct path from Dijkstra search
   */
  private reconstructPathDijkstra(
    previous: Map<string, SearchNode | null>,
    endX: number,
    endY: number
  ): [number, number][] {
    const path: [number, number][] = [];
    let current: SearchNode | null = { x: endX, y: endY };

    while (current) {
      path.unshift([current.x, current.y]);
      const key = this.key(current.x, current.y);
      current = previous.get(key) ?? null;
    }

    return path;
  }

  /**
   * Reconstruct path from BFS search
   */
  private reconstructPathBFS(
    parent: Map<string, SearchNode | null>,
    endX: number,
    endY: number
  ): [number, number][] {
    const path: [number, number][] = [];
    let current: SearchNode | null = { x: endX, y: endY };

    while (current) {
      path.unshift([current.x, current.y]);
      const key = this.key(current.x, current.y);
      const parentNode = parent.get(key);
      if (!parentNode) break;
      current = parentNode;
    }

    return path;
  }


  findNearestExit(fromX: number, fromY: number): {x:number, y:number} | null {
    const queue = [[fromX, fromY]];
    const visited = new Set();

    while (queue.length > 0) {
      const [x, y] = queue.shift();
      const key = `${x},${y}`;

      if (visited.has(key)) continue;
      visited.add(key);

      const tile = this.getMap().get(x, y);
      if (tile?.tags.has('corridor')) return {x, y};  // Found nearest corridor

      // Add neighbors to queue
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (!visited.has(`${nx},${ny}`) && this.isInBounds(nx, ny)) {
          queue.push([nx, ny]);
        }
      }
    }

    return null;  // No corridor found
  }

  private isInBounds(x: number, y: number): boolean {
    return x >= 0 && x < this.getMap().width && y >= 0 && y < this.getMap().height;
  }

}
