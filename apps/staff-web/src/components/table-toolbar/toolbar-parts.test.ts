import { describe, expect, it, vi } from 'vitest';
import { clearAllOf, toolbarParts } from './toolbar-parts';
import type { ColumnFilterControl } from './types';

const control = (key: string, value: string): ColumnFilterControl => ({
  id: key,
  key,
  label: key,
  filter: { kind: 'text' },
  value,
  onChange: vi.fn(),
});

describe('clearAllOf', () => {
  it('lets the page clear its own filters with every panel key', () => {
    const page = vi.fn();
    const server = vi.fn();
    clearAllOf([control('a', 'x'), control('b', '')], page, server)();
    expect(page).toHaveBeenCalledWith(['a', 'b']);
    expect(server).not.toHaveBeenCalled();
  });

  it('drops the keys through the server filters when the page has none', () => {
    const server = vi.fn();
    clearAllOf([control('a', 'x')], undefined, server)();
    expect(server).toHaveBeenCalledWith(['a']);
  });

  it('empties each set control when nothing owns the clear', () => {
    const set = control('a', 'x');
    const empty = control('b', '');
    clearAllOf([set, empty])();
    expect(set.onChange).toHaveBeenCalledWith('');
    expect(empty.onChange).not.toHaveBeenCalled();
  });
});

describe('toolbarParts', () => {
  it('takes the search control out of the panel unless the page has its own search', () => {
    const box = { ...control('q', ''), search: true };
    expect(toolbarParts([box, control('a', '')], {}).search).toBe(box);
    expect(toolbarParts([box], { search: 'own' }).panel).toEqual([box]);
  });

  it('puts the page chips before the column chips', () => {
    const chip = { id: 'p', label: 'page', value: 'v', onRemove: vi.fn() };
    const extra = { fields: null, chips: [chip], onClearAll: vi.fn() };
    const { chips } = toolbarParts([control('a', 'x')], { extra, search: 'own' });
    expect(chips.map((c) => c.id)).toEqual(['p', 'col:a']);
  });

  it('has fields with panel controls or page filters only', () => {
    expect(toolbarParts([], {}).hasFields).toBe(false);
    expect(toolbarParts([control('a', '')], { search: 'own' }).hasFields).toBe(true);
    const extra = { fields: null, chips: [], onClearAll: vi.fn() };
    expect(toolbarParts([], { extra }).hasFields).toBe(true);
  });
});
