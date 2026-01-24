/**
 * Position - Simple 2D coordinate pair
 */
export class Position {
    /** X coordinate */
    x: number = 0;
    /** Y coordinate */
    y: number = 0;

    /**
     * Creates a new Position
     * @param {number} x - X coordinate
     * @param {number} y - Y coordinate
     */
    constructor(x: number, y: number) {
        this.x = x;
        this.y = y;
    }
}
