import { describe, expect, it } from 'vitest';
import { formOf, termsOutcome, type TermsForm } from './terms-form';

const TODAY = '2026-10-06';
const blank = (patch: Partial<TermsForm> = {}): TermsForm => ({ ...formOf(null, TODAY), ...patch });

describe('termsOutcome', () => {
  it('valid terms carry the value and no errors', () => {
    expect(termsOutcome(blank())).toEqual({
      errors: {},
      value: { salary: null, commission: null },
    });
  });

  it('invalid terms carry the field errors and no value', () => {
    const outcome = termsOutcome(blank({ commType: 'percent', commValue: '150' }));
    expect(outcome).toEqual({ errors: { commValue: 'percent_max_100' } });
    expect(outcome.value).toBeUndefined();
  });
});
