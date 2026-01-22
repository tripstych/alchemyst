import { Schema, type } from "@colyseus/schema";

export class Alchemy extends Schema {
    earth:number = 0;
    fire:number = 0;
    water:number = 0;
    air:number = 0;
    constructor(earth:number,water:number,fire:number,air:number) {
        super();
        this.earth = earth;
        this.fire = fire;
        this.water = water;
        this.air = air;
    }
    set(element: string, value: number): number {
        return (this as any)[element] = value;
    }
    get(element: string): number {
        return (this as any)[element] ?? -1;
    }
};

