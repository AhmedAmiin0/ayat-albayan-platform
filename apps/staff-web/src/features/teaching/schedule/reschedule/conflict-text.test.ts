import { describe, expect, it } from 'vitest';
import { namePrefix } from './conflict-text';

describe('namePrefix', () => {
  const names = { s1: 'سارة' };

  it('names the student before their clash', () => {
    expect(namePrefix(names, 's1')).toBe('سارة: ');
  });

  it('is empty for a clash with no student or an unknown one', () => {
    expect(namePrefix(names, undefined)).toBe('');
    expect(namePrefix(names, 's2')).toBe('');
  });
});
