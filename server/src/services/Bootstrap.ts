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

class ActionCycle {
    private actions: Action[];
    private currentIndex = 0;
    private running = false;

    constructor(actions: Action[]) {
        this.actions = actions;
    }

    start() {
        console.log(`🔄 ActionCycle.start() - ${this.actions.length} actions`);
        this.running = true;
        this.runNext();
    }

    private runNext() {
        if (!this.running) return;

        const action = this.actions[this.currentIndex];
        action.reset().whenCompleted(() => {
            this.currentIndex = (this.currentIndex + 1) % this.actions.length;
            setTimeout(() => this.runNext(), 100);
        });
        action.start();
    }

    stop() {
        this.running = false;
    }
}

export class Bootstrap {
    constructor() {
    }
    build(state:MyState) {
        console.log(" 🎶 🥾  🎶 🥾  🎶 🥾  🎶 🥾  🎶 🥾  🎶 🥾 🎶 🥾 ");
        console.log("✨ AUTO_RESTORE ENABLED - Player HP restored when < 1");
        console.log("📊 Using Graph-based map system");
        /* -----------------------------------------*/
        console.log("Initialized: state.map = new Graph(64,64)")
        state.map = new Graph(64, 64);
        console.log("Initialized: state.viewMap = new Graph(17,17)")
        state.viewMap = new Graph(17, 17);
        // Initialize dungeon layout with walls and floors
        // EVERY cell should contain an object
        dh.drawRect(state.map, 0, 0, 63, 63, "wall", "wall", 0);

        dh.drawRect(state.map, 4, 4, 30, 30, "wall", "floor", 1);

        const player = new EntityObject("player","human,player,m@0");
        EntityService.setPlayer(player);

        EntityService.randomizeStats(player);

        const guard = new EntityObject("enemy_guard","mon,troll@0")
        EntityService.randomizeStats(guard);


        const spear = new EntityObject("weapon_spear","weapon,spear@0","spear.n.01")

        // Spawn entities
        EntityService.spawn(player, state.map);

        EntityService.spawn(guard, state.map);

        const cell = state.map.get(player.x,player.y);

        const paths=[];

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
     * Uses Behaviours service for clean, reusable logic
     */
    private setupGuardBehavior(guard: EntityObject, player: EntityObject, map: Graph) {
        console.log(`🛡️  setupGuardBehavior called`);
        const DETECTION_RANGE = 5;
        const MELEE_RANGE = 1.5;

        const combatService = new CombatService();
    
        combatService.registerEntity(player);
        combatService.registerEntity(guard);

        // Patrol waypoints - find random free cells for patrol
        const waypoints = [map.getFreeCell(),map.getFreeCell(),map.getFreeCell(),map.getFreeCell()];
        let currentWaypointIndex = 0;
        let fleeing = false;

        // Determine what state the guard should be in
        const getState = (): 'combat' | 'chase' | 'patrol' | 'flee' => {
            // Threat check takes priority
            if (Behaviours.assessThreat(guard, [player], 0.3)) {
                fleeing = true;
                return 'flee';
            }

            // If was fleeing but threat passed, stop fleeing
            if (fleeing) {
                fleeing = false;
            }

            const dist = EntityService.distance(guard, player);
            if (dist <= MELEE_RANGE) return 'combat';
            if (dist < DETECTION_RANGE) return 'chase';
            return 'patrol';
        };

        // State handlers: map state to behavior function
        const stateHandlers: Record<'combat' | 'chase' | 'patrol' | 'flee', () => Promise<void>> = {
            combat: async () => {
                if (!combatService.areFighting(guard.id, player.id)) {
                    combatService.engage(guard.id, player.id);
                    console.log(`🔥 Guard engaged in combat!`);
                }
                await Behaviours.attack(guard, player, combatService);
            },

            chase: async () => {
                await Behaviours.chase(guard, player, map);
            },

            patrol: async () => {
                const waypoint = waypoints[currentWaypointIndex];
                const arrived = await Behaviours.moveTo(guard, waypoint.x, waypoint.y, map);
                if (arrived.arrived) {
                    currentWaypointIndex = (currentWaypointIndex + 1) % waypoints.length;
                }
            },

            flee: async () => {
                // Panic run first, chain to wall follow if blocked
                const panicResult = await Behaviours.panicRun(guard, map);

                if (!panicResult.fled) {
                    // Hit wall, switch to wall following
                    await Behaviours.followWall(guard, map);
                }
            }
        };

        // State machine: execute behavior based on current state
        const executeBehavior = async () => {
            const state = getState();
            await stateHandlers[state]();
        };

        // Run state machine in continuous loop
        const runLoop = () => {
            executeBehavior().then(() => {
                setTimeout(runLoop, 500);
            });
        };
        runLoop();
    }
}