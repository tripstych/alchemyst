import { Schema, MapSchema, type } from "@colyseus/schema";
import md5 from 'md5';

export class _Object extends Schema {
    id: string = "";
    type: string = "";
    name: string = "";
    tags: string = "";
    data: any;
    parent: string | null = null;
    children: string[] = [];
    static objectRegistry: MapSchema = new MapSchema();
    static object_ids: string[] = [];

    constructor(dictionaryKey:string) {
        super();
        this.id = md5(new Date().getTime().toString());
        this.name = this.constructor.name;
        this.type = dictionaryKey;
        _Object.object_ids.push(this.id);
        _Object.objectRegistry.set(this.id,this);
    }

    static getObjectById(objectId:string) {
        return _Object.objectRegistry.get(objectId);
    }

    getObject() {
        const obj: any = {};
        for (const key in this) {
            if (this.hasOwnProperty(key) && !key.startsWith('_') && key !== 'constructor') {
                obj[key] = this[key];
            }
        }
        return obj;
    }

    addChild(child: _Object): void {
        if (!this.children.includes(child.id)) {
            this.children.push(child.id);
            child.parent = this.id;
        }
    }

    removeChild(childId: string): void {
        this.children = this.children.filter(id => id !== childId);
        const child = _Object.getObjectById(childId);
        if (child) {
            child.parent = null;
        }
    }

    getChildren(): _Object[] {
        return this.children
            .map(id => _Object.getObjectById(id))
            .filter(obj => obj !== undefined) as _Object[];
    }

    getParent(): _Object | null {
        if (!this.parent) return null;
        return _Object.getObjectById(this.parent) as _Object || null;
    }
}