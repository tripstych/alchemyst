import { MapSchema, Schema, type } from "@colyseus/schema";
import { Alchemy } from "./Alchemy";
// import { StatusEffect } from './StatusEffect';
import { _Object } from "./_Object";

export class EntityObject extends _Object {

    private _state: string = "idle";
    private _state_data: any;
    object_id: string = "";

    // warrior, mage, etc
    class: string[] = [];
    // based on XP 
    level: number = 1;
    xp: number = 0;
    // tile position
    x: number = 0;
    y: number = 0;
    // stats
    /* A number calculated from the weight of the entity's inventory with a default of 60 as the entity's own weight in kg */
    burden: number = 60;
    speed: number = 0;
    strength: number = 0;
    dexterity: number = 0;
    constitution: number = 0;
    intelligence: number = 0;
    charisma: number = 0;
    wisdom: number = 0;

    equipment: MapSchema<string> = new MapSchema();
    inventory: MapSchema<string> = new MapSchema();

    /* tells the spawn service to randomize entity stats */
    hit_points: number = -1;

    // to be recalculated with XP
    max_points: number = 0;
    armor_class: number = 0;
    // equipement related stuff 
    main_weapon: string = "";
    main_weapon_type: string = "";
    initiative_bonus: number = 0;
    main_weapon_damage: number = 0;
    main_weapon_attack_bonus: number = 0;
    // @type({ map: "string" }) equipment: MapSchema<string> = new MapSchema();
    // @type({ map: "string" }) inventory: MapSchema<string> = new MapSchema();

    // ==================== MANA SYSTEM ====================
    current_mana: Alchemy;
    // 64 is the unchanging 'magic' number throughout the spell system
    max_mana: Alchemy = new Alchemy(64, 64, 64, 64);
    mana_bonus: Alchemy = new Alchemy(0, 0, 0, 0);

    // ==================== STATUS EFFECTS ====================
    // statusEffects: MapSchema<StatusEffect> = new MapSchema<StatusEffect>();

    // ==================== STATUS FLAGS ====================
    movement_disabled: boolean = false;  // stun, root, freeze, stone
    silenced: boolean = false;  // can't cast spells
    disarmed: boolean = false;  // can't use weapon attacks
    blinded: boolean = false;  // reduced accuracy

    constructor(dictionaryKey: string) {
        super(dictionaryKey);
        this.equipment = new MapSchema<string>();
        const slots = ["head", "neck", "shoulders", "chest", "body", "waist", "leftarm", "rightarm", "hands", "leftring", "rightring", "feet", "mainhand", "offhand", "ranged", "ammo", "back", "quiver"]
        for (const slot of slots) {
            this.equipment.set(slot, '{}');
        }
        this.inventory.set('empty', JSON.stringify({ id: 'null' }));

        // Generate unique object_id
        this.object_id = `${dictionaryKey}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    getState(): any {
        return { state: this._state, data: this._state_data };
    }

    setState(state: string, data: any) {
        this._state = state;
        this._state_data = data;
    }

    updateInventory() {
        this.inventory = new MapSchema();
        this.getChildren().forEach((gameObject: _Object) => {
            this.inventory.set(gameObject.id, JSON.stringify({ id: gameObject.id }));
        });
        // console.log("inventory updated",this.inventory.entries());
    }

    getInventoryData(): Array<{ id: string, data: any }> {
        return this.getChildren();
    }

    equip(area: string, data: object) {
        this.equipment.set(area, JSON.stringify(data));
    }

    updateBurden() {
        let totalWeight = 0;
        this.burden = 0;
        this.getChildren().forEach((gameObject: _Object) => {
            const weight = gameObject?.data?.item?.weight;
            totalWeight += weight;
        });
        this.burden = totalWeight;
    }


}

export class Player extends EntityObject {
    // @type({ map: "string" }) equipment: MapSchema<string> = new MapSchema();
    // @type({ map: "string" }) inventory: MapSchema<string> = new MapSchema();
    constructor() {
        super("player");
        this.type = "player";
    }

}
export class Enemy extends EntityObject {

    constructor(dictionaryKey: string) {
        super(dictionaryKey);
        this.type = "enemy";
    }

}