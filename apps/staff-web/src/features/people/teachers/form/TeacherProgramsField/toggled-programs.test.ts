import { describe, expect, it } from 'vitest';
import { toggledPrograms } from './toggled-programs';

describe('toggledPrograms', () => {
  it('adds a ticked program at the end', () => {
    expect(toggledPrograms(['quran'], 'arabic', true)).toEqual(['quran', 'arabic']);
  });

  it('removes an unticked program', () => {
    expect(toggledPrograms(['quran', 'arabic'], 'quran', false)).toEqual(['arabic']);
  });
});
