import { describe, expect, it } from 'vitest';
import { pickProgress, pickUpToProgress } from './pick-progress';

const forms = (name: string) => ({
  one: `${name} one`,
  two: `${name} two`,
  few: `${name} {n}`,
  other: `${name} {n}`,
});
const texts = {
  pickProgress: '{picked} of {n}, {left}',
  daysLeft: forms('left'),
  pickedTooMany: '{picked}, {remove}',
  daysPicked: forms('picked'),
  removeDays: forms('remove'),
  pickUpToNDays: forms('up to'),
};

// The Arabic wording of these lines is held in @ab/shared, next to the texts.
describe('pickProgress', () => {
  it('counts what is picked, what is needed and what is left', () => {
    expect(pickProgress(texts, 1, 2)).toBe('1 of 2, left one');
    expect(pickProgress(texts, 0, 5)).toBe('0 of 5, left 5');
  });

  it('counts what to remove above the need', () => {
    expect(pickProgress(texts, 3, 2)).toBe('picked 3, remove one');
    expect(pickProgress(texts, 5, 2)).toBe('picked 5, remove 3');
  });

  it('says nothing at exactly the need', () => expect(pickProgress(texts, 2, 2)).toBeNull());
});

describe('pickUpToProgress', () => {
  it('asks for up to the most while nothing is picked', () => {
    expect(pickUpToProgress(texts, 0, 2)).toBe('up to two');
  });

  it('says nothing from one to the most, then what to remove', () => {
    expect(pickUpToProgress(texts, 1, 3)).toBeNull();
    expect(pickUpToProgress(texts, 3, 3)).toBeNull();
    expect(pickUpToProgress(texts, 4, 3)).toBe('picked 4, remove one');
  });
});
