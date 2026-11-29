import { describe, expect, it } from 'vitest';
import { sortNow } from './head-label';

const toggle = () => undefined;

describe('sortNow', () => {
  it('reads the sorted direction', () => {
    expect(sortNow({ dir: 'asc', toggle })).toBe('asc');
    expect(sortNow({ dir: 'desc', toggle })).toBe('desc');
  });

  it('reads an unsorted or unsortable column as none', () => {
    expect(sortNow({ dir: false, toggle })).toBe('none');
    expect(sortNow(null)).toBe('none');
  });
});
