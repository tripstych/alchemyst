import { GameObject } from "../schema/GameObject";
import { Graph } from "../schema/Graph";

/**
 * DungeonHelper - Utility for dungeon generation
 * The ONLY authorized place where Cell.clearCell() should be called
 * Cells should never be cleared during runtime/gameplay
 */
export class DungeonHelper {
  /**
   * Draw a single cell with a terrain GameObject
   * This is called ONLY during dungeon generation
   */
  static draw(graph: Graph, x: number, y: number, tag: string): void {
    try {
      const cell = graph.get(x, y);
      cell.clearCell(); // Only authorized use of clearCell()
      // Create a terrain GameObject with the token as lookup
      cell.setTag(tag);
    } catch (e) {
      // Out of bounds, skip
    }
  }

  /**
   * Draw a filled or bordered rectangle
   * @param graph - The Graph to draw on
   * @param x1 - Top-left X coordinate
   * @param y1 - Top-left Y coordinate
   * @param x2 - Bottom-right X coordinate
   * @param y2 - Bottom-right Y coordinate
   * @param borderTag - The GameObject token for borders (e.g., "wall")
   * @param fillTag - The GameObject token for interior (e.g., "floor")
   * @param borderWidth - Width of the border in cells (default: 1)
   */
  static drawRect(
    graph: Graph,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    borderTag: string,
    fillTag?: string,
    borderWidth: number = 1
  ): void {
    const minX = Math.min(x1, x2);
    const maxX = Math.max(x1, x2);
    const minY = Math.min(y1, y2);
    const maxY = Math.max(y1, y2);

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        // Check if within border width of edge
        const distFromLeft = x - minX;
        const distFromRight = maxX - x;
        const distFromTop = y - minY;
        const distFromBottom = maxY - y;
        const distFromEdge = Math.min(distFromLeft, distFromRight, distFromTop, distFromBottom);

        if (distFromEdge < borderWidth) {
          DungeonHelper.draw(graph, x, y, borderTag);
        } else if (fillTag) {
          DungeonHelper.draw(graph, x, y, fillTag);
        }
      }
    }
  }

  /**
   * Draw a filled or bordered circle using Bresenham's algorithm
   */
  static drawCircle(
    graph: Graph,
    centerX: number,
    centerY: number,
    radius: number,
    borderToken: string,
    fillToken?: string,
    borderWidth: number = 1
  ): void {
    // Draw filled rings for border width
    for (let r = Math.max(0, radius - borderWidth + 1); r <= radius; r++) {
      let x = r;
      let y = 0;
      let decisionParameter = 3 - 2 * r;

      while (x >= y) {
        this.drawCirclePoints(graph, centerX, centerY, x, y, borderToken);

        if (decisionParameter <= 0) {
          decisionParameter = decisionParameter + 4 * y + 6;
        } else {
          decisionParameter = decisionParameter + 4 * (y - x) + 10;
          x--;
        }
        y++;
      }
    }

    // Fill interior if fillToken provided
    if (fillToken) {
      const fillRadius = Math.max(0, radius - borderWidth);
      if (fillRadius > 0) {
        let x = fillRadius;
        let y = 0;
        let decisionParameter = 3 - 2 * fillRadius;

        while (x >= y) {
          this.drawCirclePoints(graph, centerX, centerY, x, y, fillToken);

          if (decisionParameter <= 0) {
            decisionParameter = decisionParameter + 4 * y + 6;
          } else {
            decisionParameter = decisionParameter + 4 * (y - x) + 10;
            x--;
          }
          y++;
        }
      }
    }
  }

  /**
   * Helper method to draw the 8 symmetrical points of a circle
   */
  private static drawCirclePoints(
    graph: Graph,
    centerX: number,
    centerY: number,
    x: number,
    y: number,
    token: string
  ): void {
    const points = [
      [centerX + x, centerY + y],
      [centerX - x, centerY + y],
      [centerX + x, centerY - y],
      [centerX - x, centerY - y],
      [centerX + y, centerY + x],
      [centerX - y, centerY + x],
      [centerX + y, centerY - x],
      [centerX - y, centerY - x],
    ];

    for (const [px, py] of points) {
      try {
        DungeonHelper.draw(graph, px, py, token);
      } catch (e) {
        // Out of bounds, skip
      }
    }
  }
}
