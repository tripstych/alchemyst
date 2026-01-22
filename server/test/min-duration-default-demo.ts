/**
 * Global Default Minimum Duration Demo
 * Shows how to set a global default minDuration for all actions
 */

import { Action } from './src/Action';

async function demoGlobalDefault() {
  console.log('\n╔═══════════════════════════════════════════════════╗');
  console.log('║  Global Default MinDuration Demo                  ║');
  console.log('╚═══════════════════════════════════════════════════╝\n');

  // Example 1: No default set - actions complete instantly
  console.log('→ Example 1: Without default minDuration');
  console.log(`  Current default: ${Action.getDefaultMinDuration()}ms`);
  const quickAction = new Action({
    type: 'quick_action',
    npcId: 'npc_1',
    handler: async () => {
      console.log('  Handler executed');
      return { quick: true };
    },
  });

  const start1 = Date.now();
  quickAction.start();
  await new Promise((resolve) => setTimeout(resolve, 50));
  const duration1 = Date.now() - start1;
  console.log(`  Total time: ${duration1}ms (completed instantly)\n`);

  // Example 2: Set global default to 300ms
  console.log('→ Example 2: Set global default to 300ms');
  Action.setDefaultMinDuration(300);
  console.log(`  New default: ${Action.getDefaultMinDuration()}ms`);

  const defaultAction = new Action({
    type: 'default_action',
    npcId: 'npc_2',
    handler: async () => {
      console.log('  Handler executed');
      return { defaulted: true };
    },
  });

  const start2 = Date.now();
  defaultAction.start();
  await new Promise((resolve) => setTimeout(resolve, 400));
  const duration2 = Date.now() - start2;
  console.log(`  Total time: ${duration2}ms (used global default of 300ms)\n`);

  // Example 3: Override global default per-action
  console.log('→ Example 3: Override global default (300ms) with 600ms');
  const overriddenAction = new Action({
    type: 'overridden_action',
    npcId: 'npc_3',
    minDuration: 600, // Override the global default
    handler: async () => {
      console.log('  Handler executed');
      return { overridden: true };
    },
  });

  const start3 = Date.now();
  overriddenAction.start();
  await new Promise((resolve) => setTimeout(resolve, 700));
  const duration3 = Date.now() - start3;
  console.log(`  Total time: ${duration3}ms (used 600ms override instead of 300ms default)\n`);

  // Example 4: Set minDuration to 0 to bypass default
  console.log('→ Example 4: Explicitly set minDuration to 0 (no wait)');
  const noWaitAction = new Action({
    type: 'no_wait_action',
    npcId: 'npc_4',
    minDuration: 0, // Explicitly bypass the 300ms default
    handler: async () => {
      console.log('  Handler executed');
      return { noWait: true };
    },
  });

  const start4 = Date.now();
  noWaitAction.start();
  await new Promise((resolve) => setTimeout(resolve, 50));
  const duration4 = Date.now() - start4;
  console.log(`  Total time: ${duration4}ms (explicitly set to 0, no global default applied)\n`);

  // Example 5: Multiple actions with same default
  console.log('→ Example 5: Multiple actions inherit global default');
  const action5a = new Action({
    type: 'action_a',
    npcId: 'npc_5',
    handler: async () => {
      console.log('  Action A handler');
      return { a: true };
    },
  });

  const action5b = new Action({
    type: 'action_b',
    npcId: 'npc_5',
    handler: async () => {
      console.log('  Action B handler');
      return { b: true };
    },
  });

  const start5 = Date.now();
  action5a.start();
  action5b.start();
  await new Promise((resolve) => setTimeout(resolve, 400));
  const duration5 = Date.now() - start5;
  console.log(`  Total time for both: ${duration5}ms (both used 300ms default)\n`);

  // Example 6: Reset to no default
  console.log('→ Example 6: Reset default back to 0');
  Action.resetDefaultMinDuration();
  console.log(`  Reset to: ${Action.getDefaultMinDuration()}ms`);

  const resetAction = new Action({
    type: 'reset_action',
    npcId: 'npc_6',
    handler: async () => {
      console.log('  Handler executed');
      return { reset: true };
    },
  });

  const start6 = Date.now();
  resetAction.start();
  await new Promise((resolve) => setTimeout(resolve, 50));
  const duration6 = Date.now() - start6;
  console.log(`  Total time: ${duration6}ms (back to instant completion)\n`);

  console.log('╔═══════════════════════════════════════════════════╗');
  console.log('║  Global Default Demo Complete!                    ║');
  console.log('║                                                   ║');
  console.log('║  Use Action.setDefaultMinDuration(ms) to set      ║');
  console.log('║  a global default for all actions.                ║');
  console.log('║  Override per-action with minDuration config.     ║');
  console.log('╚═══════════════════════════════════════════════════╝\n');
}

demoGlobalDefault().catch(console.error);
