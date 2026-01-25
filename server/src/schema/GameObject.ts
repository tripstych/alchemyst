import _ from "lodash";
import { MapSchema, Schema, type } from "@colyseus/schema";
import md5 from 'md5';
import { Dictionary, DictionaryElement } from "./Dictionary";
import { uniqueId } from "lodash";
import { Random } from "../services/Random";

import { Needle } from "./Needle";
import { SpriteDB } from "./SpriteDB";

/**
 * GameObject - A unified representation for both terrain and game objects on the map.
 * GameObjects are placed in Cells and use a sprite lookup pattern for rendering.
 * Eliminated the artificial split between terrain tiles and game objects - everything is a GameObject.
 */
export class GameObject extends Schema {
    /** Unique identifier generated from timestamp hash */
    id: string = "";
    private _tag: string = "";
    public get tag(): string {
        return this._tag;
    }
    public set tag(value: string) {
        this._tag = value;
    }
    data: object = {};
    type: string = "";//player,enemy,npc
    lookup: string = "";
    spritePath: string = "";
    $constructor_name:string = "";
    private _ownedItems:MapSchema<GameObject> = new MapSchema<GameObject>();

    /** Sprite lookup pattern: "pattern1,pattern2@index" - patterns are comma-separated, @index specifies exact sprite.
     *  Without @index, a random matching sprite is selected from SpriteDB */

    /**
     * Creates a new GameObject
     * @param {string} [tag] - Display name for the game object
     * @param {string} [spriteLookup] - Sprite lookup pattern for sprite resolution
     * @param {object} [data] - Custom data object for storing additional properties
     */
    constructor(tag?: string, spriteLookup?: string, dictionaryLookup?:string) {
        super();
        // Generate truly unique ID: timestamp + random value to prevent collisions
        this.id = tag+"_"+md5(uniqueId());
        this.tag = tag || "";
        this.lookup = spriteLookup || "";
        this.data = {};
        if (!tag) {
            console.warn("GameObject has no name");
            console.trace();
        }

        this.$constructor_name = this.constructor.name;

        if (spriteLookup) {
            const afterat = spriteLookup.replace(/.*\@/,'');
            const go = spriteLookup.replace(/\@.*/,'');
            const matches = Needle.needle(go.split(','), SpriteDB.spriteDb.keys());
            const at = /^\d+$/.test(afterat) ? parseInt(afterat) : new Random().integer(0, (matches?.length || 1) - 1);

            // Get the sprite ID and resolve to actual sprite
            const spriteId = matches[at];
            const sprite = SpriteDB.spriteDb.get(spriteId);

            if (sprite) {
                // Store the fixed sprite path on the GameObject
                this.spritePath = sprite.tile_path;
            }
        }
        if (dictionaryLookup) {
            const element = Dictionary.find(dictionaryLookup);
            Object.assign(this.data,element);
        }

    }

    addItem(gameObject:GameObject) {
        this._ownedItems.set(gameObject.id,gameObject);
    }

    getItems() {
        return this._ownedItems;
    }

    getItem(id:string) {
        return this._ownedItems.get(id);
    }

}


/*
export class GameObject extends Schema {
    id: string = "";
    // token is often translated into type
    alias: string = "";
    name: string = "";
    tag: string = "object";
    objecData: any;
    parent: string | null = null;
    children: string[] = [];
    static objectRegistry: MapSchema = new MapSchema();
    static object_ids: string[] = [];

    constructor(dictionaryKey?:string) {
        super();
        if (dictionaryKey) {
            new Dictionary();
            if (Dictionary.elements.has(dictionaryKey)) {
                this.objecData = Dictionary.elements.get(dictionaryKey);
            }
        }
        this.id = md5(new Date().getTime().toString());
        this.name = this.constructor.name;
        this.tag = dictionaryKey;
        if (this.tag=='ally') {
            this.alias = 'player';
        }
        if (this.tag == 'enemy' || this.tag == 'player') {
            this.alias = this.tag;
        }
        GameObject.object_ids.push(this.id);
        GameObject.objectRegistry.set(this.id,this);
    }

    static clearObjectRegistry():void {
        GameObject.objectRegistry.clear();
        GameObject.object_ids = [];
    }

    static getObjects() {
        return GameObject.objectRegistry;
    }

    static _(objectId:string) {
        return GameObject.getObjectById(objectId);
    }

    static getObjectById(objectId:string) {
        return GameObject.objectRegistry.get(objectId);
    }

    getObjects() {
        const obj: any = {};
        for (const key in this) {
            if (this.hasOwnProperty(key) && !key.startsWith('_') && key !== 'constructor') {
                obj[key] = this[key];
            }
        }
        return obj;
    }

    addChild(child: GameObject): void {
        if (!this.children.includes(child.id)) {
            this.children.push(child.id);
            child.parent = this.id;
            GameObject.objectRegistry.set(child.id,child);
        }
    }

    removeChild(childId: string): void {
        this.children = this.children.filter(id => id !== childId);
        const child = GameObject.getObjectById(childId);
        if (child) {
            child.parent = null;
        }
        GameObject.objectRegistry.delete(child.id);
    }

    getChildren(): GameObject[] {
        return this.children
            .map(id => GameObject.getObjectById(id))
            .filter(obj => obj !== undefined) as GameObject[];
    }

    getParent(): GameObject | null {
        if (!this.parent) return null;
        return GameObject.getObjectById(this.parent) as GameObject || null;
    }

}

export class __ extends GameObject { }
*/