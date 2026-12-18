import { aStroke } from '@ab/shared/testing';
import { fitBoard, strokePath, strokeWidth } from '../board-paths';

describe('board paths', () => {
  it('draws the 0–1 points on the 1600×900 board, as the web canvas does', () => {
    const s = aStroke().pts([0.25, 0.5, 0.75, 0.5]).build();
    expect(strokePath(s)).toBe('M400.0 450.0L1200.0 450.0');
  });

  it('a tap still leaves a dot; no points draw nothing', () => {
    expect(strokePath(aStroke().pts([0.5, 0.5]).build())).toBe('M800.0 450.0l0.1 0');
    expect(strokePath(aStroke().pts([]).build())).toBe('');
  });

  it('pen and eraser widths scale with the board, at least one unit', () => {
    expect(strokeWidth(aStroke().build())).toBeCloseTo(6.4);
    expect(strokeWidth(aStroke().eraser().build())).toBeCloseTo(48);
    expect(strokeWidth({ ...aStroke().build(), width: 0 })).toBe(1);
  });

  it('fits a 16:9 box in a tall phone and in a wide one', () => {
    expect(fitBoard({ width: 360, height: 600 })).toEqual({ width: 360, height: 202.5 });
    expect(fitBoard({ width: 800, height: 180 })).toEqual({ width: 320, height: 180 });
    expect(fitBoard({ width: -1, height: 100 })).toEqual({ width: 0, height: 0 });
  });
});
