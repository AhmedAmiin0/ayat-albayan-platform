import { describe, expect, it } from 'vitest';
import { countsOnPackage } from './counted-on';
import { countedOnSchema } from './counted-on.schemas';

describe('countsOnPackage', () => {
  it('a rule of the private package counts on it', () => {
    expect(countsOnPackage({ counted_on: 'package' })).toBe(true);
  });

  it('a lesson without a rule and a rule read without the mark count as before', () => {
    expect(countsOnPackage(null)).toBe(true);
    expect(countsOnPackage(undefined)).toBe(true);
    expect(countsOnPackage({})).toBe(true);
  });

  it('of the marks a rule can have only the package does', () => {
    expect(countedOnSchema.options.filter((counted_on) => countsOnPackage({ counted_on }))).toEqual(
      ['package'],
    );
    expect(countedOnSchema.safeParse('seat').success).toBe(true);
  });

  it('a seat, or any mark added later, does not', () => {
    expect(countsOnPackage({ counted_on: 'seat' })).toBe(false);
    expect(countsOnPackage({ counted_on: 'something_new' })).toBe(false);
  });
});
