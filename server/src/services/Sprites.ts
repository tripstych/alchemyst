import _ from 'lodash';
import { Random } from 'random-js';
import * as fs from 'fs';
import * as path from 'path';

export class Sprites {
    static collectionData: Record<string, { groups: { [groupName: string]: { sprites: any[] } } }> = {};
    static dbData: Record<string, any>
    static data: Record<string, string[]> = {};
    static load = true;
    static walls: string[] = [];
    static floors: string[] = [];
    constructor() {
        if (Sprites.load) {
            const spritePath = path.resolve(__dirname, '../config/sprite.collection.json');
            Sprites.collectionData = JSON.parse(fs.readFileSync(spritePath, 'utf8')).collections;
            Object.keys(Sprites.collectionData).forEach((key) => {
                const collection = Sprites.collectionData[key];
                Object.keys(collection.groups).forEach((group, i) => {
                    collection.groups[group].sprites.forEach((sprite) => {
                        sprite.path = sprite.path.replace('./tiles/', '');
                    });
                });
                // Sprites.collectionData[key].path = Sprites.collectionData[key].path.replace('./tiles/','');
            });

            const spriteDBPath = path.resolve(__dirname, '../config/sprite.db.json');
            Sprites.dbData = JSON.parse(fs.readFileSync(spriteDBPath, 'utf8'));

            /* CLEAN UP THE TILE FILE PATHS */
            Object.keys(Sprites.dbData).forEach((key) => {
                Sprites.dbData[key].path = Sprites.dbData[key].path.replace('./tiles/', '');
            });

            const player = Sprites.collectionData['entity'].groups['player'];
            const enemy = Sprites.collectionData['entity'].groups['enemy'];
            const wall = Sprites.collectionData['crystal'].groups['wall'];
            const floor = Sprites.collectionData['crystal'].groups['floor'];

            Sprites.data['wall'] = wall.sprites.map((val) => { return (val.path); });
            Sprites.data['floor'] = floor.sprites.map((val) => { return (val.path); });
            Sprites.data['player'] = player.sprites.map((val) => { return (val.path); });
            Sprites.data['enemy'] = enemy.sprites.map((val) => { return (val.path); });

        }
        Sprites.load = false;
    }

    static getPlayerTile(): string {
        return new Random().pick(Sprites.data['player']);
    }


    getTileIdByToken(tileId: string, _index?: number): string {
        const spriteValue = Sprites.data[tileId];
        if (Array.isArray(spriteValue)) {
            if (typeof(_index)=='number') {
                return spriteValue[_index];
            }
            return new Random().pick(spriteValue);
        }
        return spriteValue;
    }

    static findSprite(tag:string) {
        return _.find(Sprites.dbData, (sprite, key) => key === tag || sprite.path?.includes(tag));
    }


}