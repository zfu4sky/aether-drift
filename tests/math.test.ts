import { describe, expect, it } from 'vitest';
import { circlesOverlap, clamp, lerp, normalize, wrapUnit } from '../src/game/math';

describe('math utilities', () => {
  it('clamps numbers within bounds', () => {
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
    expect(clamp(4, 0, 10)).toBe(4);
  });

  it('interpolates linearly with lerp', () => {
    expect(lerp(0, 100, 0.25)).toBe(25);
    expect(lerp(10, 20, 1)).toBe(20);
  });

  it('normalizes vectors safely including zero vector', () => {
    expect(normalize(0, 0)).toEqual({ x: 0, y: 0 });
    const unit = normalize(3, 4);
    expect(unit.x).toBeCloseTo(0.6);
    expect(unit.y).toBeCloseTo(0.8);
  });

  it('detects circle overlaps accurately', () => {
    expect(circlesOverlap(0, 0, 10, 15, 0, 10)).toBe(true);
    expect(circlesOverlap(0, 0, 5, 20, 0, 5)).toBe(false);
  });

  it('wraps values into [0, 1)', () => {
    expect(wrapUnit(1.25)).toBeCloseTo(0.25);
    expect(wrapUnit(-0.25)).toBeCloseTo(0.75);
  });
});
