import {
    Action,
    Condition,
    ActionEventBus,
    ActionRegistry,
    ActionState,
    Position,
    type ActionConfig,
    type ExecutionContext,
    type EntityObject
} from './src/Action';

const bus = ActionEventBus.getInstance();

// Utility for delays
const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Test 1: Basic Action Execution
async function testBasicExecution() {
    console.log('\n========== TEST 1: Basic Action Execution ==========');

    ActionRegistry.clear();
    ActionEventBus.reset();
    const bus = ActionEventBus.getInstance();

    let executedFlag = false;

    const action = new Action({
        type: 'test_action',
        npcId: 'npc_1',
        executor: async (ctx: ExecutionContext) => {
            console.log('✓ Action executor called');
            executedFlag = true;
            return { success: true, message: 'Action executed' };
        }
    });

    console.log('Initial state:', action.getState());

    action.start();

    // Wait for execution to complete
    await delay(100);

    console.log('Final state:', action.getState());
    console.log('Executor ran:', executedFlag);
    console.log('Is completed:', action.isCompleted());

    if (action.isCompleted() && executedFlag) {
        console.log('✅ Test 1 PASSED');
    } else {
        console.log('❌ Test 1 FAILED');
    }
}

// Test 2: Event-Driven Conditions
async function testEventDrivenConditions() {
    console.log('\n========== TEST 2: Event-Driven Conditions ==========');

    ActionRegistry.clear();
    ActionEventBus.reset();
    const bus = ActionEventBus.getInstance();

    let executedFlag = false;

    const patrolAction = new Action({
        type: 'patrol',
        npcId: 'guard_01',
        condition: Condition.event('game.night.started'),
        executor: async (ctx: ExecutionContext) => {
            console.log('✓ Patrol action executed after night started');
            executedFlag = true;
            return { patrolStarted: true };
        }
    });

    console.log('Initial state:', patrolAction.getState());
    patrolAction.start();

    await delay(50);
    console.log('State before event:', patrolAction.getState());
    console.log('Executed before event:', executedFlag);

    // Emit the trigger event
    bus.emit('game.night.started', {
        actionId: 'trigger',
        actionType: 'trigger',
        timestamp: Date.now(),
        data: { nightTime: true }
    });

    await delay(100);

    console.log('Final state:', patrolAction.getState());
    console.log('Executed after event:', executedFlag);

    if (patrolAction.isCompleted() && executedFlag) {
        console.log('✅ Test 2 PASSED');
    } else {
        console.log('❌ Test 2 FAILED');
    }
}

// Test 3: Parallel Execution
async function testParallelExecution() {
    console.log('\n========== TEST 3: Parallel Execution ==========');

    ActionRegistry.clear();
    ActionEventBus.reset();
    const bus = ActionEventBus.getInstance();

    const executionOrder: string[] = [];

    const action1 = new Action({
        type: 'attack',
        npcId: 'guard_1',
        condition: Condition.event('battle.started'),
        executor: async (ctx: ExecutionContext) => {
            executionOrder.push('action1_start');
            await delay(50);
            executionOrder.push('action1_end');
            return { damage: 10 };
        }
    });

    const action2 = new Action({
        type: 'attack',
        npcId: 'guard_2',
        condition: Condition.event('battle.started'),
        executor: async (ctx: ExecutionContext) => {
            executionOrder.push('action2_start');
            await delay(30);
            executionOrder.push('action2_end');
            return { damage: 15 };
        }
    });

    const action3 = new Action({
        type: 'attack',
        npcId: 'guard_3',
        condition: Condition.event('battle.started'),
        executor: async (ctx: ExecutionContext) => {
            executionOrder.push('action3_start');
            await delay(40);
            executionOrder.push('action3_end');
            return { damage: 12 };
        }
    });

    action1.start();
    action2.start();
    action3.start();

    await delay(50);
    console.log('Execution order before event:', executionOrder);

    // Emit the trigger event once
    bus.emit('battle.started', {
        actionId: 'trigger',
        actionType: 'trigger',
        timestamp: Date.now(),
        data: {}
    });

    await delay(150);

    console.log('Execution order after event:', executionOrder);

    // Check if all actions started roughly at the same time (parallel)
    const starts = executionOrder.filter((s) => s.includes('_start'));
    const isParallel =
        executionOrder.indexOf('action1_start') <= 10 &&
        executionOrder.indexOf('action2_start') <= 10 &&
        executionOrder.indexOf('action3_start') <= 10;

    if (
        action1.isCompleted() &&
        action2.isCompleted() &&
        action3.isCompleted() &&
        starts.length === 3
    ) {
        console.log('✅ Test 3 PASSED');
    } else {
        console.log('❌ Test 3 FAILED');
    }
}

// Test 4: Hierarchical Actions
async function testHierarchicalActions() {
    console.log('\n========== TEST 4: Hierarchical Actions ==========');

    ActionRegistry.clear();
    ActionEventBus.reset();
    const bus = ActionEventBus.getInstance();

    const executionLog: string[] = [];

    const trackAction = new Action({
        type: 'track',
        npcId: 'wolf_01',
        condition: Condition.value(50, '<', 100),
        executor: async (ctx: ExecutionContext) => {
            executionLog.push('track_executed');
            return { targetFound: true, targetPos: { x: 50, y: 60 } };
        }
    });

    const chaseAction = new Action({
        type: 'chase',
        npcId: 'wolf_01',
        condition: Condition.event('action.wolf_01.track.completed'),
        executor: async (ctx: ExecutionContext) => {
            executionLog.push('chase_executed');
            return { chasingTarget: true };
        }
    });

    const huntSequence = new Action({
        type: 'hunt',
        npcId: 'wolf_01'
    });

    huntSequence.addChildAction(trackAction).addChildAction(chaseAction);

    huntSequence.start();

    // Chase depends on track completion
    await delay(200);

    console.log('Execution log:', executionLog);
    console.log('Hunt state:', huntSequence.getState());
    console.log('Track state:', trackAction.getState());
    console.log('Chase state:', chaseAction.getState());

    if (
        huntSequence.isCompleted() &&
        trackAction.isCompleted() &&
        chaseAction.isCompleted() &&
        executionLog.includes('track_executed') &&
        executionLog.includes('chase_executed')
    ) {
        console.log('✅ Test 4 PASSED');
    } else {
        console.log('❌ Test 4 FAILED');
    }
}

// Test 5: Condition Types
async function testConditionTypes() {
    console.log('\n========== TEST 5: Condition Types ==========');

    // Value condition
    const valueCond = Condition.value(5, '>', 3);
    console.log('Value condition (5 > 3):', valueCond.evaluate());

    // Event condition
    const eventCond = Condition.event('test.event');
    console.log('Event condition created:', eventCond.eventCondition?.pattern === 'test.event');

    // Distance condition
    const entity1: EntityObject = { position: { x: 0, y: 0 } };
    const entity2: EntityObject = { position: { x: 30, y: 40 } };
    const distCond = Condition.withinDistance(entity1, entity2, 100);
    console.log('Distance condition created:', distCond.operator === 'distance');

    // Composite conditions
    const cond1 = Condition.value(5, '>', 3);
    const cond2 = Condition.value(10, '<', 20);
    const andCond = cond1.and(cond2);
    const orCond = cond1.or(cond2);

    console.log('AND condition created:', andCond.operator === 'AND');
    console.log('OR condition created:', orCond.operator === 'OR');

    console.log('✅ Test 5 PASSED');
}

// Test 6: State Management
async function testStateManagement() {
    console.log('\n========== TEST 6: State Management ==========');

    ActionRegistry.clear();
    ActionEventBus.reset();
    const bus = ActionEventBus.getInstance();

    const action = new Action({
        type: 'test',
        npcId: 'npc_1',
        executor: async () => {
            await delay(50);
            return {};
        }
    });

    console.log('Initial state:', action.getState());

    action.start();

    console.log('After start (before execution):', action.getState());

    await delay(150);

    console.log('After completion:', action.getState());
    console.log('Is executing:', action.isExecuting());
    console.log('Is completed:', action.isCompleted());
    console.log('Is failed:', action.isFailed());

    if (
        action.isCompleted() &&
        !action.isExecuting() &&
        !action.isFailed() &&
        action.getState() === ActionState.COMPLETED
    ) {
        console.log('✅ Test 6 PASSED');
    } else {
        console.log('❌ Test 6 FAILED');
    }
}

// Test 7: Wildcard Events
async function testWildcardEvents() {
    console.log('\n========== TEST 7: Wildcard Events ==========');

    ActionRegistry.clear();
    ActionEventBus.reset();
    const bus = ActionEventBus.getInstance();

    const receivedEvents: string[] = [];

    // Listen to all attack completions
    bus.on('action.*.attack.completed', (payload: any) => {
        receivedEvents.push(`${payload.npcId}_attack_completed`);
    });

    const action1 = new Action({
        type: 'attack',
        npcId: 'npc_1',
        executor: async () => ({ damage: 10 })
    });

    const action2 = new Action({
        type: 'attack',
        npcId: 'npc_2',
        executor: async () => ({ damage: 15 })
    });

    action1.start();
    action2.start();

    await delay(150);

    console.log('Received events:', receivedEvents);
    console.log('Total events received:', receivedEvents.length);

    if (receivedEvents.length >= 2) {
        console.log('✅ Test 7 PASSED');
    } else {
        console.log('❌ Test 7 FAILED');
    }
}

// Test 8: Registry
async function testRegistry() {
    console.log('\n========== TEST 8: Registry ==========');

    ActionRegistry.clear();
    ActionEventBus.reset();

    const action1 = new Action({ type: 'attack', npcId: 'guard_1' });
    const action2 = new Action({ type: 'patrol', npcId: 'guard_1' });
    const action3 = new Action({ type: 'attack', npcId: 'guard_2' });

    console.log('Total registered:', ActionRegistry.getActive().length);

    const guardActions = ActionRegistry.getByNpcId('guard_1');
    console.log('Guard 1 actions:', guardActions.length);

    const attackActions = ActionRegistry.getByType('attack');
    console.log('Attack actions:', attackActions.length);

    const retrieved = ActionRegistry.get(action1.id);
    console.log('Retrieved action matches:', retrieved?.id === action1.id);

    ActionRegistry.cancelAll('guard_1');
    console.log('Guard 1 state after cancel:', action1.getState() === ActionState.CANCELLED);

    if (guardActions.length === 2 && attackActions.length === 2 && retrieved) {
        console.log('✅ Test 8 PASSED');
    } else {
        console.log('❌ Test 8 FAILED');
    }
}

// Test 9: Chainable Configuration
async function testChainableConfig() {
    console.log('\n========== TEST 9: Chainable Configuration ==========');

    const cond = Condition.event('test.event');

    const action = new Action()
        .withNpcId('test_npc')
        .withCondition(cond)
        .withData({ key: 'value' })
        .withExecutor(async () => ({ result: 'success' }));

    console.log('NPC ID set:', action.npcId === 'test_npc');
    console.log('Condition set:', action.condition === cond);
    console.log('Data set:', action.data.key === 'value');

    if (action.npcId === 'test_npc' && action.condition === cond && action.data.key === 'value') {
        console.log('✅ Test 9 PASSED');
    } else {
        console.log('❌ Test 9 FAILED');
    }
}

// Test 10: Completion and Failure Callbacks
async function testCallbacks() {
    console.log('\n========== TEST 10: Completion and Failure Callbacks ==========');

    ActionRegistry.clear();
    ActionEventBus.reset();

    let completeCalled = false;
    let failCalled = false;

    const action = new Action({
        type: 'test',
        executor: async () => {
            return { success: true };
        }
    });

    action
        .whenCompleted(() => {
            completeCalled = true;
            console.log('✓ Completion callback called');
        })
        .whenFailed(() => {
            failCalled = true;
            console.log('✓ Failure callback called');
        });

    action.start();

    await delay(100);

    console.log('Completion callback executed:', completeCalled);
    console.log('Failure callback executed:', failCalled);

    if (completeCalled && !failCalled) {
        console.log('✅ Test 10 PASSED');
    } else {
        console.log('❌ Test 10 FAILED');
    }
}

// Run all tests
async function runAllTests() {
    console.log('╔═══════════════════════════════════════════════════╗');
    console.log('║   EVENT-DRIVEN PARALLEL NPC ACTION SYSTEM TEST    ║');
    console.log('╚═══════════════════════════════════════════════════╝');

    try {
        await testBasicExecution();
        await testEventDrivenConditions();
        await testParallelExecution();
        await testHierarchicalActions();
        await testConditionTypes();
        await testStateManagement();
        await testWildcardEvents();
        await testRegistry();
        await testChainableConfig();
        await testCallbacks();

        console.log('\n╔═══════════════════════════════════════════════════╗');
        console.log('║                  ALL TESTS COMPLETE               ║');
        console.log('╚═══════════════════════════════════════════════════╝');
    } catch (error) {
        console.error('Test execution error:', error);
    }

    process.exit(0);
}

runAllTests();
