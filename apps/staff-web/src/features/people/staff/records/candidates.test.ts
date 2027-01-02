import type { StaffCandidate } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { CANDIDATES, NUMBERLESS, TWINS } from '@/features/people/staff/testing/people';
import { choicesOf, whoOptions } from './candidates';

const E = t.hr.existing;
const NOBODY = 'لا أحد';
const endsIn = (digits: string) => `· ${E.numberEnds.replace('{digits}', digits)}`;
const LABEL = `محمد أحمد (${t.activity.roles.teacher})`;
const oneOf = (n: number, total: number) =>
  E.oneOf.replace('{n}', String(n)).replace('{total}', String(total));
const labels = (people: readonly StaffCandidate[]) =>
  whoOptions(people, NOBODY).map(({ label }) => label);

describe('choices that carry the same name and role', () => {
  it('each show the end of their number, in words', () => {
    expect(labels(TWINS)).toEqual([
      NOBODY,
      `${LABEL} ${endsIn('1234')}`,
      `${LABEL} ${endsIn('5678')}`,
    ]);
  });

  it('say that they have no number, and stay two lines that differ', () => {
    expect(labels(NUMBERLESS)).toEqual([
      NOBODY,
      `${LABEL} · ${E.noNumber} · ${oneOf(1, 2)}`,
      `${LABEL} · ${E.noNumber} · ${oneOf(2, 2)}`,
    ]);
  });

  it('are still apart when their numbers end alike, or when no number was answered', () => {
    const alike = TWINS.map((one) => ({ ...one, phone_tail: '1234' }));
    expect(labels(alike)[2]).toBe(`${LABEL} ${endsIn('1234')} · ${oneOf(2, 2)}`);
    const unsaid = TWINS.map(({ phone_tail: _unsaid, ...one }) => one);
    expect(labels(unsaid)[2]).toBe(`${LABEL} · ${oneOf(2, 2)}`);
  });

  it('are found whatever the spaces, as the screen shows one for many', () => {
    const [one, two] = TWINS.map((twin, i) => ({
      ...twin,
      name: ['محمد  أحمد ', 'محمد أحمد'][i] ?? '',
    }));
    if (!one || !two) throw new Error('no twins');
    expect(choicesOf([one, two]).map(({ mark }) => mark)).toEqual([endsIn('1234'), endsIn('5678')]);
  });
});

describe('a choice that nobody else reads like', () => {
  it('stays as it is, with a number or without', () => {
    const [first, second] = CANDIDATES;
    if (!first || !second) throw new Error('no candidates');
    const people = [
      { ...first, phone_tail: '1234' },
      { ...second, phone_tail: null },
    ];
    const role = t.activity.roles.teacher;
    expect(labels(people)).toEqual([NOBODY, `${first.name} (${role})`, `${second.name} (${role})`]);
  });

  it('one name in another role, or of somebody who left, is another choice', () => {
    const [one, two] = TWINS;
    if (!one || !two) throw new Error('no twins');
    const others = [one, { ...two, active: false }, { ...two, role: 'sales' as const }];
    expect(choicesOf(others).map(({ mark }) => mark)).toEqual(['', '', '']);
  });
});
