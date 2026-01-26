import { EntityObject } from "../schema/EntityObject";
import { Graph } from "../schema/Graph";
import { CombatService } from "./combat/CombatService";
import { Behaviours } from "./Behaviours";

/**
 * Defines the context available to behavior template functions
 */
export interface BehaviorContext {
  entity: EntityObject;
  target?: EntityObject;
  map?: Graph;
  combatService?: CombatService;
  params: Record<string, any>;
  [key: string]: any; // Allow custom properties
}

/**
 * Defines a state and its execution logic
 */
export interface StateDefinition {
  handler: string; // Name of function in Behaviours service
  args: (ctx: BehaviorContext) => any[]; // Arguments to pass to handler
  transitions?: Record<string, string>; // onEvent -> nextState
  onEnter?: (ctx: BehaviorContext) => void; // Called when entering state
  onExit?: (ctx: BehaviorContext) => void; // Called when leaving state
  onFail?: {
    handler: string;
    args: (ctx: BehaviorContext) => any[];
  }; // Fallback behavior if handler fails
}

/**
 * Defines global transitions (checked every tick)
 */
export interface GlobalTransitions {
  [stateName: string]: (ctx: BehaviorContext) => boolean;
}

/**
 * Defines the template structure
 */
export interface BehaviorTemplate {
  id: string;
  parameters: Record<string, any>;
  states: Record<string, StateDefinition>;
  globalTransitions: GlobalTransitions;
  initialize?: (ctx: BehaviorContext) => void;
  cleanup?: (ctx: BehaviorContext) => void;
}

/**
 * Runtime instance of a behavior template for a specific entity
 */
export class BehaviorInstance {
  private template: BehaviorTemplate;
  private context: BehaviorContext;
  private currentState: string;
  private loopHandle: NodeJS.Timeout | null = null;
  private running = false;

  constructor(template: BehaviorTemplate, entity: EntityObject, config: Partial<BehaviorContext>) {
    this.template = template;
    this.context = {
      entity,
      params: template.parameters,
      ...config
    };

    // Determine initial state from global transitions
    let initialState = "idle";
    for (const [stateName, transition] of Object.entries(template.globalTransitions)) {
      if (transition(this.context)) {
        initialState = stateName;
        break;
      }
    }
    this.currentState = initialState;
  }

  /**
   * Start the behavior loop
   */
  start(): void {
    if (this.running) return;

    this.running = true;

    // Call initialize hook
    if (this.template.initialize) {
      this.template.initialize(this.context);
    }

    // Start state machine loop
    this.runLoop();
  }

  /**
   * Stop the behavior loop and cleanup
   */
  stop(): void {
    if (!this.running) return;

    this.running = false;

    // Clear the timeout
    if (this.loopHandle) {
      clearTimeout(this.loopHandle);
      this.loopHandle = null;
    }

    // Call state onExit if defined
    const stateConfig = this.template.states[this.currentState];
    if (stateConfig?.onExit) {
      stateConfig.onExit(this.context);
    }

    // Call template cleanup hook
    if (this.template.cleanup) {
      this.template.cleanup(this.context);
    }
  }

  /**
   * Main behavior loop - evaluates transitions and executes state handler
   */
  private runLoop = async (): Promise<void> => {
    if (!this.running) return;

    try {
      // Check global transitions
      let newState = this.currentState;
      for (const [stateName, transition] of Object.entries(this.template.globalTransitions)) {
        if (transition(this.context)) {
          newState = stateName;
          break;
        }
      }

      // Handle state transition
      if (newState !== this.currentState) {
        const oldState = this.currentState;
        const oldConfig = this.template.states[oldState];
        const newConfig = this.template.states[newState];

        // Call onExit for old state
        if (oldConfig?.onExit) {
          oldConfig.onExit(this.context);
        }

        this.currentState = newState;

        // Call onEnter for new state
        if (newConfig?.onEnter) {
          newConfig.onEnter(this.context);
        }
      }

      // Execute current state handler
      const stateConfig = this.template.states[this.currentState];
      if (stateConfig) {
        const handlerFunc = (Behaviours as any)[stateConfig.handler];
        if (!handlerFunc) {
          console.error(`⚠️ Behavior handler '${stateConfig.handler}' not found in Behaviours service`);
          return;
        }

        const args = stateConfig.args(this.context);
        const result = await handlerFunc.apply(Behaviours, args);

        // Check if still running after async handler completes (prevents race condition with stop())
        if (!this.running) return;

        // Check state-specific transitions
        if (result && stateConfig.transitions) {
          for (const [event, targetState] of Object.entries(stateConfig.transitions)) {
            if (result[event]) {
              // Special handling for patrol waypoint cycling
              if (event === 'arrived' && targetState === 'patrol' && this.currentState === 'patrol') {
                // Cycle to next waypoint
                this.context.currentWaypointIndex = (this.context.currentWaypointIndex + 1) % this.context.waypoints.length;
              }

              // Update state (may be same as current)
              const oldState = this.currentState;
              this.currentState = targetState;

              // Only call onEnter if state actually changed
              if (targetState !== oldState) {
                const newConfig = this.template.states[targetState];
                if (newConfig?.onEnter) {
                  newConfig.onEnter(this.context);
                }
              }
              break;
            }
          }
        }

        // Handle failure with fallback
        if (result && !result.success && stateConfig.onFail) {
          const fallbackFunc = (Behaviours as any)[stateConfig.onFail.handler];
          if (fallbackFunc) {
            const fallbackArgs = stateConfig.onFail.args(this.context);
            await fallbackFunc.apply(Behaviours, fallbackArgs);
          }
        }
      }
    } catch (err) {
      console.error(`⚠️ Behavior error: ${err}`);
    }

    // Schedule next tick
    if (this.running) {
      const tickInterval = this.context.params.tickInterval || 500;
      this.loopHandle = setTimeout(this.runLoop, tickInterval);
    }
  };

  /**
   * Get current state (for debugging)
   */
  getCurrentState(): string {
    return this.currentState;
  }

  /**
   * Get template (for debugging)
   */
  getTemplate(): BehaviorTemplate {
    return this.template;
  }
}

/**
 * BehaviorService - Singleton registry for behavior templates and instances
 * Manages lifecycle of behaviors across all entities
 */
export class BehaviorService {
  private static templates: Map<string, BehaviorTemplate> = new Map();
  private static instances: Map<string, BehaviorInstance[]> = new Map(); // entityId -> instances

  /**
   * Register a behavior template
   */
  static registerTemplate(template: BehaviorTemplate): void {
    BehaviorService.templates.set(template.id, template);
    console.log(`📋 Registered behavior template: ${template.id}`);
  }

  /**
   * Attach a behavior template to an entity
   * Creates a BehaviorInstance and starts its execution loop
   */
  static attach(
    entity: EntityObject,
    templateId: string,
    config: Partial<BehaviorContext> = {}
  ): BehaviorInstance {
    const template = BehaviorService.templates.get(templateId);
    if (!template) {
      throw new Error(`Behavior template '${templateId}' not found`);
    }

    const instance = new BehaviorInstance(template, entity, config);
    instance.start();

    // Track instance for cleanup
    if (!BehaviorService.instances.has(entity.id)) {
      BehaviorService.instances.set(entity.id, []);
    }
    BehaviorService.instances.get(entity.id)!.push(instance);

    console.log(`🎯 Behavior attached to ${entity.tag}: ${templateId}`);
    return instance;
  }

  /**
   * Detach all behaviors from an entity (called on entity death)
   * Stops all instances and runs cleanup hooks
   */
  static detach(entityId: string): void {
    const instances = BehaviorService.instances.get(entityId);
    if (!instances) return;

    for (const instance of instances) {
      instance.stop();
    }

    BehaviorService.instances.delete(entityId);
    console.log(`🛑 All behaviors detached from entity: ${entityId}`);
  }

  /**
   * Get active behavior instances for an entity (for debugging)
   */
  static getInstances(entityId: string): BehaviorInstance[] {
    return BehaviorService.instances.get(entityId) || [];
  }

  /**
   * Check if an entity has active behaviors
   */
  static hasActiveBehaviors(entityId: string): boolean {
    return BehaviorService.instances.has(entityId);
  }

  /**
   * Reset all behaviors (for testing/shutdown)
   */
  static resetAll(): void {
    for (const instances of BehaviorService.instances.values()) {
      for (const instance of instances) {
        instance.stop();
      }
    }
    BehaviorService.instances.clear();
    console.log(`🔄 All behaviors reset`);
  }
}
