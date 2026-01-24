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
        if (Sprites.load || true) {
            const spriteDBPath = path.resolve(__dirname, '../config/sprite.db.json');
            Sprites.dbData = JSON.parse(fs.readFileSync(spriteDBPath, 'utf8'));
            console.log('DBDAATA',Sprites.dbData);

            /* CLEAN UP THE TILE FILE PATHS */
            Object.keys(Sprites.dbData).forEach((key) => {
                Sprites.dbData[key].path = Sprites.dbData[key].path.replace('./tiles/', '');
            });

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
const __sprites__ = new Sprites();