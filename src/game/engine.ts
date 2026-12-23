import { SoundEngine } from './audio';
import { InputController } from './input';
import { renderGameState } from './renderer';
import {
  createGameState,
  getHudSnapshot,
  resetForNewRun,
  resizeGameState,
  stepGameState,
} from './state';
import type { GameState, HudSnapshot } from './types';

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private state: GameState;
  private input: InputController;
  private sound: SoundEngine;
  private onHud: (hud: HudSnapshot) => void;
  private rafId: number | null = null;
  private lastTimestamp = 0;

  constructor(canvas: HTMLCanvasElement, onHud: (hud: HudSnapshot) => void) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context.');
    }
    this.ctx = context;
    this.onHud = onHud;
    this.sound = new SoundEngine();
    this.state = createGameState(window.innerWidth, window.innerHeight);
    this.input = new InputController(canvas, () => this.togglePause());

    this.resize();
    window.addEventListener('resize', this.resize);
  }

  start(): void {
    if (this.rafId !== null) return;
    this.lastTimestamp = performance.now();
    this.onHud(getHudSnapshot(this.state));
    this.rafId = requestAnimationFrame(this.loop);
  }

  destroy(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this.resize);
    this.input.destroy();
  }

  startNewGame(): void {
    this.sound.unlock();
    resetForNewRun(this.state);
    this.onHud(getHudSnapshot(this.state));
  }

  togglePause(): void {
    if (this.state.phase === 'playing') {
      this.state.phase = 'paused';
    } else if (this.state.phase === 'paused') {
      this.state.phase = 'playing';
      this.lastTimestamp = performance.now();
    }
    this.onHud(getHudSnapshot(this.state));
  }

  toggleMute(): boolean {
    this.sound.unlock();
    return this.sound.toggleMute();
  }

  triggerDash(): void {
    this.input.queueDash();
  }

  private resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    resizeGameState(this.state, width, height);
  };

  private playEvents(): void {
    const ev = this.state.events;
    if (ev.shot) this.sound.playShot();
    if (ev.dash) this.sound.playDash();
    if (ev.enemyKilled) this.sound.playExplosion(ev.enemyKilled);
    if (ev.shardPicked) this.sound.playShard();
    if (ev.powerupPicked) this.sound.playPowerup(ev.powerupPicked);
    if (ev.playerDamaged) this.sound.playDamage();
    if (ev.waveUp) this.sound.playWaveUp();
  }

  private loop = (timestamp: number): void => {
    const dt = (timestamp - this.lastTimestamp) / 1000;
    this.lastTimestamp = timestamp;

    const input = this.input.read();
    stepGameState(this.state, input, dt);
    this.playEvents();
    renderGameState(this.ctx, this.state);
    this.onHud(getHudSnapshot(this.state));

    this.rafId = requestAnimationFrame(this.loop);
  };
}
