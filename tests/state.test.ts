import { describe, expect, it } from 'vitest';
import {
  createGameState,
  resetForNewRun,
  spawnEnemy,
  stepGameState,
} from '../src/game/state';
import type { InputState } from '../src/game/types';

const idleInput: InputState = {
  moveX: 0,
  moveY: 0,
  fire: false,
  dash: false,
  aimX: null,
  aimY: null,
};

describe('game state simulation', () => {
  it('initializes in title phase with stars and nebula', () => {
    const state = createGameState(1280, 720);
    expect(state.phase).toBe('title');
    expect(state.stars.length).toBeGreaterThan(0);
    expect(state.nebula.length).toBeGreaterThan(0);
  });

  it('resets cleanly into playing phase on new run', () => {
    const state = createGameState(1280, 720);
    state.score = 9999;
    state.wave = 5;
    resetForNewRun(state);
    expect(state.phase).toBe('playing');
    expect(state.score).toBe(0);
    expect(state.wave).toBe(1);
    expect(state.player.hp).toBe(state.player.maxHp);
  });

  it('clamps player inside arena bounds when moving right', () => {
    const state = createGameState(400, 400);
    resetForNewRun(state);
    for (let i = 0; i < 60; i++) {
      stepGameState(state, { ...idleInput, moveX: 1 }, 0.04);
    }
    expect(state.player.x).toBeLessThanOrEqual(400 - state.player.radius - 14 + 0.01);
  });

  it('fires player bullets when fire input is active', () => {
    const state = createGameState(800, 600);
    resetForNewRun(state);
    stepGameState(state, { ...idleInput, fire: true }, 0.016);
    expect(state.bullets.length).toBeGreaterThanOrEqual(2);
    expect(state.events.shot).toBe(true);
  });

  it('destroys enemies, awards score, and spawns energy shards', () => {
    const state = createGameState(800, 600);
    resetForNewRun(state);
    const enemy = spawnEnemy(state, 'drone', state.player.x, state.player.y - 45);
    enemy.hp = 1;

    stepGameState(
      state,
      {
        ...idleInput,
        fire: true,
        aimX: enemy.x,
        aimY: enemy.y,
      },
      0.016,
    );

    // Advance until projectiles connect
    for (let i = 0; i < 10 && state.enemies.length > 0; i++) {
      stepGameState(state, idleInput, 0.016);
    }

    expect(state.kills).toBeGreaterThanOrEqual(1);
    expect(state.score).toBeGreaterThan(0);
    expect(state.shards.length).toBeGreaterThan(0);
  });

  it('triggers phase dash and puts dash on cooldown', () => {
    const state = createGameState(800, 600);
    resetForNewRun(state);
    stepGameState(state, { ...idleInput, moveX: 1, dash: true }, 0.016);
    expect(state.events.dash).toBe(true);
    expect(state.player.dashCooldown).toBeGreaterThan(0);
    expect(state.player.dashTime).toBeGreaterThan(0);
  });

  it('does not advance simulation while paused', () => {
    const state = createGameState(800, 600);
    resetForNewRun(state);
    state.phase = 'paused';
    const initialX = state.player.x;
    stepGameState(state, { ...idleInput, moveX: 1, fire: true }, 0.05);
    expect(state.player.x).toBe(initialX);
    expect(state.bullets.length).toBe(0);
  });
});
