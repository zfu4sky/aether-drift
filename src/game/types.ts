export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type EnemyKind = 'drone' | 'spinner' | 'behemoth';

export type PowerupKind = 'overdrive' | 'shield';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Afterimage {
  x: number;
  y: number;
  angle: number;
  life: number;
  maxLife: number;
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  angle: number;
  tilt: number;
  hp: number;
  maxHp: number;
  fireCooldown: number;
  dashCooldown: number;
  dashTime: number;
  dashDirX: number;
  dashDirY: number;
  invulnTime: number;
  overdriveTime: number;
  thrusterPhase: number;
  afterimages: Afterimage[];
}

export interface Bullet {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  damage: number;
  life: number;
  fromEnemy: boolean;
  color: string;
}

export interface Enemy {
  id: number;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  angle: number;
  spinSpeed: number;
  fireTimer: number;
  hitFlash: number;
  scoreValue: number;
  wobblePhase: number;
}

export interface Shard {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  value: number;
  life: number;
  color: string;
}

export interface Powerup {
  id: number;
  kind: PowerupKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  pulse: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  drag: number;
  glow: boolean;
}

export interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
  lineWidth: number;
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface Star {
  x: number; // normalized [0, 1]
  y: number; // normalized [0, 1]
  size: number;
  depth: number; // 0.2 (far) .. 1.0 (near)
  twinklePhase: number;
  color: string;
}

export interface NebulaBlob {
  x: number; // normalized [0, 1]
  y: number; // normalized [0, 1]
  radiusFactor: number;
  vx: number;
  vy: number;
  color: string;
}

export interface InputState {
  moveX: number;
  moveY: number;
  fire: boolean;
  dash: boolean;
  aimX: number | null;
  aimY: number | null;
}

export interface GameEvents {
  shot: boolean;
  dash: boolean;
  hit: boolean;
  enemyKilled: EnemyKind | null;
  playerDamaged: boolean;
  shardPicked: boolean;
  powerupPicked: PowerupKind | null;
  waveUp: boolean;
  gameOver: boolean;
}

export interface GameState {
  width: number;
  height: number;
  phase: GamePhase;
  time: number;
  score: number;
  wave: number;
  combo: number;
  comboTimer: number;
  kills: number;
  waveProgress: number;
  waveTarget: number;
  spawnTimer: number;
  shake: number;
  hitStop: number;
  bannerText: string;
  bannerTimer: number;
  nextId: number;
  player: Player;
  bullets: Bullet[];
  enemies: Enemy[];
  shards: Shard[];
  powerups: Powerup[];
  particles: Particle[];
  shockwaves: Shockwave[];
  floatingTexts: FloatingText[];
  stars: Star[];
  nebula: NebulaBlob[];
  events: GameEvents;
}

export interface HudSnapshot {
  phase: GamePhase;
  score: number;
  wave: number;
  combo: number;
  comboRatio: number;
  hp: number;
  maxHp: number;
  dashReadyRatio: number;
  overdriveRatio: number;
  kills: number;
}
