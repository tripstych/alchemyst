# Combat System Usage Guide

## Overview

The rebuilt Combat System is organized into 4 focused components:

- **CombatCalculator**: Pure functions for damage, hit chance, and stats
- **CombatStateManager**: Tracks who's fighting whom (engagement relationships)
- **DamageApplier**: Applies damage and manages HP/death states
- **CombatService**: Orchestrator that ties everything together

## Quick Start

```typescript
import { CombatService, DamageType } from "./services/combat";

// Create the combat service
const combatService = new CombatService();

// Register entities when they join combat
combatService.registerEntity(player);
combatService.registerEntity(enemy);

// Start combat - one entity engages another
combatService.engage(player.object_id, enemy.object_id);

// Execute an attack
const result = combatService.executeAttack(
  player.object_id,
  enemy.object_id,
  DamageType.PHYSICAL
);

if (result) {
  console.log(`Hit! Dealt ${result.damageDealt} damage`);
  console.log(`Enemy HP: ${result.targetCurrentHp}`);

  if (result.isDefeated) {
    console.log("Enemy defeated!");
  }
} else {
  console.log("Attack missed");
}

// Check combat status
const status = combatService.getEntityCombatStatus(enemy.object_id);
console.log(`In Combat: ${status.isInCombat}`);
console.log(`HP: ${status.hp}/${status.maxHp}`);
console.log(`Fighting: ${status.engagedBy.length} attackers`);

// End combat
combatService.endCombat(player.object_id);
```

## Component Details

### CombatCalculator

Pure functions for all calculations. No side effects.

```typescript
const calculator = new CombatCalculator();

// Calculate hit chance (0-100%)
const hitChance = calculator.calculateHitChance(attacker, defender);

// Roll for hit
const hits = calculator.rollHit(hitChance);

// Calculate damage
const damage = calculator.calculateFinalDamage(attacker, defender, DamageType.PHYSICAL);

// Get all attack stats
const stats = calculator.getAttackStats(attacker, defender);
// stats.hitChance, stats.damageRoll, stats.armorMitigation, stats.initiative
```

### CombatStateManager

Tracks engagement relationships (who's fighting whom).

```typescript
const manager = new CombatStateManager();

// Create engagement: A attacks B
manager.addEngagement(playerA.object_id, playerB.object_id);

// Check if A is attacking B
const isEngaged = manager.isEngaged(playerA.object_id, playerB.object_id);

// Get all targets of an entity (who they're attacking)
const targets = manager.getTargets(playerA.object_id);

// Get all attackers of an entity (who's attacking them)
const attackers = manager.getAttackers(playerA.object_id);

// Check if in any combat
const inCombat = manager.isInCombat(playerA.object_id);

// Check if two entities are fighting each other (bidirectional)
const fighting = manager.isFighting(playerA.object_id, playerB.object_id);

// End all combat for an entity
manager.clearAllEngagements(playerA.object_id);
```

### DamageApplier

Applies damage and manages HP/death states.

```typescript
const damageApplier = new DamageApplier();

// Apply damage
const result = damageApplier.applyDamage(
  targetEntity,
  25,
  DamageType.FIRE,
  sourceEntity.object_id
);

// result contains:
// - damageDealt: actual damage
// - damageType: FIRE (tracks for future resistance systems)
// - targetPreviousHp / targetCurrentHp
// - isDefeated: just reached 0 HP
// - isDead: was already defeated, now permanently dead
// - overkill: damage dealt past 0 HP

// Apply healing
const healed = damageApplier.applyHealing(targetEntity, 15);

// Mark as dead (after defeated state)
damageApplier.killEntity(targetEntity, {
  source: killer.object_id,
  reason: "Player combat"
});

// Check states
const isDefeated = damageApplier.isDefeated(entity);
const isDead = damageApplier.isDead(entity);

// Track damage history
const history = damageApplier.getDamageHistory(entity.object_id);
const totalDamage = damageApplier.getTotalDamageTaken(entity.object_id);
```

### CombatService

Main orchestrator - entry point for all combat actions.

```typescript
const combat = new CombatService();

// Register entities before combat
combat.registerEntity(player);
combat.registerEntity(enemy);

// --- Engagement ---
// Create engagement
combat.engage(player.object_id, enemy.object_id);

// Execute attack (rolls hit, calculates damage, applies it)
const result = combat.executeAttack(
  player.object_id,
  enemy.object_id,
  DamageType.PHYSICAL
);

// Disengage from combat
combat.disengage(player.object_id, enemy.object_id);

// --- Damage ---
// Apply direct damage (traps, environment, etc)
const trapResult = combat.applyDirectDamage(
  enemy.object_id,
  10,
  DamageType.POISON,
  "spike_trap"
);

// Heal
combat.applyHealing(player.object_id, 20, "healing_potion");

// --- Death ---
// Mark entity as dead
combat.killEntity(enemy.object_id, {
  source: player.object_id,
  reason: "Combat defeat"
});

// --- Status ---
// Get full combat status
const status = combat.getEntityCombatStatus(player.object_id);
// {
//   entityId, isInCombat, hp, maxHp,
//   isDefeated, isDead,
//   engagedWith: [...], engagedBy: [...]
// }

// Check if two entities are fighting
const fighting = combat.areFighting(player.object_id, enemy.object_id);

// Get all active engagements
const engagements = combat.getAllEngagements();

// End combat
combat.endCombat(player.object_id);

// Unregister entity
combat.unregisterEntity(enemy.object_id);

// Reset entire system
combat.reset();
```

## Damage Types

Extensible for future resistance/vulnerability systems:

```typescript
enum DamageType {
  PHYSICAL = "physical",    // Weapons, melee
  FIRE = "fire",             // Fire spells, flames
  COLD = "cold",             // Frost spells, ice
  LIGHTNING = "lightning",   // Electric damage
  POISON = "poison",         // Toxic damage
  HOLY = "holy",             // Holy/divine damage
  NECROTIC = "necrotic",    // Death magic
  PSYCHIC = "psychic"        // Mind damage
}
```

## State Transitions

Entity states managed by DamageApplier:

```
idle/fighting
    ↓ (take damage reaching 0 HP)
defeated
    ↓ (killed or revived)
dead / alive

Dead entities:
- Cannot attack
- Cannot engage
- Cannot take damage
```

## Architecture Notes

### Separation of Concerns

- **CombatCalculator**: Pure math - zero side effects
- **CombatStateManager**: Relationship tracking only - no logic
- **DamageApplier**: Damage/HP mechanics only - no engagement logic
- **CombatService**: Orchestration and flow control

### Why This Design?

1. **Testability**: Each component can be tested independently
2. **Reusability**: Use calculator for predictions without side effects
3. **Maintainability**: Single responsibility means easy debugging
4. **Extensibility**: Easy to add resistances, special abilities, etc

### Many-to-Many Engagements

Entities can fight multiple opponents:

```
Player fighting Enemy1 and Enemy2:
- engage(player, enemy1)
- engage(player, enemy2)
- getTargets(player) → [enemy1, enemy2]

Player being attacked by 3 enemies:
- engage(enemy1, player)
- engage(enemy2, player)
- engage(enemy3, player)
- getAttackers(player) → [enemy1, enemy2, enemy3]
```

## Future Expansion

Design supports adding:

- **Resistances**: Damage types can modify damage based on entity properties
- **Special Abilities**: New methods in CombatService
- **Turn System**: Add turn tracking to CombatStateManager
- **Status Effects**: Extend DamageApplier to track effects
- **Crits**: Add to CombatCalculator for multipliers
- **Block/Dodge**: Enhance CombatCalculator calculations
