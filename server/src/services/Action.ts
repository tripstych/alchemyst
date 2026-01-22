import md5 = require('md5');
import { EventEmitter2 } from 'eventemitter2';

// ============================================================================
// TYPE DEFINITIONS (Phase 2)
// ============================================================================

/**
 * Represents a 2D position with x and y coordinates
 */
export interface Position {
    x: number;
    y: number;
}

/**
 * Represents a game entity with position and other properties
 */
export interface EntityObject {
    position: Position;
    [key: string]: any;
}

/**
 * Payload structure for action events
 */
export interface Payload<T = any> {
    actionId: string;
    npcId?: string;
    actionType: string;
    timestamp: number;
    data: T;
    metadata?: {
        previousState?: ActionState;
        result?: any;
        error?: Error;
        triggeredBy?: string;
        [key: string]: any;
    };
}

// Backward compatibility alias
export type ActionEventPayload<T = any> = Payload<T>;

/**
 * Configuration for creating an Action
 */
export interface Config<TData = any> {
    type: string;
    npcId?: string;
    condition?: Condition;
    data?: TData;
    handler?: Handler<TData>;
    executor?: Handler<TData>; // Backward compatibility
    minDuration?: number; // Minimum execution time in milliseconds
}

// Backward compatibility alias
export type ActionConfig<TData = any> = Config<TData>;

/**
 * Execution context passed to action executors
 */
export interface Context<TData = any> {
    actionId: string;
    actionType: string;
    npcId?: string;
    data: TData;
    triggerEvent?: Payload;
    parentData?: any;
    entities?: Record<string, EntityObject>;
}

// Backward compatibility alias
export type ExecutionContext<TData = any> = Context<TData>;

/**
 * Event-based condition configuration
 */
export interface EventCondition {
    pattern: string;
    predicate?: (payload: Payload) => boolean;
    timeout?: number;
    once?: boolean;
}

/**
 * Configuration for the Condition class
 */
export interface ConditionConfig {
    value_a?: any;
    value_b?: any;
    operator?: string;
    eventCondition?: EventCondition;
}

/**
 * Function type for action handling
 * Can be a function or a template string that gets evaluated at execution time
 */
export type Handler<T = any> = ((context: Context<T>) => Promise<any>) | string;

// Backward compatibility aliases
export type Executor<T = any> = Handler<T>;
export type ActionExecutor<TData = any, TResult = any> = Handler<TData>;

/**
 * Action state enumeration
 */
export enum ActionState {
    REGISTERED = 'registered',
    WAITING = 'waiting',
    READY = 'ready',
    EXECUTING = 'executing',
    COMPLETED = 'completed',
    FAILED = 'failed',
    CANCELLED = 'cancelled'
}

// ============================================================================
// TEMPLATE RESOLVER - Evaluate template strings at execution time
// ============================================================================

/**
 * Resolve template strings like "${ctx.data.target}" at execution time
 * Evaluates the template with the provided context variables available
 */
function resolveTemplate(template: string, context: any): any {
    try {
        // Create a function that has access to context variables
        // Using Function constructor to safely evaluate the template
        const resolver = new Function('ctx', `return \`${template}\`;`);
        return resolver(context);
    } catch (error) {
        throw new Error(`Failed to resolve template "${template}": ${(error as Error).message}`);
    }
}

// ============================================================================
// ACTION EVENT BUS (Phase 1 - Singleton)
// ============================================================================

export class ActionEventBus {
    private static instance: EventEmitter2 | null = null;

    static getInstance(): EventEmitter2 {
        if (!ActionEventBus.instance) {
            ActionEventBus.instance = new EventEmitter2({
                wildcard: true,
                maxListeners: 0,
                newListener: false,
                removeListener: false
            });
        }
        return ActionEventBus.instance;
    }

    static reset(): void {
        if (ActionEventBus.instance) {
            ActionEventBus.instance.removeAllListeners();
            ActionEventBus.instance = null;
        }
    }
}

// ============================================================================
// ACTION SERVICE (Phase 6 - Updated)
// ============================================================================

export class ActionService {
    private static _functionRegistry: Map<string, Function> = new Map();

    static registerFunction(_name: string, _function: Function): void {
        this._functionRegistry.set(_name, _function);
    }

    static getFunction(name: string): Function | undefined {
        return this._functionRegistry.get(name);
    }

    static executeFunction(name: string, ...args: any[]): any {
        const fn = this._functionRegistry.get(name);
        if (!fn) {
            throw new Error(`Function '${name}' not found in registry`);
        }
        return fn(...args);
    }
}

// ============================================================================
// POSITION CLASS (Fixed typo from "Postion")
// ============================================================================

export class Position {
    x: number = 0;
    y: number = 0;

    constructor(x: number = 0, y: number = 0) {
        this.x = x;
        this.y = y;
    }
}

// ============================================================================
// CONDITION CLASS (Phase 3 - Enhanced)
// ============================================================================

export class Condition {
    value_a: any;
    value_b: any;
    operator?: string;
    eventCondition?: EventCondition;

    private ops: Record<string, (a: any, b: any) => boolean> = {
        '>': (a, b) => a > b,
        '<': (a, b) => a < b,
        '>=': (a, b) => a >= b,
        '<=': (a, b) => a <= b,
        '==': (a, b) => a === b,
        '===': (a, b) => a === b,
        '!=': (a, b) => a !== b,
        '!==': (a, b) => a !== b
    };

    constructor(config?: ConditionConfig) {
        if (config) {
            this.value_a = config.value_a;
            this.value_b = config.value_b;
            this.operator = config.operator;
            this.eventCondition = config.eventCondition;
        }
    }

    /**
     * Calculate Manhattan distance between two points
     */
    static manhattan_distance(point_a: Position, point_b: Position): number {
        return Math.abs(point_a.x - point_b.x) + Math.abs(point_a.y - point_b.y);
    }

    /**
     * Calculate Euclidean distance between two points
     */
    static distance(point_a: Position, point_b: Position): number {
        return Math.sqrt(
            Math.pow(point_b.x - point_a.x, 2) + Math.pow(point_b.y - point_a.y, 2)
        );
    }

    /**
     * Calculate distance between two entities or positions
     */
    private static calculateDistance(
        entity: EntityObject,
        target: string | EntityObject,
        context?: any
    ): number {
        const entityPos = entity.position || { x: 0, y: 0 };
        let targetPos: Position;

        if (typeof target === 'string') {
            const targetEntity = context?.entities?.[target];
            targetPos = targetEntity?.position || { x: 0, y: 0 };
        } else {
            targetPos = target.position || { x: 0, y: 0 };
        }

        return Condition.distance(entityPos, targetPos);
    }

    /**
     * Get a property from an object, supporting special syntax like 'distance_to:target'
     */
    static getProperty(object: any, property: string, context?: any): any {
        if (property.includes(':')) {
            const [type, target] = property.split(':');
            if (type === 'distance_to') {
                return Condition.calculateDistance(object as EntityObject, target, context);
            }
        }

        const parts = property.split('.');
        let result: any = object;

        for (const part of parts) {
            if (result === null || result === undefined) {
                return undefined;
            }
            result = result[part];
        }

        return result;
    }

    /**
     * Evaluate traditional conditions (value comparisons)
     */
    evaluate(context?: any): boolean {
        if (this.eventCondition) {
            return false; // Event conditions are handled separately
        }

        if (this.operator && this.value_a !== undefined && this.value_b !== undefined) {
            const opFunc = this.ops[this.operator];
            if (!opFunc) {
                throw new Error(`Unknown operator: ${this.operator}`);
            }
            return opFunc(this.value_a, this.value_b);
        }

        return true; // Default: always ready if no condition specified
    }

    /**
     * Wait for an event condition to be met
     */
    async waitForEvent(bus: EventEmitter2): Promise<Payload> {
        if (!this.eventCondition) {
            throw new Error('No event condition configured');
        }

        return new Promise((resolve, reject) => {
            const { pattern, predicate, timeout, once } = this.eventCondition!;
            let timeoutHandle: any = null;

            const handler = (payload: Payload) => {
                if (predicate && !predicate(payload)) {
                    return; // Predicate didn't match
                }

                // Condition met
                if (timeoutHandle !== null) clearTimeout(timeoutHandle);
                if (!once) {
                    bus.off(pattern, handler);
                }
                resolve(payload);
            };

            if (once) {
                bus.once(pattern, handler);
            } else {
                bus.on(pattern, handler);
            }

            if (timeout) {
                timeoutHandle = setTimeout(() => {
                    bus.off(pattern, handler);
                    reject(new Error(`Event condition timeout: ${pattern}`));
                }, timeout);
            }
        });
    }

    /**
     * Factory: Create a value-based condition
     */
    static value(a: any, op: string, b: any): Condition {
        return new Condition({
            value_a: a,
            value_b: b,
            operator: op
        });
    }

    /**
     * Factory: Create an event-based condition
     */
    static event(
        pattern: string,
        predicate?: (payload: ActionEventPayload) => boolean
    ): Condition {
        return new Condition({
            eventCondition: {
                pattern,
                predicate,
                once: false
            }
        });
    }

    /**
     * Factory: Create a distance-based condition
     */
    static withinDistance(
        entity: EntityObject,
        target: string | EntityObject,
        maxDistance: number
    ): Condition {
        return new Condition({
            value_a: entity,
            value_b: { target, maxDistance },
            operator: 'distance'
        });
    }

    /**
     * Composite: AND condition
     */
    and(other: Condition): Condition {
        const combined = new Condition();
        combined.value_a = this;
        combined.value_b = other;
        combined.operator = 'AND';
        return combined;
    }

    /**
     * Composite: OR condition
     */
    or(other: Condition): Condition {
        const combined = new Condition();
        combined.value_a = this;
        combined.value_b = other;
        combined.operator = 'OR';
        return combined;
    }
}

// ============================================================================
// ACTION REGISTRY (Phase 5)
// ============================================================================

export class ActionRegistry {
    private static actions: Map<string, Action> = new Map();

    static register(action: Action): void {
        this.actions.set(action.id, action);
    }

    static unregister(actionId: string): void {
        this.actions.delete(actionId);
    }

    static get(actionId: string): Action | undefined {
        return this.actions.get(actionId);
    }

    static getByType(type: string): Action[] {
        return Array.from(this.actions.values()).filter((a) => a.type === type);
    }

    static getByNpcId(npcId: string): Action[] {
        return Array.from(this.actions.values()).filter((a) => a.npcId === npcId);
    }

    static cancelAll(npcId: string): void {
        const actions = this.getByNpcId(npcId);
        actions.forEach((a) => a.cancel());
    }

    static getActive(): Action[] {
        return Array.from(this.actions.values()).filter(
            (a) =>
                a.getState() !== ActionState.COMPLETED &&
                a.getState() !== ActionState.FAILED &&
                a.getState() !== ActionState.CANCELLED
        );
    }

    static clear(): void {
        this.actions.clear();
    }
}

// ============================================================================
// ACTION CLASS (Phase 4 - Major Refactor)
// ============================================================================

export class Action {
    id: string;
    type: string;
    data: any;
    condition?: Condition;
    npcId?: string;

    private state: ActionState = ActionState.REGISTERED;
    private eventBus: EventEmitter2;
    private executionContext?: Context;
    private childActions: Action[] = [];
    private parentAction?: Action;
    private onHandle?: Handler;
    private onCompleteCallbacks: Array<(result: any) => void> = [];
    private onFailCallbacks: Array<(error: Error) => void> = [];
    private triggerEvent?: Payload;
    private executionPromise?: Promise<any>;
    private minDuration: number = 0;

    // Global default minimum duration for all actions
    private static defaultMinDuration: number = 0;

    constructor(config?: Config | Action[]) {
        this.id = md5(new Date().toString() + Math.random());
        this.type = '';
        this.data = {};
        this.eventBus = ActionEventBus.getInstance();

        // Support legacy constructor signature
        if (Array.isArray(config)) {
            this.childActions = config;
        } else if (config) {
            this.type = config.type;
            this.npcId = config.npcId;
            this.data = config.data || {};
            this.condition = config.condition;
            // Support both handler (new) and executor (legacy) names
            this.onHandle = config.handler || (config as any).executor;
            // Set minimum duration: use config value, fallback to global default
            this.minDuration = config.minDuration !== undefined ? config.minDuration : Action.defaultMinDuration;
        } else {
            // Use global default if no config provided
            this.minDuration = Action.defaultMinDuration;
        }

        ActionRegistry.register(this);
        this.emit('registered');
    }

    // ========================================================================
    // Static Configuration Methods
    // ========================================================================

    /**
     * Set the global default minimum duration for all new actions
     */
    static setDefaultMinDuration(ms: number): void {
        this.defaultMinDuration = ms;
    }

    /**
     * Get the current global default minimum duration
     */
    static getDefaultMinDuration(): number {
        return this.defaultMinDuration;
    }

    /**
     * Reset the default minimum duration to 0
     */
    static resetDefaultMinDuration(): void {
        this.defaultMinDuration = 0;
    }

    // ========================================================================
    // Chainable Configuration Methods
    // ========================================================================

    withCondition(c: Condition): this {
        this.condition = c;
        return this;
    }

    withNpcId(id: string): this {
        this.npcId = id;
        return this;
    }

    withData(data: any): this {
        this.data = data;
        return this;
    }

    withHandler(fn: Handler): this {
        this.onHandle = fn;
        return this;
    }

    // Backward compatibility alias
    withExecutor(fn: ActionExecutor): this {
        return this.withHandler(fn);
    }

    withMinDuration(ms: number): this {
        this.minDuration = ms;
        return this;
    }

    addChildAction(action: Action): this {
        action.parentAction = this;
        this.childActions.push(action);
        return this;
    }

    // ========================================================================
    // Lifecycle Methods
    // ========================================================================

    /**
     * Start the action lifecycle
     */
    start(context?: any): this {
        this.executionContext = {
            actionId: this.id,
            actionType: this.type,
            npcId: this.npcId,
            data: this.data,
            ...context
        };

        this.transitionTo(ActionState.WAITING);

        // Start waiting for conditions or execute immediately
        this.executionPromise = this.waitForConditions()
            .then(() => this.transitionTo(ActionState.READY))
            .then(() => this.execute())
            .catch((err) => this.handleError(err));

        return this;
    }

    /**
     * Handle the action and its children
     */
    async handle(context?: Partial<Context>): Promise<any> {
        if (context) {
            this.executionContext = { ...this.executionContext, ...context } as Context;
        }

        this.transitionTo(ActionState.EXECUTING);

        try {
            // Record start time for minimum duration enforcement
            const startTime = Date.now();
            let result: any;

            if (this.onHandle) {
                // Support both function handlers and template string handlers
                if (typeof this.onHandle === 'string') {
                    // Evaluate template string at execution time
                    result = resolveTemplate(this.onHandle, this.executionContext!);
                } else {
                    // Call function handler normally
                    result = await this.onHandle(this.executionContext!);
                }
            } else {
                result = await this.defaultHandler();
            }

            // Enforce minimum execution duration
            if (this.minDuration > 0) {
                const elapsedTime = Date.now() - startTime;
                if (elapsedTime < this.minDuration) {
                    const remainingTime = this.minDuration - elapsedTime;
                    await new Promise((resolve) => setTimeout(resolve, remainingTime));
                }
            }

            // Execute child actions in parallel
            const childResults = await this.executeChildren();

            const finalResult = {
                actionId: this.id,
                result,
                childResults
            };

            this.transitionTo(ActionState.COMPLETED, { result: finalResult });
            this.onCompleteCallbacks.forEach((cb) => cb(finalResult));

            return finalResult;
        } catch (error) {
            this.handleError(error as Error);
            throw error;
        }
    }

    /**
     * Cancel the action and all child actions
     */
    cancel(): void {
        this.transitionTo(ActionState.CANCELLED);
        this.childActions.forEach((child) => child.cancel());
    }

    reset(): this {                                                                                                            this.state = ActionState.REGISTERED;
        this.executionContext = undefined;                                                                                   
        this.executionPromise = undefined;              
        this.triggerEvent = undefined;
        this.onCompleteCallbacks = [];
        this.onFailCallbacks = [];
        return this;
    }

    // ========================================================================
    // State Management
    // ========================================================================

    /**
     * Get the current state
     */
    getState(): ActionState {
        return this.state;
    }

    /**
     * Check if action is executing
     */
    isExecuting(): boolean {
        return this.state === ActionState.EXECUTING;
    }

    /**
     * Check if action is completed
     */
    isCompleted(): boolean {
        return this.state === ActionState.COMPLETED;
    }

    /**
     * Check if action failed
     */
    isFailed(): boolean {
        return this.state === ActionState.FAILED;
    }

    /**
     * Register a completion callback
     */
    whenCompleted(handler: (result: any) => void): this {
        if (this.state === ActionState.COMPLETED) {
            handler(this.executionContext);
        } else {
            this.onCompleteCallbacks.push(handler);
        }
        return this;
    }

    /**
     * Register a failure callback
     */
    whenFailed(handler: (error: Error) => void): this {
        if (this.state === ActionState.FAILED) {
            handler(new Error('Action failed'));
        } else {
            this.onFailCallbacks.push(handler);
        }
        return this;
    }

    // ========================================================================
    // Private Helper Methods
    // ========================================================================

    /**
     * Wait for conditions to be met
     */
    private async waitForConditions(): Promise<void> {
        if (!this.condition) {
            return; // No condition, proceed immediately
        }

        if (this.condition.eventCondition) {
            // Wait for event-based condition
            this.triggerEvent = await this.condition.waitForEvent(this.eventBus);
            if (this.executionContext) {
                this.executionContext.triggerEvent = this.triggerEvent;
            }
        } else {
            // Evaluate traditional condition (if needed)
            if (!this.condition.evaluate(this.executionContext)) {
                throw new Error(`Condition not met for action ${this.id}`);
            }
        }
    }

    /**
     * Transition to a new state and emit event
     */
    private transitionTo(newState: ActionState, payload?: any): void {
        const previousState = this.state;
        this.state = newState;

        const eventPayload: Payload = {
            actionId: this.id,
            npcId: this.npcId,
            actionType: this.type,
            timestamp: Date.now(),
            data: this.data,
            metadata: {
                previousState,
                ...payload
            }
        };

        this.emit(newState, eventPayload);
    }

    /**
     * Emit a namespaced event
     */
    private emit(lifecycle: string, payload?: Payload): void {
        const eventName = `action.${this.npcId || '*'}.${this.type}.${lifecycle}`;
        this.eventBus.emit(eventName, payload);
    }

    /**
     * Handle all child actions in parallel
     */
    private async handleChildren(): Promise<any[]> {
        if (this.childActions.length === 0) {
            return [];
        }

        return Promise.all(
            this.childActions.map((child) =>
                child.handle({
                    parentData: this.executionContext?.data
                })
            )
        );
    }

    /**
     * Default handling logic
     */
    private async defaultHandler(): Promise<any> {
        return { success: true, actionId: this.id, type: this.type };
    }

    /**
     * Backward compatibility: execute delegates to handle
     */
    async execute(context?: Partial<Context>): Promise<any> {
        return this.handle(context);
    }

    /**
     * Backward compatibility: executeChildren delegates to handleChildren
     */
    private async executeChildren(): Promise<any[]> {
        return this.handleChildren();
    }

    /**
     * Handle errors during execution
     */
    private handleError(error: Error): void {
        this.transitionTo(ActionState.FAILED, { error });
        this.onFailCallbacks.forEach((cb) => cb(error));
    }
}

// Export backward-compatible class name
export { Position as Postion };
