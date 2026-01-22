/**
 * Equipment configuration with ownership hierarchy
 */
export interface EquipmentConfig {
  mainWeapon: string;
  weaponAttachments?: string[];
}

/**
 * Game configuration interface defining all tunable game parameters.
 * Centralized configuration for easy balance tweaking and difficulty presets.
 */
export interface GameConfig {
  // Dungeon generation
  dungeonWidth: number;
  dungeonHeight: number;
  minRoomSize: number;
  maxRoomSize: number;

  // Enemies
  enemyCount: number;
  enemyUpdateIntervalMs: number;

  // Player
  playerStartingEquipment: EquipmentConfig;

  // Gameplay
  viewportSize: number;
  combatEngagementDistance: number;
}

export const CONFIG = {
  spell_types: [
  'ignite_ground',
  'aoe_explosion', 'wet_enemy',
  'pull_enemy',    'aoe_damage',
  'push_enemy',    'slow_enemy',
  'stone_enemy',   'lift_enemy',
  'stun_enemy',    'root_enemy',
  'cure_poison',   'burn_enemy',
  'cure_bleeding', 'shield_fire',
  'blind_enemy',   'boost_armor',
  'none',          'silence_enemy',
  'chain_targets', 'armor_pierce',
  'disarm_enemy',  'freeze_enemy',
  'trip_enemy',    'crush_enemy',
  'mend_armor',    'deflect_projectiles',
  'absorb_water',  'shield_earth',
  'buff_armor',    'seal_earth',
  'shield_air',    'buff_agility',
  'shield_water',  'heal',
  'cure_disease',  'bless'
  ],
  board_size: { width: 40, height: 40 },
  generateRoomOptions: {
        numRooms: 10,
        minRoomSize: 5,
        maxRoomSize: 10,
        maxAttempts: 100
  },
  VISIBLE_GRID_SIZE: 20,
  ENTITY_PATHFIND_COST: 99,
  /* used for the test client only */
  characterMap: { PlayerObject:'&', EnemyObject:'%', wall:'█', floor:'.', out_of_region:'X' },
  tileMap: {
    target_block: ["dc-misc/cursor.png"],
    placeholder: ["dc-misc/cursor.png"],
    render_error: ["dc-misc/error.png"],
    out_of_sight: ["dc-misc/magicmap.png"],
    out_of_range: ["dc-misc/cursor_red.png"],
    floor: ["dc-dngn/floor/cobble_blood1.png","dc-dngn/floor/cobble_blood2.png","dc-dngn/floor/cobble_blood3.png","dc-dngn/floor/cobble_blood4.png","dc-dngn/floor/cobble_blood5.png"],
    wall: ["dc-dngn/wall/brick_gray0.png","dc-dngn/wall/brick_gray1.png","dc-dngn/wall/brick_gray2.png"],
    player: ["player/base/human_m.png"],
    enemy: ["dc-mon/halfling.png"]
  },
  entity_classes: [ 'warrior', 'mage', 'cleric', 'rogue' ],
  /* */
  game_interval: 50

}