import { GameConfig as Config } from "../config/GameConfig";

// (()=>{
//     const c=Config;const s=process.stdout.write; const _c=console;
//     const _log = _c.log; _c.log = function(...d): any {
//     if (c.DEBUG===true) { s(d.toString()); s("\n"); }
// }})();

// import { MyRoom } from "../rooms/MyRoom";
import { DungeonHelper as dh } from "./DungeonHelper";
import { EntityObject } from "../schema/EntityObject";
import { EntityService } from "../services/EntityService";
import { MyState } from "../schema/MyState";
import { Graph } from "../schema/Graph";
import { Action, ActionState, Condition, ActionEventBus } from "./Action";
import { Behaviours } from "./Behaviours";
import { CombatService, DamageType } from "./combat";
import { GameObject } from "../schema/GameObject";
import { BehaviorService } from "./BehaviorService";
import { GuardBehaviorTemplate } from "../templates";

export class Bootstrap {
    constructor() {

    }
    build(state:MyState) {
        console.log(" 🎶 🥾  🎶 🥾  🎶 🥾  🎶 🥾  🎶 🥾  🎶 🥾 🎶 🥾 ");
        console.log("✨ AUTO_RESTORE ENABLED - Player HP restored when < 1");
        console.log("📊 Using Graph-based map system");
        /* -----------------------------------------*/
        console.log("Initialized: state.map = new Graph(64,64)")
        state.map = new Graph(64, 64,'mainMap');
        console.log("Initialized: state.viewMap = new Graph(17,17)")
        state.viewMap = new Graph(17, 17, 'viewMap');
        // Initialize dungeon layout with walls and floors
        // EVERY cell should contain an object
        dh.drawRect(state.map, 0, 0, 63, 63, "wall", "wall", 0);
        dh.drawRect(state.map, 4, 4, 30, 30, "wall", "floor", 1);

        const player = new EntityObject("player","human,player,m@0");
        EntityService.setPlayer(player);

        EntityService.randomizeStats(player);

        const guard = new EntityObject("enemy_troll_guard","mon,troll@0")
        EntityService.randomizeStats(guard);


        const spear = new EntityObject("weapon_spear","weapon,spear@0","spear.n.01")

        // Spawn entities
        EntityService.spawn(player, state.map);
        player.addItem(spear);

        EntityService.spawn(guard, state.map);
        guard.addItem(spear);

        const cell = state.map.get(player.x,player.y);

        const paths=[];

        // Register behavior templates
        BehaviorService.registerTemplate(GuardBehaviorTemplate);

        // Initialize guard NPC behavior action queue
        Action.setDefaultMinDuration(200);
        this.setupGuardBehavior(guard, player, state.map);
        this.startCycle(state, player);
        return player;
    }

    startCycle(state: MyState, player: EntityObject) {
        setInterval(() => {
            Graph.createView(state.map as Graph, state.viewMap as Graph, player.x, player.y);
        }, 100);
    }

    /**
     * Set up guard NPC with state-based combat behavior
     * Uses BehaviorService and data-driven templates
     */
    private setupGuardBehavior(guard: EntityObject, player: EntityObject, map: Graph) {
        console.log(`🛡️  setupGuardBehavior called`);

        const combatService = new CombatService();
        combatService.registerEntity(player);
        combatService.registerEntity(guard);

        // Attach guard behavior template to guard entity
        BehaviorService.attach(guard, "guard_combat_patrol", {
            target: player,
            map,
            combatService
        });
    }
}
lolololfjjjjjjjjjjjjff