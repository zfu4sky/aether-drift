import './style.css';
import { GameEngine } from './game/engine';
import type { HudSnapshot } from './game/types';

const HIGH_SCORE_KEY = 'aether-drift-high-score-v1';

function getElement<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing required element #${id}`);
  }
  return el as T;
}

function loadHighScore(): number {
  try {
    const raw = window.localStorage.getItem(HIGH_SCORE_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveHighScore(value: number): void {
  try {
    window.localStorage.setItem(HIGH_SCORE_KEY, String(Math.floor(value)));
  } catch {
    // Ignore storage quota/privacy mode failures.
  }
}

const canvas = getElement<HTMLCanvasElement>('game-canvas');
const hud = getElement<HTMLElement>('hud');
const hudScore = getElement<HTMLElement>('hud-score');
const hudWave = getElement<HTMLElement>('hud-wave');
const hudCombo = getElement<HTMLElement>('hud-combo');
const hudComboBar = getElement<HTMLElement>('hud-combo-bar');
const hudHp = getElement<HTMLElement>('hud-hp');
const hudDashBar = getElement<HTMLElement>('hud-dash-bar');
const hudOverdriveWrap = getElement<HTMLElement>('hud-overdrive-wrap');
const hudOverdriveBar = getElement<HTMLElement>('hud-overdrive-bar');

const overlayTitle = getElement<HTMLElement>('overlay-title');
const overlayPause = getElement<HTMLElement>('overlay-pause');
const overlayGameOver = getElement<HTMLElement>('overlay-gameover');

const titleBest = getElement<HTMLElement>('title-best');
const finalScore = getElement<HTMLElement>('final-score');
const finalBest = getElement<HTMLElement>('final-best');
const finalWave = getElement<HTMLElement>('final-wave');
const finalKills = getElement<HTMLElement>('final-kills');

const btnStart = getElement<HTMLButtonElement>('btn-start');
const btnResume = getElement<HTMLButtonElement>('btn-resume');
const btnRestartPause = getElement<HTMLButtonElement>('btn-restart-pause');
const btnRetry = getElement<HTMLButtonElement>('btn-retry');
const btnPause = getElement<HTMLButtonElement>('btn-pause');
const btnMute = getElement<HTMLButtonElement>('btn-mute');

let highScore = loadHighScore();
titleBest.textContent = highScore.toLocaleString();

let lastPhase: HudSnapshot['phase'] | null = null;
let lastMaxHp = 0;

function syncHpPips(hp: number, maxHp: number): void {
  if (maxHp !== lastMaxHp) {
    hudHp.innerHTML = '';
    for (let i = 0; i < maxHp; i++) {
      const pip = document.createElement('span');
      pip.className = 'hp-pip';
      hudHp.appendChild(pip);
    }
    lastMaxHp = maxHp;
  }
  const pips = hudHp.children;
  for (let i = 0; i < pips.length; i++) {
    pips[i].classList.toggle('active', i < hp);
  }
}

function handleHud(snapshot: HudSnapshot): void {
  hudScore.textContent = snapshot.score.toLocaleString();
  hudWave.textContent = String(snapshot.wave);
  hudCombo.textContent = `x${snapshot.combo}`;
  hudComboBar.style.width = `${Math.round(snapshot.comboRatio * 100)}%`;
  hudDashBar.style.width = `${Math.round(snapshot.dashReadyRatio * 100)}%`;
  syncHpPips(snapshot.hp, snapshot.maxHp);

  if (snapshot.overdriveRatio > 0) {
    hudOverdriveWrap.classList.remove('hidden');
    hudOverdriveBar.style.width = `${Math.round(snapshot.overdriveRatio * 100)}%`;
  } else {
    hudOverdriveWrap.classList.add('hidden');
  }

  if (snapshot.phase !== lastPhase) {
    lastPhase = snapshot.phase;
    overlayTitle.classList.toggle('hidden', snapshot.phase !== 'title');
    overlayPause.classList.toggle('hidden', snapshot.phase !== 'paused');
    overlayGameOver.classList.toggle('hidden', snapshot.phase !== 'gameover');
    hud.classList.toggle('hidden', snapshot.phase === 'title');

    if (snapshot.phase === 'gameover') {
      if (snapshot.score > highScore) {
        highScore = snapshot.score;
        saveHighScore(highScore);
      }
      finalScore.textContent = snapshot.score.toLocaleString();
      finalBest.textContent = highScore.toLocaleString();
      finalWave.textContent = String(snapshot.wave);
      finalKills.textContent = String(snapshot.kills);
      titleBest.textContent = highScore.toLocaleString();
    }
  }
}

// Prevent right-click menu on canvas so right-click can trigger phase dash cleanly
canvas.addEventListener('contextmenu', (event) => event.preventDefault());

const engine = new GameEngine(canvas, handleHud);
engine.start();

btnStart.addEventListener('click', () => engine.startNewGame());
btnResume.addEventListener('click', () => engine.togglePause());
btnRestartPause.addEventListener('click', () => engine.startNewGame());
btnRetry.addEventListener('click', () => engine.startNewGame());
btnPause.addEventListener('click', () => engine.togglePause());
btnMute.addEventListener('click', () => {
  const muted = engine.toggleMute();
  btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
});
