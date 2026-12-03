import { describe, expect, it } from 'vitest';
import { boxClass, tableClass } from './data-table-classes';

describe('boxClass', () => {
  it('scrolls sideways by default', () => {
    expect(boxClass()).toBe('relative overflow-x-auto');
  });
  it('adds the fixed box and the stacked rows when asked', () => {
    expect(boxClass(false, true)).toContain('max-sm:[&_tbody_tr]:flex');
    expect(boxClass(true, false)).not.toContain('max-sm:[&_tbody_tr]:flex');
    expect(boxClass(true, false)).not.toBe(boxClass());
  });
});

describe('tableClass', () => {
  it('fills the box only when a filled table is empty', () => {
    expect(tableClass(true, true)).toContain('h-full');
    expect(tableClass(true, false)).not.toContain('h-full');
    expect(tableClass(false, true)).not.toContain('h-full');
  });
});
