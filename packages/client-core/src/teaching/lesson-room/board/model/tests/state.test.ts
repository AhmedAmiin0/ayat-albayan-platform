import { aStroke } from '@ab/shared/testing';
import { describe, expect, it } from 'vitest';
import { lastStrokeOf, normalize, round4, strokeId } from '..';

describe('board geometry and strokes', () => {
  it('normalises a point to 0–1 of the drawn board, clamped and rounded to 4 decimals', () => {
    const rect = { left: 100, top: 50, width: 800, height: 450 };
    expect(normalize({ x: 500, y: 275 }, rect)).toEqual([0.5, 0.5]);
    expect(normalize({ x: 0, y: 1000 }, rect)).toEqual([0, 1]);
    expect(normalize({ x: 100 + 800 / 3, y: 50 }, rect)).toEqual([0.3333, 0]);
    expect(normalize({ x: 1, y: 1 }, { left: 0, top: 0, width: 0, height: 0 })).toEqual([0, 0]);
    expect(round4(0.123456)).toBe(0.1235);
  });

  it('a phone stroke lands at the same 0–1 spot on any screen size', () => {
    const phone = { left: 0, top: 0, width: 360, height: 202.5 };
    const tablet = { left: 20, top: 40, width: 1024, height: 576 };
    const laptop = { left: 0, top: 0, width: 1600, height: 900 };
    const at = (r: typeof phone) =>
      normalize({ x: r.left + r.width / 4, y: r.top + r.height / 2 }, r);
    expect(at(phone)).toEqual([0.25, 0.5]);
    expect(at(tablet)).toEqual([0.25, 0.5]);
    expect(at(laptop)).toEqual([0.25, 0.5]);
  });

  it('finds the newest stroke of one author', () => {
    const list = ['a1:a', 'b1:b', 'a2:a', 'b2:b'].map((x) => {
      const [id = '', by = ''] = x.split(':');
      return aStroke().id(id).by(by).build();
    });
    expect(lastStrokeOf(list, 'a')?.id).toBe('a2');
    expect(lastStrokeOf(list, 'c')).toBeUndefined();
  });

  it('stroke ids carry the author and differ per stroke, even after a rejoin', () => {
    expect(strokeId('me', 1)).toMatch(/^me#1\.[a-z0-9]{8}$/);
    expect(strokeId('me', 1)).not.toBe(strokeId('me', 2));
    expect(strokeId('me', 1)).not.toBe(strokeId('me', 1));
  });
});
