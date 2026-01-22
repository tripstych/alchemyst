// import { MyRoom } from "../rooms/MyRoom";
import { DungeonHelper as dh } from "./DungeonHelper";
import { EntityObject } from "../schema/EntityObject";
import { EntityService } from "../services/EntityService";
import { MyState } from "../schema/MyState";
import { Tile, TileGrid } from "../schema/TileGrid";
import { Action, ActionState, Condition, ActionEventBus } from "./Action";
import { Behaviours } from "./Behaviours";
import { CombatService, DamageType } from "./combat";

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
        /* -----------------------------------------*/
        console.log("Initialized: state.map = new TileGrid(32,32)")
        state.map = new TileGrid(64,64);
        console.log("Initialized: state.viewMap = new TileGrid(16,16)")
        state.viewMap = new TileGrid(17,17);

        const player = new EntityObject("player");
        EntityService.setPlayer(player);

        EntityService.randomizeStats(player);

        const guard = new EntityObject("guard")
        EntityService.randomizeStats(guard);

        dh.drawRect(state.map, 0,0, 31, 31, "wall", "wall", 0 );


        dh.drawRect(state.map, 4,4, 30, 30, "wall", "floor", 1 ); // 18-4

        EntityService.spawn(player, state.map);
        EntityService.spawn(guard, state.map);


        // Initialize guard NPC behavior action queue
        Action.setDefaultMinDuration(200);
        this.setupGuardBehavior(guard, player, state.map);
        this.startCycle(state,player);
        return player;
    }

    startCycle(state:MyState,player:EntityObject) {
        setInterval(()=>{
            TileGrid.copyView(state.map, state.viewMap, player.x, player.y);
        },100);
    }

    /**
     * Set up action queue for guard NPC with patrol, alert, and chase behaviors
     * Uses reusable Behaviours class for game logic
     * Implements actual combat using CombatService when in melee range
     */
    private setupGuardBehavior(guard: EntityObject, player: EntityObject, map: TileGrid) {
        console.log(`🛡️  setupGuardBehavior called`);
        const DETECTION_RANGE = 5;
        const MELEE_RANGE = 1.5; // Adjacent tiles (diagonal counts)

        // Initialize combat service
        const combatService = new CombatService();
        combatService.registerEntity(player);
        combatService.registerEntity(guard);

        const A = map.getFreeTile();
        const B = map.getFreeTile();
        const C = map.getFreeTile();
        const waypoints = [
            { x:A.x, y:A.y },
            { x:B.x, y:B.y },
            { x:C.x, y:C.y }
        ];

        let currentWaypointIndex = 0;

        // Single unified action that handles patrol, detect, chase, and combat
        const guardBehaviorAction = new Action({
            type: 'guard_behavior',
            npcId: 'guard_01',
            handler: async (ctx) => {
                const dist = EntityService.distance(guard, player);

                // Adjacent - engage in melee combat
                if (dist <= MELEE_RANGE) {
                    console.log(`⚔️  Guard in melee range! Distance: ${dist.toFixed(1)}`);

                    // Engage if not already fighting
                    if (!combatService.areFighting(guard.object_id, player.object_id)) {
                        combatService.engage(guard.object_id, player.object_id);
                        console.log(`🔥 Guard engaged player in combat!`);
                    }

                    // Execute attack
                    const attackResult = combatService.executeAttack(
                        guard.object_id,
                        player.object_id,
                        DamageType.PHYSICAL
                    );

                    if (attackResult) {
                        console.log(`💥 Guard hit! Dealt ${attackResult.damageDealt} damage. Player HP: ${attackResult.targetCurrentHp}/${player.max_points}`);
                        if (attackResult.isDefeated) {
                            console.log(`💀 Player defeated!`);
                        }
                    } else {
                        console.log(`❌ Guard missed!`);
                    }

                    return { state: 'combat', distance: dist };
                }

                // Player detected - chase
                if (dist < DETECTION_RANGE) {
                    console.log(`🏃 Guard chasing player! Distance: ${dist.toFixed(1)}`);
                    console.log(`   Guard pos: (${guard.x},${guard.y}), Player pos: (${player.x},${player.y})`);
                    const moved = EntityService.moveToward(guard, player.x, player.y, map);
                    if (moved) {
                        console.log(`✅ Guard moved to (${guard.x}, ${guard.y})`);
                    } else {
                        console.log(`⛔ Guard blocked, cannot move toward player`);
                    }
                    return { state: 'chasing', distance: dist };
                }

                // Out of range - patrol
                console.log(`🚶 Guard patrolling. No player detected (dist: ${dist.toFixed(1)})`);

                const waypoint = waypoints[currentWaypointIndex];
                const atWaypoint = EntityService.isAt(guard, waypoint.x, waypoint.y);

                if (atWaypoint) {
                    // Move to next waypoint
                    currentWaypointIndex = (currentWaypointIndex + 1) % waypoints.length;
                    console.log(`✅ Reached waypoint, moving to next (${waypoints[currentWaypointIndex].x}, ${waypoints[currentWaypointIndex].y})`);
                }

                // Move one step toward current waypoint
                const moved = EntityService.moveToward(guard, waypoint.x, waypoint.y, map);
                if (moved) {
                    console.log(`⬜ Guard patrolling, moved to (${guard.x}, ${guard.y})`);
                }

                return { state: 'patrol', distance: dist };
            }
        });

        // Run the behavior action in a continuous loop
        const runBehavior = () => {
            guardBehaviorAction.reset().whenCompleted(() => {
                setTimeout(() => runBehavior(), 100);
            });
            guardBehaviorAction.start();
        };
        runBehavior();
    }
}