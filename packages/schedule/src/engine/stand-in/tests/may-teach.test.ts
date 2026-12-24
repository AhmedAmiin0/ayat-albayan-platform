import { describe, expect, it } from 'vitest';
import { mayTeach } from '../may-teach';
import { boy, girl, unknownStudent } from './teacher.builder';

describe('mayTeach: never a man for a girl (docs/81 §5.5)', () => {
  it.each([
    ['a man, a girl', 'male', girl(), false],
    ['a man, a girl whose family asked for a man', 'male', girl('male'), false],
    ['a man, a student whose gender nobody entered', 'male', unknownStudent(), false],
    ['a man, a boy', 'male', boy(), true],
    ['a woman, a girl', 'female', girl(), true],
    ['a woman, a boy', 'female', boy(), true],
    ['a woman, a student whose gender nobody entered', 'female', unknownStudent(), true],
  ] as const)('%s', (_label, gender, student, allowed) => {
    expect(mayTeach({ gender }, student)).toBe(allowed);
  });
});
