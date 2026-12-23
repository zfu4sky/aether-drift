import { GAME, PALETTE } from './constants';
import { circlesOverlap, clamp, lerp, lerpAngle, normalize, wrapUnit } from './math';
import type {
  Enemy,
  EnemyKind,
  GameEvents,
  GameState,
  HudSnapshot,
  InputState,
  NebulaBlob,
  Player,
  PowerupKind,
  Star,
} from './types';

function createEmptyEvents(): GameEvents {
  return {
    shot: false,
    dash: false,
    hit: false,
    enemyKilled: null,
    playerDamaged: false,
    shardPicked: false,
    powerupPicked: null,
    waveUp: false,
    gameOver: false,
  };
}

function createStars(): Star[] {
  const colors = ['#ffffff', '#c5e8ff', '#a8c6ff', '#ffd6f6', '#b8fff3'];
  const stars: Star[] = [];
  for (let i = 0; i < GAME.starCount; i++) {
    const depth = 0.2 + Math.random() * 0.8;
    stars.push({
      x: Math.random(),
      y: Math.random(),
      size: 0.7 + depth * 1.9,
      depth,
      twinklePhase: Math.random() * Math.PI * 2,
      color: colors[i % colors.length],
    });
  }
  return stars;
}

function createNebula(): NebulaBlob[] {
  return [
    { x: 0.22, y: 0.28, radiusFactor: 0.42, vx: 0.008, vy: 0.004, color: 'rgba(61, 245, 255, 0.14)' },
    { x: 0.78, y: 0.34, radiusFactor: 0.46, vx: -0.006, vy: 0.005, color: 'rgba(255, 79, 216, 0.13)' },
    { x: 0.48, y: 0.78, radiusFactor: 0.5, vx: 0.005, vy: -0.006, color: 'rgba(157, 107, 255, 0.16)' },
    { x: 0.84, y: 0.82, radiusFactor: 0.34, vx: -0.004, vy: -0.004, color: 'rgba(30, 230, 184, 0.11)' },
  ];
}

function createPlayer(width: number, height: number): Player {
  return {
    x: width * 0.5,
    y: height * 0.55,
    vx: 0,
    vy: 0,
    radius: GAME.playerRadius,
    angle: -Math.PI / 2,
    tilt: 0,
    hp: GAME.playerMaxHp,
    maxHp: GAME.playerMaxHp,
    fireCooldown: 0,
    dashCooldown: 0,
    dashTime: 0,
    dashDirX: 0,
    dashDirY: -1,
    invulnTime: 0,
    overdriveTime: 0,
    thrusterPhase: 0,
    afterimages: [],
  };
}

export function createGameState(width = 1280, height = 720): GameState {
  return {
    width,
    height,
    phase: 'title',
    time: 0,
    score: 0,
    wave: 1,
    combo: 1,
    comboTimer: 0,
    kills: 0,
    waveProgress: 0,
    waveTarget: 10,
    spawnTimer: 0.6,
    shake: 0,
    hitStop: 0,
    bannerText: '',
    bannerTimer: 0,
    nextId: 1,
    player: createPlayer(width, height),
    bullets: [],
    enemies: [],
    shards: [],
    powerups: [],
    particles: [],
    shockwaves: [],
    floatingTexts: [],
    stars: createStars(),
    nebula: createNebula(),
    events: createEmptyEvents(),
  };
}

export function resetForNewRun(state: GameState): void {
  state.phase = 'playing';
  state.score = 0;
  state.wave = 1;
  state.combo = 1;
  state.comboTimer = 0;
  state.kills = 0;
  state.waveProgress = 0;
  state.waveTarget = 10;
  state.spawnTimer = 0.45;
  state.shake = 0;
  state.hitStop = 0;
  state.bannerText = 'WAVE 1';
  state.bannerTimer = 1.6;
  state.player = createPlayer(state.width, state.height);
  state.bullets = [];
  state.enemies = [];
  state.shards = [];
  state.powerups = [];
  state.particles = [];
  state.shockwaves = [];
  state.floatingTexts = [];
  state.events = createEmptyEvents();

  spawnShockwave(state, state.player.x, state.player.y, 160, PALETTE.cyan, 3, 0.55);
}

export function resizeGameState(state: GameState, width: number, height: number): void {
  state.width = Math.max(320, width);
  state.height = Math.max(320, height);
  state.player.x = clamp(state.player.x, 28, state.width - 28);
  state.player.y = clamp(state.player.y, 28, state.height - 28);
}

export function getHudSnapshot(state: GameState): HudSnapshot {
  const dashReadyRatio = clamp(1 - state.player.dashCooldown / GAME.dashCooldown, 0, 1);
  return {
    phase: state.phase,
    score: Math.floor(state.score),
    wave: state.wave,
    combo: state.combo,
    comboRatio: clamp(state.comboTimer / GAME.comboDuration, 0, 1),
    hp: state.player.hp,
    maxHp: state.player.maxHp,
    dashReadyRatio,
    overdriveRatio: clamp(state.player.overdriveTime / GAME.overdriveDuration, 0, 1),
    kills: state.kills,
  };
}

function spawnParticleBurst(
  state: GameState,
  x: number,
  y: number,
  count: number,
  color: string,
  minSpeed: number,
  maxSpeed: number,
  minSize: number,
  maxSize: number,
  maxLife: number,
): void {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
    const life = maxLife * (0.55 + Math.random() * 0.45);
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      size: minSize + Math.random() * (maxSize - minSize),
      life,
      maxLife: life,
      color,
      drag: 2.2 + Math.random() * 1.4,
      glow: true,
    });
  }
}

function spawnShockwave(
  state: GameState,
  x: number,
  y: number,
  maxRadius: number,
  color: string,
  lineWidth = 3,
  life = 0.42,
): void {
  state.shockwaves.push({
    x,
    y,
    radius: 8,
    maxRadius,
    life,
    maxLife: life,
    color,
    lineWidth,
  });
}

function spawnFloatingText(
  state: GameState,
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1,
): void {
  state.floatingTexts.push({
    x,
    y,
    vy: -48,
    text,
    color,
    life: 0.85,
    maxLife: 0.85,
    scale,
  });
}

export function spawnEnemy(
  state: GameState,
  kind?: EnemyKind,
  overrideX?: number,
  overrideY?: number,
): Enemy {
  const chosenKind: EnemyKind =
    kind ??
    (() => {
      const roll = Math.random();
      if (state.wave >= 3 && roll < Math.min(0.18, 0.08 + state.wave * 0.015)) {
        return 'behemoth';
      }
      if (state.wave >= 2 && roll < 0.42) {
        return 'spinner';
      }
      return 'drone';
    })();

  let x = overrideX ?? 0;
  let y = overrideY ?? 0;
  if (overrideX === undefined || overrideY === undefined) {
    const edge = Math.floor(Math.random() * 4);
    const pad = 42;
    if (edge === 0) {
      x = Math.random() * state.width;
      y = -pad;
    } else if (edge === 1) {
      x = state.width + pad;
      y = Math.random() * state.height;
    } else if (edge === 2) {
      x = Math.random() * state.width;
      y = state.height + pad;
    } else {
      x = -pad;
      y = Math.random() * state.height;
    }
  }

  const waveScale = 1 + (state.wave - 1) * 0.14;
  const stats =
    chosenKind === 'behemoth'
      ? { radius: 28, hp: Math.round(7 * waveScale), score: 320, spin: 0.8, fire: 2.2 }
      : chosenKind === 'spinner'
        ? { radius: 20, hp: Math.round(3 * waveScale), score: 170, spin: 2.6, fire: 1.7 }
        : { radius: 14, hp: Math.max(1, Math.round(1.4 * waveScale)), score: 100, spin: 0, fire: 99 };

  const enemy: Enemy = {
    id: state.nextId++,
    kind: chosenKind,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: stats.radius,
    hp: stats.hp,
    maxHp: stats.hp,
    angle: 0,
    spinSpeed: stats.spin,
    fireTimer: stats.fire * (0.65 + Math.random() * 0.6),
    hitFlash: 0,
    scoreValue: stats.score,
    wobblePhase: Math.random() * Math.PI * 2,
  };
  state.enemies.push(enemy);
  return enemy;
}

function firePlayerWeapon(state: GameState): void {
  const { player } = state;
  const overdrive = player.overdriveTime > 0;
  const baseAngle = player.angle;
  const offsets = overdrive ? [-0.22, -0.09, 0, 0.09, 0.22] : [-0.055, 0.055];

  for (const offset of offsets) {
    const angle = baseAngle + offset;
    const speed = overdrive ? GAME.bulletSpeed * 1.12 : GAME.bulletSpeed;
    const muzzleDist = player.radius + 6;
    state.bullets.push({
      id: state.nextId++,
      x: player.x + Math.cos(angle) * muzzleDist,
      y: player.y + Math.sin(angle) * muzzleDist,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: overdrive ? 4.5 : 3.8,
      damage: overdrive ? 1.4 : 1,
      life: 1.25,
      fromEnemy: false,
      color: overdrive ? PALETTE.amber : PALETTE.cyan,
    });
  }

  player.fireCooldown = overdrive ? GAME.overdriveFireInterval : GAME.fireInterval;
  state.events.shot = true;

  // Muzzle spark
  const mx = player.x + Math.cos(baseAngle) * (player.radius + 6);
  const my = player.y + Math.sin(baseAngle) * (player.radius + 6);
  spawnParticleBurst(state, mx, my, 3, overdrive ? PALETTE.amber : PALETTE.cyan, 60, 160, 1.5, 3, 0.16);
}

function destroyEnemy(state: GameState, enemy: Enemy): void {
  const color =
    enemy.kind === 'behemoth'
      ? PALETTE.violet
      : enemy.kind === 'spinner'
        ? PALETTE.magenta
        : PALETTE.coral;

  const burstCount = enemy.kind === 'behemoth' ? 32 : enemy.kind === 'spinner' ? 20 : 14;
  spawnParticleBurst(state, enemy.x, enemy.y, burstCount, color, 80, 290, 2, 5.2, 0.62);
  spawnParticleBurst(state, enemy.x, enemy.y, 8, PALETTE.white, 40, 180, 1.4, 3, 0.3);
  spawnShockwave(
    state,
    enemy.x,
    enemy.y,
    enemy.kind === 'behemoth' ? 115 : enemy.kind === 'spinner' ? 76 : 52,
    color,
    enemy.kind === 'behemoth' ? 4 : 2.5,
    enemy.kind === 'behemoth' ? 0.5 : 0.34,
  );

  // Combo & score
  state.combo = Math.min(GAME.maxCombo, state.combo + (enemy.kind === 'behemoth' ? 2 : 1));
  state.comboTimer = GAME.comboDuration;
  const gained = enemy.scoreValue * state.combo;
  state.score += gained;
  state.kills += 1;
  state.waveProgress += enemy.kind === 'behemoth' ? 3 : 1;
  state.shake = Math.min(18, state.shake + (enemy.kind === 'behemoth' ? 10 : enemy.kind === 'spinner' ? 5.5 : 3.2));
  if (enemy.kind === 'behemoth') {
    state.hitStop = 0.045;
  }
  state.events.enemyKilled = enemy.kind;

  spawnFloatingText(
    state,
    enemy.x,
    enemy.y - 8,
    state.combo > 1 ? `+${gained}  x${state.combo}` : `+${gained}`,
    color,
    enemy.kind === 'behemoth' ? 1.25 : 1,
  );

  // Drop energy shards
  const shardCount = enemy.kind === 'behemoth' ? 6 : enemy.kind === 'spinner' ? 3 : 2;
  for (let i = 0; i < shardCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 55 + Math.random() * 110;
    state.shards.push({
      id: state.nextId++,
      x: enemy.x,
      y: enemy.y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      radius: 5.5,
      value: 25,
      life: 9,
      color: i % 2 === 0 ? PALETTE.teal : PALETTE.cyan,
    });
  }

  // Behemoth splits into two fast drones!
  if (enemy.kind === 'behemoth') {
    for (const side of [-1, 1]) {
      spawnEnemy(state, 'drone', enemy.x + side * 26, enemy.y);
    }
  }

  // Chance to drop a power-up
  const dropChance = enemy.kind === 'behemoth' ? 0.55 : enemy.kind === 'spinner' ? 0.16 : 0.06;
  if (Math.random() < dropChance) {
    const kind: PowerupKind =
      state.player.hp < state.player.maxHp && Math.random() < 0.45 ? 'shield' : 'overdrive';
    state.powerups.push({
      id: state.nextId++,
      kind,
      x: enemy.x,
      y: enemy.y,
      vx: (Math.random() - 0.5) * 40,
      vy: (Math.random() - 0.5) * 40,
      radius: 13,
      life: 11,
      pulse: 0,
    });
  }

  // Wave progression
  if (state.waveProgress >= state.waveTarget) {
    state.wave += 1;
    state.waveProgress = 0;
    state.waveTarget = Math.round(10 + state.wave * 4.5);
    state.bannerText = `WAVE ${state.wave}`;
    state.bannerTimer = 1.9;
    state.events.waveUp = true;
    spawnShockwave(state, state.player.x, state.player.y, 260, PALETTE.teal, 3.5, 0.7);
  }
}

function damagePlayer(state: GameState): void {
  const { player } = state;
  if (player.invulnTime > 0 || player.dashTime > 0) {
    return;
  }

  player.hp -= 1;
  player.invulnTime = GAME.invulnAfterHit;
  state.combo = 1;
  state.comboTimer = 0;
  state.shake = Math.min(20, state.shake + 13);
  state.hitStop = 0.06;
  state.events.playerDamaged = true;

  spawnParticleBurst(state, player.x, player.y, 24, PALETTE.coral, 90, 290, 2, 4.5, 0.5);
  spawnShockwave(state, player.x, player.y, 130, PALETTE.coral, 4, 0.45);

  if (player.hp <= 0) {
    state.phase = 'gameover';
    state.events.gameOver = true;
    spawnParticleBurst(state, player.x, player.y, 50, PALETTE.cyan, 80, 380, 2, 6, 0.85);
    spawnShockwave(state, player.x, player.y, 210, PALETTE.magenta, 5, 0.75);
  }
}

function updateBackdrop(state: GameState, dt: number): void {
  for (const star of state.stars) {
    const speed = 0.012 + star.depth * 0.055;
    star.y = wrapUnit(star.y + speed * dt);
    star.twinklePhase += dt * (1.2 + star.depth * 2.2);
  }
  for (const blob of state.nebula) {
    blob.x = wrapUnit(blob.x + blob.vx * dt);
    blob.y = wrapUnit(blob.y + blob.vy * dt);
  }
}

function updateEffects(state: GameState, dt: number): void {
  // Particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      state.particles.splice(i, 1);
      continue;
    }
    const damping = Math.exp(-p.drag * dt);
    p.vx *= damping;
    p.vy *= damping;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }

  // Shockwaves
  for (let i = state.shockwaves.length - 1; i >= 0; i--) {
    const s = state.shockwaves[i];
    s.life -= dt;
    if (s.life <= 0) {
      state.shockwaves.splice(i, 1);
      continue;
    }
    const progress = 1 - s.life / s.maxLife;
    s.radius = lerp(8, s.maxRadius, 1 - Math.pow(1 - progress, 3));
  }

  // Floating texts
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const t = state.floatingTexts[i];
    t.life -= dt;
    if (t.life <= 0) {
      state.floatingTexts.splice(i, 1);
      continue;
    }
    t.y += t.vy * dt;
    t.vy *= Math.exp(-1.6 * dt);
  }

  if (state.shake > 0) {
    state.shake = Math.max(0, state.shake - dt * 28);
  }
  if (state.bannerTimer > 0) {
    state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  }
}

export function stepGameState(state: GameState, input: InputState, rawDt: number): void {
  state.events = createEmptyEvents();
  const dt = clamp(rawDt, 0, GAME.maxDt);
  state.time += dt;

  updateBackdrop(state, dt);

  if (state.phase === 'title') {
    // Gentle orbital ship preview on the title screen
    const p = state.player;
    p.x = state.width * 0.5 + Math.cos(state.time * 0.7) * 58;
    p.y = state.height * 0.56 + Math.sin(state.time * 1.4) * 18;
    p.angle = -Math.PI / 2 + Math.sin(state.time * 0.7) * 0.25;
    p.thrusterPhase += dt * 18;
    updateEffects(state, dt);
    return;
  }

  if (state.phase === 'paused') {
    return;
  }

  if (state.phase === 'gameover') {
    updateEffects(state, dt);
    return;
  }

  if (state.hitStop > 0) {
    state.hitStop = Math.max(0, state.hitStop - dt);
    updateEffects(state, dt * 0.35);
    return;
  }

  const p = state.player;
  p.fireCooldown = Math.max(0, p.fireCooldown - dt);
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.invulnTime = Math.max(0, p.invulnTime - dt);
  p.overdriveTime = Math.max(0, p.overdriveTime - dt);
  p.thrusterPhase += dt * 24;

  // Combo decay
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) {
      state.combo = 1;
      state.comboTimer = 0;
    }
  }

  // Movement vector
  const move = normalize(input.moveX, input.moveY);

  // Dash initiation
  if (input.dash && p.dashCooldown <= 0 && p.dashTime <= 0) {
    const dir = move.x !== 0 || move.y !== 0 ? move : { x: Math.cos(p.angle), y: Math.sin(p.angle) };
    p.dashDirX = dir.x;
    p.dashDirY = dir.y;
    p.dashTime = GAME.dashDuration;
    p.dashCooldown = GAME.dashCooldown;
    state.events.dash = true;
    spawnShockwave(state, p.x, p.y, 70, PALETTE.cyan, 3, 0.28);
    spawnParticleBurst(state, p.x, p.y, 12, PALETTE.cyan, 60, 210, 2, 4, 0.32);
  }

  if (p.dashTime > 0) {
    p.dashTime = Math.max(0, p.dashTime - dt);
    p.vx = p.dashDirX * GAME.dashSpeed;
    p.vy = p.dashDirY * GAME.dashSpeed;
    p.afterimages.push({ x: p.x, y: p.y, angle: p.angle, life: 0.24, maxLife: 0.24 });
  } else {
    const targetVx = move.x * GAME.playerSpeed;
    const targetVy = move.y * GAME.playerSpeed;
    const accel = move.x !== 0 || move.y !== 0 ? GAME.playerAccel : GAME.playerDrag;
    p.vx = lerp(p.vx, targetVx, 1 - Math.exp(-accel * dt));
    p.vy = lerp(p.vy, targetVy, 1 - Math.exp(-accel * dt));
  }

  p.x = clamp(p.x + p.vx * dt, p.radius + 14, state.width - p.radius - 14);
  p.y = clamp(p.y + p.vy * dt, p.radius + 14, state.height - p.radius - 14);
  p.tilt = lerp(p.tilt, clamp(p.vx / GAME.playerSpeed, -1, 1), 1 - Math.exp(-10 * dt));

  // Aiming
  if (input.aimX !== null && input.aimY !== null) {
    const targetAngle = Math.atan2(input.aimY - p.y, input.aimX - p.x);
    p.angle = lerpAngle(p.angle, targetAngle, 1 - Math.exp(-22 * dt));
  } else if (move.x !== 0 || move.y !== 0) {
    p.angle = lerpAngle(p.angle, Math.atan2(move.y, move.x), 1 - Math.exp(-14 * dt));
  }

  // Afterimage decay
  for (let i = p.afterimages.length - 1; i >= 0; i--) {
    p.afterimages[i].life -= dt;
    if (p.afterimages[i].life <= 0) {
      p.afterimages.splice(i, 1);
    }
  }

  // Thruster exhaust particles
  if (Math.random() < (p.dashTime > 0 ? 1 : 0.65)) {
    const tailX = p.x - Math.cos(p.angle) * (p.radius + 2);
    const tailY = p.y - Math.sin(p.angle) * (p.radius + 2);
    const spread = (Math.random() - 0.5) * 0.4;
    const speed = 90 + Math.random() * 90;
    state.particles.push({
      x: tailX,
      y: tailY,
      vx: -Math.cos(p.angle + spread) * speed + p.vx * 0.2,
      vy: -Math.sin(p.angle + spread) * speed + p.vy * 0.2,
      size: 2.2 + Math.random() * 2.5,
      life: 0.22 + Math.random() * 0.14,
      maxLife: 0.36,
      color: p.overdriveTime > 0 ? PALETTE.amber : p.dashTime > 0 ? PALETTE.white : PALETTE.cyan,
      drag: 3,
      glow: true,
    });
  }

  // Firing
  if (input.fire && p.fireCooldown <= 0) {
    firePlayerWeapon(state);
  }

  // Enemy spawning
  state.spawnTimer -= dt;
  const maxEnemies = Math.min(28, 7 + state.wave * 2);
  if (state.spawnTimer <= 0 && state.enemies.length < maxEnemies) {
    spawnEnemy(state);
    const baseDelay = Math.max(0.32, 1.18 - state.wave * 0.085);
    state.spawnTimer = baseDelay * (0.75 + Math.random() * 0.5);
  }

  // Update bullets
  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    b.life -= dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    if (
      b.life <= 0 ||
      b.x < -40 ||
      b.x > state.width + 40 ||
      b.y < -40 ||
      b.y > state.height + 40
    ) {
      state.bullets.splice(i, 1);
      continue;
    }

    if (b.fromEnemy) {
      if (circlesOverlap(b.x, b.y, b.radius, p.x, p.y, p.radius - 2)) {
        state.bullets.splice(i, 1);
        damagePlayer(state);
      }
      continue;
    }

    // Player bullet vs enemies
    let hitEnemy = false;
    for (let j = state.enemies.length - 1; j >= 0; j--) {
      const e = state.enemies[j];
      if (circlesOverlap(b.x, b.y, b.radius, e.x, e.y, e.radius)) {
        e.hp -= b.damage;
        e.hitFlash = 0.1;
        hitEnemy = true;
        state.events.hit = true;
        spawnParticleBurst(state, b.x, b.y, 4, b.color, 50, 150, 1.4, 2.8, 0.22);
        if (e.hp <= 0) {
          state.enemies.splice(j, 1);
          destroyEnemy(state, e);
        }
        break;
      }
    }
    if (hitEnemy) {
      state.bullets.splice(i, 1);
    }
  }

  // Update enemies
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const e = state.enemies[i];
    e.hitFlash = Math.max(0, e.hitFlash - dt);
    e.wobblePhase += dt * 3.2;

    const toPlayer = normalize(p.x - e.x, p.y - e.y);
    const waveSpeed = 1 + (state.wave - 1) * 0.055;

    if (e.kind === 'drone') {
      const perpX = -toPlayer.y;
      const perpY = toPlayer.x;
      const weave = Math.sin(e.wobblePhase) * 0.42;
      const speed = 135 * waveSpeed;
      e.vx = lerp(e.vx, (toPlayer.x + perpX * weave) * speed, 1 - Math.exp(-3.5 * dt));
      e.vy = lerp(e.vy, (toPlayer.y + perpY * weave) * speed, 1 - Math.exp(-3.5 * dt));
      e.angle = Math.atan2(e.vy, e.vx);
    } else if (e.kind === 'spinner') {
      const speed = 78 * waveSpeed;
      e.vx = lerp(e.vx, toPlayer.x * speed, 1 - Math.exp(-2.5 * dt));
      e.vy = lerp(e.vy, toPlayer.y * speed, 1 - Math.exp(-2.5 * dt));
      e.angle += e.spinSpeed * dt;
      e.fireTimer -= dt;
      if (e.fireTimer <= 0) {
        e.fireTimer = Math.max(1.5, 2.7 - state.wave * 0.08);
        const count = 6;
        for (let k = 0; k < count; k++) {
          const a = e.angle + (k / count) * Math.PI * 2;
          state.bullets.push({
            id: state.nextId++,
            x: e.x + Math.cos(a) * e.radius,
            y: e.y + Math.sin(a) * e.radius,
            vx: Math.cos(a) * GAME.enemyBulletSpeed,
            vy: Math.sin(a) * GAME.enemyBulletSpeed,
            radius: 5,
            damage: 1,
            life: 4.2,
            fromEnemy: true,
            color: PALETTE.magenta,
          });
        }
      }
    } else {
      const speed = 52 * waveSpeed;
      e.vx = lerp(e.vx, toPlayer.x * speed, 1 - Math.exp(-2 * dt));
      e.vy = lerp(e.vy, toPlayer.y * speed, 1 - Math.exp(-2 * dt));
      e.angle += e.spinSpeed * dt;
      e.fireTimer -= dt;
      if (e.fireTimer <= 0) {
        e.fireTimer = 2.6;
        const aim = Math.atan2(p.y - e.y, p.x - e.x);
        for (const offset of [-0.26, 0, 0.26]) {
          const a = aim + offset;
          state.bullets.push({
            id: state.nextId++,
            x: e.x + Math.cos(a) * e.radius,
            y: e.y + Math.sin(a) * e.radius,
            vx: Math.cos(a) * (GAME.enemyBulletSpeed * 1.15),
            vy: Math.sin(a) * (GAME.enemyBulletSpeed * 1.15),
            radius: 6,
            damage: 1,
            life: 4.4,
            fromEnemy: true,
            color: PALETTE.violet,
          });
        }
      }
    }

    e.x += e.vx * dt;
    e.y += e.vy * dt;

    // Player collision
    if (circlesOverlap(e.x, e.y, e.radius * 0.86, p.x, p.y, p.radius * 0.86)) {
      if (p.dashTime > 0) {
        // Phase-dash ram damages enemies!
        e.hp -= 3;
        e.hitFlash = 0.14;
        if (e.hp <= 0) {
          state.enemies.splice(i, 1);
          destroyEnemy(state, e);
        }
      } else {
        damagePlayer(state);
      }
    }
  }

  // Update shards
  for (let i = state.shards.length - 1; i >= 0; i--) {
    const s = state.shards[i];
    s.life -= dt;
    if (s.life <= 0) {
      state.shards.splice(i, 1);
      continue;
    }

    const dx = p.x - s.x;
    const dy = p.y - s.y;
    const dist = Math.hypot(dx, dy);
    if (dist < GAME.shardMagnetRange && dist > 1) {
      const pull = (1 - dist / GAME.shardMagnetRange) * 760;
      s.vx += (dx / dist) * pull * dt * 4;
      s.vy += (dy / dist) * pull * dt * 4;
    }
    const damping = Math.exp(-3.4 * dt);
    s.vx *= damping;
    s.vy *= damping;
    s.x += s.vx * dt;
    s.y += s.vy * dt;

    if (circlesOverlap(s.x, s.y, s.radius + 6, p.x, p.y, p.radius)) {
      state.score += s.value * state.combo;
      state.comboTimer = Math.min(GAME.comboDuration, state.comboTimer + 0.35);
      state.events.shardPicked = true;
      spawnParticleBurst(state, s.x, s.y, 4, s.color, 30, 110, 1.5, 2.5, 0.25);
      state.shards.splice(i, 1);
    }
  }

  // Update powerups
  for (let i = state.powerups.length - 1; i >= 0; i--) {
    const pu = state.powerups[i];
    pu.life -= dt;
    pu.pulse += dt * 4.5;
    if (pu.life <= 0) {
      state.powerups.splice(i, 1);
      continue;
    }
    pu.x += pu.vx * dt;
    pu.y += pu.vy * dt;
    pu.vx *= Math.exp(-1.5 * dt);
    pu.vy *= Math.exp(-1.5 * dt);

    if (circlesOverlap(pu.x, pu.y, pu.radius + 4, p.x, p.y, p.radius)) {
      if (pu.kind === 'overdrive') {
        p.overdriveTime = GAME.overdriveDuration;
        spawnFloatingText(state, p.x, p.y - 24, 'OVERDRIVE!', PALETTE.amber, 1.3);
        spawnShockwave(state, p.x, p.y, 150, PALETTE.amber, 3.5, 0.45);
      } else {
        p.hp = Math.min(p.maxHp, p.hp + 1);
        spawnFloatingText(state, p.x, p.y - 24, 'SHIELD +1', PALETTE.teal, 1.3);
        spawnShockwave(state, p.x, p.y, 140, PALETTE.teal, 3.5, 0.45);
      }
      state.events.powerupPicked = pu.kind;
      state.powerups.splice(i, 1);
    }
  }

  updateEffects(state, dt);
}
