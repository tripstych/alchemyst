import { MapSchema } from "@colyseus/schema";
import { Alchemy } from "./Alchemy";
import { GameObject } from "./Graph";

export class EntityObject extends GameObject {

    private _state: string = "idle";
    private _state_data: any;
    object_id: string = "";

    tag: string = "entity";

    x:number;
    y:number;
    // Gets set when we use Tile.addObjectId(entityObject.id)
    updatePosition(x:number,y:number) {
        this.x = x;
        this.y = y;
    }

    type: string = "";//player,enemy,npc

    // TODO:  REDACT - Use new gameobject creation methods using lookup
    alias: string = "";//player,enemy,npc

    $constructor_name:string = "";

    // warrior, mage, etc
    class: string[] = [];
    // based on XP 
    level: number = 1;
    xp: number = 0;
    // tile position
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

    constructor(tag: string,lookupKey?: string, data?: Object) {
        super(tag,lookupKey);
        this.equipment = new MapSchema<string>();
        const slots = ["head", "neck", "shoulders", "chest", "body", "waist", "leftarm", "rightarm", "hands", "leftring", "rightring", "feet", "mainhand", "offhand", "ranged", "ammo", "back", "quiver"]
        for (const slot of slots) {
            this.equipment.set(slot, '{}');
        }
        this.tag = tag;
        this.object_id = `${lookupKey}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        this.$constructor_name = this.constructor.name;

        Object.assign(this,data);
    }

    toObject() {
        const obj = {
            stats: {
                strength: this.strength
            },
            inventory: this.getChildren()
        }
        return obj;
    }

    getState(): any {
        return { state: this._state, data: this._state_data };
    }

    setState(state: string, data: any) {
        this._state = state;
        this._state_data = data;
    }

    private children: GameObject[];

    getChildren(): GameObject[] {
       return this.children; 
    }

    /* TODO: reconsider having these function here rather than encapsulated in a service */
    /*
    randomizeStats() {
        const rand = new Random();
        const rando = "speed,strength,dexterity,constitution,intelligence,charisma,wisdom";
        const arando = rando.split(",")
        for (const prop of arando) {
            (this as any)[prop] = rand.integer(10, 20);
        }
        this.class.push(rand.pick(GameConfig.entityClasses));
        this.calculateMaxHp();
    }

    calculateMaxHp(): void {
        if (this.class.length == 0) {
            console.error("caclulateMaxHp called before this.entityClass is set");
            console.trace();
            return;
        }

        const BASE_HP = 16;

        // 1. Constitution Contribution (50% of Con)
        // Range: 0 to 32
        const conBonus = Math.floor((this.constitution || 10) / 2);

        // 2. Class Scaling
        let classMultiplier = 2; // Default (Mage/Generic)
        if (this.class && this.class.includes("warrior")) {
            classMultiplier = 4;
        } else if (this.class && this.class.includes("cleric")) {
            classMultiplier = 3;
        }

        const levelBonus = (this.level || 1) * classMultiplier;

        // 3. Total Calculation
        let total = BASE_HP + conBonus + levelBonus;

        // 4. The Hard Cap (1-64 System)
        this.hit_points = Math.min(64, total);
        this.max_points = this.hit_points;

        // Ensure at least 1 HP
        this.hit_points = Math.max(1, this.hit_points);
    }

    updateInventory() {
        this.inventory = new MapSchema();
        this.getChildren().forEach((gameObject: GameObject) => {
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
        this.getChildren().forEach((gameObject: GameObject) => {
            const weight = gameObject?.data?.item?.weight;
            totalWeight += weight;
        });
        this.burden = totalWeight;
    }

    */
}

export class Player extends EntityObject {

    constructor(dictionaryKey: string) {
        super(dictionaryKey);
        this.tag = "player";
    }

}

export class Enemy extends EntityObject {

    constructor(dictionaryKey: string) {
        super(dictionaryKey);
        this.tag = "enemy";
    }

}

