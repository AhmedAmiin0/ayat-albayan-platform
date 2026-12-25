import { describe, expect, it } from 'vitest';
import { turnKind } from '../turn-kind';

describe('turnKind: only a man and a girl are never paired by themselves', () => {
  it.each([
    { teacher: 'female', child: 'female', on: 'offered', off: 'offered' },
    { teacher: 'female', child: 'male', on: 'offered', off: 'offered' },
    { teacher: 'male', child: 'male', on: 'offered', off: 'offered' },
    { teacher: 'male', child: 'female', on: null, off: 'asked' },
    { teacher: 'female', child: null, on: null, off: null },
    { teacher: 'male', child: null, on: null, off: null },
  ] as const)('$teacher and $child: rule on $on, off $off', ({ teacher, child, on, off }) => {
    expect(turnKind({ teacher, child, isRuleOn: true })).toBe(on);
    expect(turnKind({ teacher, child, isRuleOn: false })).toBe(off);
  });
});
