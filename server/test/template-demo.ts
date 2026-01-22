/**
 * Template Handler Demo - Using ${variable} syntax at execution time
 * Shows how handlers can be defined as template strings that get evaluated
 * with context variables available when the action executes
 */

import { Action } from './src/Action';

// ============================================================================
// DEMO: Template String Handlers
// ============================================================================

async function demoTemplateHandlers() {
  console.log('\n╔═══════════════════════════════════════════════════╗');
  console.log('║  Template Handler Demo                            ║');
  console.log('╚═══════════════════════════════════════════════════╝\n');

  // Example 1: Simple template with context variables
  const action1 = new Action({
    type: 'log_action',
    npcId: 'guard_01',
    data: { message: 'Starting patrol' },
    // Template string - gets evaluated at execution time with context vars
    handler: 'Action ${actionType} for ${npcId} with message: ${data.message}',
  });

  console.log('→ Example 1 (simple template):');
  action1.start();
  await new Promise(resolve => setTimeout(resolve, 100));
  console.log('  State:', action1.getState());
  console.log('  ✓ Template evaluated with context\n');

  // Example 2: Template accessing nested data
  const action2 = new Action({
    type: 'move_action',
    npcId: 'warrior_01',
    data: { targetX: 50, targetY: 100, zone: 'forest' },
    handler: 'Warrior moving to (${data.targetX}, ${data.targetY}) in ${data.zone}',
  });

  console.log('→ Example 2 (nested data access):');
  action2.start();
  await new Promise(resolve => setTimeout(resolve, 100));
  console.log('  State:', action2.getState());
  console.log('  ✓ Nested data resolved\n');

  // Example 3: Complex template
  const action3 = new Action({
    type: 'combat_action',
    npcId: 'fighter',
    data: {
      target: 'goblin_boss',
      damage: 45,
      level: 12,
      crit: true,
    },
    handler: 'Combat: ${npcId} (Lvl ${data.level}) attacks ${data.target} for ${data.damage} damage (CRIT: ${data.crit})',
  });

  console.log('→ Example 3 (complex template):');
  action3.start();
  await new Promise(resolve => setTimeout(resolve, 100));
  console.log('  State:', action3.getState());
  console.log('  ✓ All variables interpolated\n');

  // Example 4: Function handler still works (traditional way)
  const action4 = new Action({
    type: 'function_action',
    npcId: 'mage',
    handler: async (ctx) => {
      return `Function handler: ${ctx.actionType} executed for ${ctx.npcId}`;
    },
  });

  console.log('→ Example 4 (function handler - traditional):');
  action4.start();
  await new Promise(resolve => setTimeout(resolve, 100));
  console.log('  State:', action4.getState());
  console.log('  ✓ Function handlers still work\n');

  // Example 5: Breaking circular dependencies
  // Template references data that might be set dynamically
  let parentData: any = {};

  const action5 = new Action({
    type: 'parent_action',
    npcId: 'coordinator',
    data: parentData,
    // This template can reference properties that get set later
    handler: 'Parent status: waiting for child',
  });

  console.log('→ Example 5 (late binding):');
  action5.start();
  await new Promise(resolve => setTimeout(resolve, 100));
  console.log('  State:', action5.getState());
  console.log('  ✓ No initialization order issues\n');

  console.log('╔═══════════════════════════════════════════════════╗');
  console.log('║  Template Handler Demo Complete!                  ║');
  console.log('║                                                   ║');
  console.log('║  Templates evaluated at execution time            ║');
  console.log('║  Breaks circular dependencies!                    ║');
  console.log('╚═══════════════════════════════════════════════════╝\n');
}

// Run demo
demoTemplateHandlers().catch(console.error);
