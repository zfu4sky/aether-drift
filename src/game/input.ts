import type { InputState } from './types';

export class InputController {
  private keys = new Set<string>();
  private pointerActive = false;
  private pointerX: number | null = null;
  private pointerY: number | null = null;
  private dashQueued = false;
  private target: HTMLElement;
  private onPauseToggle: () => void;

  constructor(target: HTMLElement, onPauseToggle: () => void) {
    this.target = target;
    this.onPauseToggle = onPauseToggle;

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    target.addEventListener('pointermove', this.handlePointerMove);
    target.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointerup', this.handlePointerUp);
  }

  destroy(): void {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.target.removeEventListener('pointermove', this.handlePointerMove);
    this.target.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointerup', this.handlePointerUp);
  }

  queueDash(): void {
    this.dashQueued = true;
  }

  read(): InputState {
    let moveX = 0;
    let moveY = 0;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveY += 1;

    const dash = this.dashQueued;
    this.dashQueued = false;

    const fire = this.pointerActive || this.keys.has('Space');

    return {
      moveX,
      moveY,
      fire,
      dash,
      aimX: this.pointerX,
      aimY: this.pointerY,
    };
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (
      event.code === 'ArrowUp' ||
      event.code === 'ArrowDown' ||
      event.code === 'ArrowLeft' ||
      event.code === 'ArrowRight' ||
      event.code === 'Space'
    ) {
      event.preventDefault();
    }

    if ((event.code === 'ShiftLeft' || event.code === 'ShiftRight') && !event.repeat) {
      this.dashQueued = true;
    }

    if ((event.code === 'KeyP' || event.code === 'Escape') && !event.repeat) {
      this.onPauseToggle();
    }

    this.keys.add(event.code);
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    this.keys.delete(event.code);
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.pointerActive = false;
  };

  private handlePointerMove = (event: PointerEvent): void => {
    const rect = this.target.getBoundingClientRect();
    this.pointerX = event.clientX - rect.left;
    this.pointerY = event.clientY - rect.top;
  };

  private handlePointerDown = (event: PointerEvent): void => {
    if (event.button === 2) {
      this.dashQueued = true;
      return;
    }
    this.handlePointerMove(event);
    this.pointerActive = true;
  };

  private handlePointerUp = (): void => {
    this.pointerActive = false;
  };
}
