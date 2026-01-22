import { TileGrid } from "../schema/TileGrid";

export class DungeonHelper {
  /**
   * Draw a line of tiles from (x1, y1) to (x2, y2)
   * @param grid - The TileGrid to draw on
   * @param x1 - Starting X coordinate
   * @param y1 - Starting Y coordinate
   * @param x2 - Ending X coordinate
   * @param y2 - Ending Y coordinate
   * @param token - The tile token to use
   * @param fillToken - The token to fill the line with (if different from borders)
   * @param hasCaps - Whether to cap the ends with the fill token
   */
  static drawLine(
    grid: TileGrid,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    token: string,
    fillToken?: string,
    hasCaps: boolean = true
  ): void {
    const dx = Math.abs(x2 - x1);
    const dy = Math.abs(y2 - y1);
    const sx = x1 < x2 ? 1 : -1;
    const sy = y1 < y2 ? 1 : -1;
    let err = dx - dy;
    let x = x1;
    let y = y1;
    let steps = 0;
    const totalSteps = dx + dy;

    while (true) {
      // Skip caps if hasCaps is false and we're at the endpoints
      if (hasCaps || (steps !== 0 && steps !== totalSteps)) {
        grid.addTileToken(x, y, token);
      }

      if (x === x2 && y === y2) break;

      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x += sx;
      }
      if (e2 < dx) {
        err += dx;
        y += sy;
      }
      steps++;
    }
  }


  static draw(grid:TileGrid,x:number,y:number,token:string) {
    const tile = grid.getTile(x,y);
    tile.clearTile();
    tile.addTileToken(token);
  }



  /**
   * Draw a filled or bordered rectangle
   * @param grid - The TileGrid to draw on
   * @param x1 - Top-left X coordinate
   * @param y1 - Top-left Y coordinate
   * @param x2 - Bottom-right X coordinate
   * @param y2 - Bottom-right Y coordinate
   * @param borderToken - The tile token for borders
   * @param fillToken - The tile token for interior (if undefined, no fill)
   * @param borderWidth - Width of the border in tiles (default: 1)
   */
  static drawRect(
    grid: TileGrid,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    borderToken: string,
    fillToken?: string,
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
          DungeonHelper.draw(grid,x,y,borderToken);
        } else if (fillToken) {
          DungeonHelper.draw(grid,x,y,fillToken);
        }
      }
    }
  }

  /**
   * Draw a filled or bordered circle using Bresenham's algorithm
   * @param grid - The TileGrid to draw on
   * @param centerX - Center X coordinate
   * @param centerY - Center Y coordinate
   * @param radius - Circle radius in tiles
   * @param borderToken - The tile token for the border
   * @param fillToken - The tile token for interior (if undefined, no fill)
   * @param borderWidth - Width of the border in tiles (default: 1)
   */
  static drawCircle(
    grid: TileGrid,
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
        this.drawCirclePoints(grid, centerX, centerY, x, y, borderToken);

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
          this.drawCirclePoints(grid, centerX, centerY, x, y, fillToken);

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
    grid: TileGrid,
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
      const tile = grid.getTile(px,py);
      tile.clearTile();
      tile.addTileToken(token);
    }
  }
}
