import { describe, expect, it } from 'vitest';
import { lazyRow } from './lazy-row';

describe('lazyRow', () => {
  it('lets the browser skip an off-screen row and keeps its estimated height', () => {
    expect(lazyRow).toContain('[content-visibility:auto]');
    expect(lazyRow).toMatch(/\[contain-intrinsic-size:auto_\d+px\]/);
  });
});
