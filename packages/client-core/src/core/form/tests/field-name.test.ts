import { describe, expect, it } from 'vitest';
import { fieldName } from '../field-name';

describe('fieldName', () => {
  it.each([
    ['', ''],
    ['full_name', 'full_name'],
    ['items.0.name', 'items[0].name'],
    ['a.12', 'a[12]'],
    ['a.b', 'a.b'],
  ])('%s → %s', (path, name) => {
    expect(fieldName(path)).toBe(name);
  });
});
