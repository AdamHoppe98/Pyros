// Named gameplay events. Audio and effects listen to these later (CLAUDE.md, "Use audio events").
export const GameEvent = {
  FireballCast: 'fireball_cast',
  MonsterHit: 'monster_hit',
  MonsterKilled: 'monster_killed',
  PlayerHit: 'player_hit',
  PlayerDied: 'player_died',
  DashUsed: 'dash_used',
  GreatFireballCast: 'great_fireball_cast',
  BlastWaveCast: 'blast_wave_cast',
  ChestSpawned: 'chest_spawned',
  ChestOpened: 'chest_opened',
  BossSpawned: 'boss_spawned',
  BossAttack: 'boss_attack',
  BossHit: 'boss_hit',
  BossKilled: 'boss_killed',
  RunWon: 'run_won',
  RunLost: 'run_lost',
} as const;
