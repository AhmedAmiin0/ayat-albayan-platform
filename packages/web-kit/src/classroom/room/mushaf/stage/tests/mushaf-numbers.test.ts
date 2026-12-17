import { describe, expect, it } from 'vitest';
import { MUSHAF_FONT_FAMILY } from '@ab/shared/mushaf';
import css from '@ab/web-kit/index.css?raw';
import { mushafNumber } from '@ab/web-kit/classroom/room/mushaf/stage/mushaf-numbers';

describe('mushaf numbers and font', () => {
  it('writes numbers in Arabic-Indic digits in the Arabic UI', () => {
    expect(mushafNumber(604)).toBe('٦٠٤');
  });

  it('draws the page in the font the text set loads', () => {
    expect(css).toContain(`--font-mushaf: '${MUSHAF_FONT_FAMILY}'`);
  });
});
