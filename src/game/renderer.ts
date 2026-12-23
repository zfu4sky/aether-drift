import { PALETTE } from './constants';
import type { Enemy, GameState, Powerup } from './types';

function drawSpaceBackground(ctx: CanvasRenderingContext2D, state: GameState): void {
  const { width, height } = state;

  // Deep radial space gradient
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.42,
    40,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.78,
  );
  grad.addColorStop(0, PALETTE.bgHorizon);
  grad.addColorStop(1, PALETTE.bgDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Drifting bioluminescent nebula clouds
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const minDim = Math.min(width, height);
  for (const blob of state.nebula) {
    const bx = blob.x * width;
    const by = blob.y * height;
    const r = minDim * blob.radiusFactor;
    const nGrad = ctx.createRadialGradient(bx, by, 0, bx, by, r);
    nGrad.addColorStop(0, blob.color);
    nGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = nGrad;
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Subtle synth-grid horizon shimmer
  ctx.save();
  const gridSpacing = 72;
  const offsetY = (state.time * 24) % gridSpacing;
  ctx.strokeStyle = 'rgba(61, 245, 255, 0.042)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 0; x <= width; x += gridSpacing) {
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
  }
  for (let y = offsetY; y <= height; y += gridSpacing) {
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
  }
  ctx.stroke();
  ctx.restore();

  // Multi-depth twinkling parallax starfield
  for (const star of state.stars) {
    const alpha = 0.3 + star.depth * 0.55 + Math.sin(star.twinklePhase) * 0.16;
    ctx.globalAlpha = Math.max(0.1, Math.min(1, alpha));
    ctx.fillStyle = star.color;
    ctx.beginPath();
    ctx.arc(star.x * width, star.y * height, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShipShape(
  ctx: CanvasRenderingContext2D,
  radius: number,
  fill: string,
  stroke: string,
  glowColor: string,
  thrusterScale = 1,
): void {
  // Glowing plasma thruster flame
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const flameLen = radius * (0.95 + thrusterScale * 0.65);
  const fGrad = ctx.createLinearGradient(-radius * 0.7, 0, -radius * 0.7 - flameLen, 0);
  fGrad.addColorStop(0, PALETTE.white);
  fGrad.addColorStop(0.35, glowColor);
  fGrad.addColorStop(1, 'rgba(61,245,255,0)');
  ctx.fillStyle = fGrad;
  ctx.beginPath();
  ctx.moveTo(-radius * 0.65, -radius * 0.34);
  ctx.lineTo(-radius * 0.7 - flameLen, 0);
  ctx.lineTo(-radius * 0.65, radius * 0.34);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Sleek delta hull
  ctx.shadowColor = glowColor;
  ctx.shadowBlur = 16;
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(radius * 1.25, 0);
  ctx.lineTo(-radius * 0.75, -radius * 0.85);
  ctx.lineTo(-radius * 0.35, 0);
  ctx.lineTo(-radius * 0.75, radius * 0.85);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner luminous cockpit core
  ctx.shadowBlur = 8;
  ctx.fillStyle = PALETTE.white;
  ctx.beginPath();
  ctx.moveTo(radius * 0.55, 0);
  ctx.lineTo(-radius * 0.1, -radius * 0.25);
  ctx.lineTo(-radius * 0.1, radius * 0.25);
  ctx.closePath();
  ctx.fill();
}

function drawPlayer(ctx: CanvasRenderingContext2D, state: GameState): void {
  const p = state.player;
  const glowColor = p.overdriveTime > 0 ? PALETTE.amber : PALETTE.cyan;

  // Dash afterimages
  for (const ghost of p.afterimages) {
    const t = ghost.life / ghost.maxLife;
    ctx.save();
    ctx.translate(ghost.x, ghost.y);
    ctx.rotate(ghost.angle);
    ctx.globalAlpha = t * 0.38;
    ctx.fillStyle = glowColor;
    ctx.beginPath();
    ctx.moveTo(p.radius * 1.2, 0);
    ctx.lineTo(-p.radius * 0.75, -p.radius * 0.8);
    ctx.lineTo(-p.radius * 0.35, 0);
    ctx.lineTo(-p.radius * 0.75, p.radius * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  if (state.phase === 'gameover') {
    return;
  }

  // Flicker briefly while invulnerable after taking a hit
  if (p.invulnTime > 0 && Math.floor(state.time * 20) % 2 === 0) {
    return;
  }

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  const pulse = 0.85 + Math.sin(p.thrusterPhase) * 0.25;
  drawShipShape(
    ctx,
    p.radius,
    p.overdriveTime > 0 ? 'rgba(255, 190, 61, 0.28)' : 'rgba(61, 245, 255, 0.24)',
    glowColor,
    glowColor,
    p.dashTime > 0 ? 1.9 : pulse,
  );

  // Subtle energy shield halo
  if (p.dashTime > 0 || p.overdriveTime > 0) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 14;
    ctx.strokeStyle = glowColor;
    ctx.globalAlpha = p.dashTime > 0 ? 0.75 : 0.35 + Math.sin(state.time * 8) * 0.12;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, p.radius + 9, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy): void {
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.rotate(enemy.angle);

  const flash = enemy.hitFlash > 0;
  const r = enemy.radius;

  if (enemy.kind === 'drone') {
    const color = flash ? PALETTE.white : PALETTE.coral;
    ctx.shadowColor = color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = flash ? PALETTE.white : 'rgba(255, 82, 108, 0.24)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r * 1.15, 0);
    ctx.lineTo(0, -r * 0.85);
    ctx.lineTo(-r, 0);
    ctx.lineTo(0, r * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (enemy.kind === 'spinner') {
    const color = flash ? PALETTE.white : PALETTE.magenta;
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = flash ? PALETTE.white : 'rgba(255, 79, 216, 0.2)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const sides = 6;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = PALETTE.white;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const color = flash ? PALETTE.white : PALETTE.violet;
    ctx.shadowColor = color;
    ctx.shadowBlur = 22;
    ctx.fillStyle = flash ? PALETTE.white : 'rgba(157, 107, 255, 0.24)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    const sides = 8;
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2;
      const wobble = i % 2 === 0 ? 1 : 0.82;
      const px = Math.cos(a) * r * wobble;
      const py = Math.sin(a) * r * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner core
    ctx.fillStyle = PALETTE.magenta;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
    ctx.fill();

    // Health arc around Behemoth
    ctx.rotate(-enemy.angle);
    const ratio = Math.max(0, enemy.hp / enemy.maxHp);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, r + 7, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = PALETTE.cyan;
    ctx.beginPath();
    ctx.arc(0, 0, r + 7, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPowerup(ctx: CanvasRenderingContext2D, pu: Powerup): void {
  const color = pu.kind === 'overdrive' ? PALETTE.amber : PALETTE.teal;
  const scale = 1 + Math.sin(pu.pulse) * 0.14;
  ctx.save();
  ctx.translate(pu.x, pu.y);
  ctx.scale(scale, scale);
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.strokeStyle = color;
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.arc(0, 0, pu.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = PALETTE.white;
  if (pu.kind === 'overdrive') {
    // Lightning / star icon
    ctx.beginPath();
    ctx.moveTo(2, -7);
    ctx.lineTo(-4, 1);
    ctx.lineTo(0, 1);
    ctx.lineTo(-2, 7);
    ctx.lineTo(5, -1);
    ctx.lineTo(1, -1);
    ctx.closePath();
    ctx.fill();
  } else {
    // Plus / shield icon
    ctx.fillRect(-6, -2, 12, 4);
    ctx.fillRect(-2, -6, 4, 12);
  }
  ctx.restore();
}

export function renderGameState(ctx: CanvasRenderingContext2D, state: GameState): void {
  ctx.save();

  // Subtle screen shake
  if (state.shake > 0.1) {
    const sx = (Math.random() - 0.5) * state.shake * 1.4;
    const sy = (Math.random() - 0.5) * state.shake * 1.4;
    ctx.translate(sx, sy);
  }

  drawSpaceBackground(ctx, state);

  // Additive shockwaves
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const sw of state.shockwaves) {
    const alpha = Math.max(0, sw.life / sw.maxLife);
    ctx.strokeStyle = sw.color;
    ctx.globalAlpha = alpha * 0.72;
    ctx.lineWidth = sw.lineWidth * alpha;
    ctx.beginPath();
    ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Energy shards
  for (const s of state.shards) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(state.time * 3.5 + s.id);
    ctx.shadowColor = s.color;
    ctx.shadowBlur = 10;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(0, -s.radius);
    ctx.lineTo(s.radius * 0.7, 0);
    ctx.lineTo(0, s.radius);
    ctx.lineTo(-s.radius * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Power-ups
  for (const pu of state.powerups) {
    drawPowerup(ctx, pu);
  }

  // Bullets
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const b of state.bullets) {
    ctx.shadowColor = b.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = b.fromEnemy ? b.color : PALETTE.white;
    ctx.beginPath();
    if (b.fromEnemy) {
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    } else {
      const ang = Math.atan2(b.vy, b.vx);
      ctx.ellipse(b.x, b.y, b.radius * 2.5, b.radius * 0.85, ang, 0, Math.PI * 2);
    }
    ctx.fill();
  }
  ctx.restore();

  // Enemies
  for (const e of state.enemies) {
    drawEnemy(ctx, e);
  }

  // Player
  drawPlayer(ctx, state);

  // Additive glowing particles
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const p of state.particles) {
    const t = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = t;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.4 + 0.6 * t), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Floating score popups
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const ft of state.floatingTexts) {
    const t = Math.max(0, ft.life / ft.maxLife);
    ctx.globalAlpha = t;
    ctx.font = `700 ${Math.round(14 * ft.scale)}px "Space Grotesk", system-ui, sans-serif`;
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.restore();

  // Wave banner
  if (state.bannerTimer > 0 && state.phase === 'playing') {
    const alpha = Math.min(1, state.bannerTimer * 1.1);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '800 40px "Space Grotesk", system-ui, sans-serif';
    ctx.shadowColor = PALETTE.cyan;
    ctx.shadowBlur = 24;
    ctx.fillStyle = PALETTE.white;
    ctx.fillText(state.bannerText, state.width * 0.5, state.height * 0.23);
    ctx.restore();
  }

  ctx.restore();
}
