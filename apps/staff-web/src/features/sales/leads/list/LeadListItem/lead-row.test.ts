import { describe, expect, it } from 'vitest';
import { isBookableLead } from './lead-row';

describe('isBookableLead', () => {
  it('a converted or lost lead books no trial', () => {
    expect(isBookableLead({ status: 'converted' })).toBe(false);
    expect(isBookableLead({ status: 'lost' })).toBe(false);
  });

  it('any other lead still can', () => {
    expect(isBookableLead({ status: 'new' })).toBe(true);
  });
});
