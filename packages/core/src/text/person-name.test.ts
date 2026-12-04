import { describe, expect, it } from 'vitest';
import { personName } from '../schemas/common';
import { readableName } from './person-name';

describe('readableName', () => {
  it.each([
    ['  أم سارة ', 'أم سارة'],
    ['أ. سلمى', 'أ. سلمى'],
    ["Umm Ja'far", "Umm Ja'far"],
    ['سارة 🌸', 'سارة 🌸'],
    ['ناشئة 2', 'ناشئة 2'],
  ])('keeps a name with letters: %s', (raw, name) => {
    expect(readableName(raw)).toBe(name);
  });

  it.each([
    null,
    undefined,
    '',
    '   ',
    '-',
    '—',
    '..',
    '🌸🌸',
    'م',
    '+966 55 000 0000',
    '0501234567',
    '@abu_ali',
  ])('has no readable name: %s', (raw) => {
    expect(readableName(raw)).toBeNull();
  });
});

describe('personName schema', () => {
  it('reports a blank name once, as too short', () => {
    const issues = personName.safeParse('  ').error?.issues ?? [];
    expect(issues.map((i) => i.code)).toEqual(['too_small']);
  });

  it('trims a typed name with letters', () => {
    expect(personName.parse('  أم جود ')).toBe('أم جود');
  });

  it.each(['', '-', '🌸', 'x', '0501234567', '@handle'])('refuses %s', (raw) => {
    expect(personName.safeParse(raw).success).toBe(false);
  });
});
