/**
 * Sprite - Represents a sprite asset loaded from the SpriteDB
 */
export class Sprite {
    /** Unique identifier for the sprite */
    tile_id: string = "";
    /** File path to the sprite asset */
    tile_path: string = "";

    /**
     * Creates a new Sprite reference
     * @param {string} id - Unique identifier for the sprite
     * @param {string} path - File path to the sprite asset
     */
    constructor(id: string, path: string) {
        this.tile_id = id;
        this.tile_path = path;
    }
}
