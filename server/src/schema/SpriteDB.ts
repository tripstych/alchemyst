import { MapSchema } from "@colyseus/schema";
import * as fs from "fs";
import { Sprite } from "./Sprite";

/**
 * SpriteDB - Singleton database for all sprite assets in the game.
 * Loaded from ./assets/sprite.db.json on first instantiation.
 */
export class SpriteDB {
    /** Global MapSchema containing all available sprites */
    static spriteDb: MapSchema<Sprite> = new MapSchema<Sprite>;
    /** Flag to prevent multiple loads */
    static isLoaded: boolean = false;

    /**
     * Creates SpriteDB instance and loads sprites if not already loaded.
     * Instantiation is called once globally to ensure sprites are available.
     */
    constructor() {
        if (!SpriteDB.isLoaded) {
            const data = fs.readFileSync("./assets/sprite.db.json").toString();
            const spriteDb = JSON.parse(data);
            for (const key in spriteDb) {
                const sprite = spriteDb[key];
                sprite.path = sprite.path.replace('./tiles/','');
                const newSprite = new Sprite(sprite.id, sprite.path);
                SpriteDB.spriteDb.set(sprite.id, newSprite);
            }
            SpriteDB.isLoaded = true;
            console.log("-".repeat(80));
            console.log(`🧚 SpriteDB loaded with ${SpriteDB.spriteDb.size} sprites`);
            console.log("=".repeat(80));
        }
    }
}

const sprite = new SpriteDB();
