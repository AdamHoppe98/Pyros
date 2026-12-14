// Named gameplay events. Audio and effects listen to these later (CLAUDE.md, "Use audio events").
export const GameEvent = {
  FireballCast: 'fireball_cast',
  MonsterHit: 'monster_hit',
  MonsterKilled: 'monster_killed',
  PlayerHit: 'player_hit',
  PlayerDied: 'player_died',
} as const;
