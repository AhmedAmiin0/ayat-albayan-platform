import { describe, expect, it } from 'vitest';
import { kindWord } from '../kind-word';

describe('kindWord', () => {
  it.each([
    ['معهد النور', 'النور', 'معهد'],
    ['أكاديمية آيات البيان', 'آيات البيان', 'أكاديمية'],
    ['Al Noor Academy', 'Al Noor', 'Academy'],
    ['معهد النور الدولي', 'النور', 'معهد الدولي'],
    ['  معهد   النور ', ' النور ', 'معهد'],
    ['Al Al Noor', 'Al Noor', 'Al'],
  ])('%s without %s leaves %s', (name, short, kind) => {
    expect(kindWord(name, short)).toBe(kind);
  });

  it.each([
    ['the short name is the whole name', 'النور', 'النور'],
    ['the short name is not in the name', 'معهد النور', 'الهدى'],
    ['only a part of a word matches', 'معهد النورين', 'النور'],
    ['the words stand in another order', 'Noor Al Academy', 'Al Noor'],
    ['the short name is longer', 'النور', 'معهد النور'],
    ['there is no short name', 'معهد النور', ' '],
    ['there is no name', '', 'النور'],
  ])('is empty when %s', (_case, name, short) => {
    expect(kindWord(name, short)).toBe('');
  });
});
