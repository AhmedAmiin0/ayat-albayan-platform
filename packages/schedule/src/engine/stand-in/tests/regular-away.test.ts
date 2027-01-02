import { describe, expect, it } from 'vitest';
import { isRegularAway } from '../regular-teacher';
import { aRow, aWoman } from './teacher.builder';

// A lesson a stand-in holds does not go back while its own teacher is still away (docs/83 §5.3).

const HELD = aRow().heldFor('sara').build();
const sara = aWoman('sara');
const SAME_DAY = ['2027-01-17T21:00:00Z', '2027-01-18T21:00:00Z'] as const;

describe('whether the regular teacher of a lesson is still away at its hour', () => {
  it('yes while a leave of theirs touches the hour', () => {
    expect(isRegularAway(HELD, [sara.away(...SAME_DAY).build()])).toBe(true);
    const half = sara.away('2027-01-18T14:30:00Z', '2027-01-18T20:00:00Z').build();
    expect(isRegularAway(HELD, [half])).toBe(true);
  });

  it('no once the leave ends before it, or when only somebody else is away', () => {
    expect(
      isRegularAway(HELD, [sara.away('2027-01-17T00:00:00Z', '2027-01-18T14:00:00Z').build()]),
    ).toBe(false);
    expect(
      isRegularAway(HELD, [
        sara.build(),
        aWoman('huda')
          .away(...SAME_DAY)
          .build(),
      ]),
    ).toBe(false);
  });

  it('no for a lesson that no stand-in holds: nothing is there to give back', () => {
    const own = aWoman('teacher-on-leave')
      .away(...SAME_DAY)
      .build();
    expect(isRegularAway(aRow().build(), [own])).toBe(false);
  });
});
