import { Schema, MapSchema, type } from "@colyseus/schema";
import md5 from 'md5';
import { Dictionary, DictionaryElement } from "./Dictionary";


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