import { describe, expect, it } from 'vitest';
import { mayTeach } from '../may-teach';
import { boy, girl, unknownStudent } from './teacher.builder';

describe('mayTeach: never a man for a girl (docs/81 §5.5)', () => {
  it.each([
    { who: 'a man, a girl', gender: 'male', student: girl(), allowed: false },
    {
      who: 'a man, a girl whose family asked for a man',
      gender: 'male',
      student: girl('male'),
      allowed: false,
    },
    {
      who: 'a man, a student whose gender nobody entered',
      gender: 'male',
      student: unknownStudent(),
      allowed: false,
    },
    { who: 'a man, a boy', gender: 'male', student: boy(), allowed: true },
    { who: 'a woman, a girl', gender: 'female', student: girl(), allowed: true },
    { who: 'a woman, a boy', gender: 'female', student: boy(), allowed: true },
    {
      who: 'a woman, a student whose gender nobody entered',
      gender: 'female',
      student: unknownStudent(),
      allowed: true,
    },
  ] as const)('$who', ({ gender, student, allowed }) => {
    expect(mayTeach({ gender }, student)).toBe(allowed);
  });
});
