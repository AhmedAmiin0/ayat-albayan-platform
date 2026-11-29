import { describe, expect, it } from 'vitest';
import { methodOr } from './method-or';

describe('methodOr', () => {
  it('keeps a known payment method', () => {
    expect(methodOr('cash', 'bank')).toBe('cash');
  });

  it('keeps a card fallback when the value is not a manual method', () => {
    expect(methodOr('card', 'card')).toBe('card');
  });

  it('falls back for an unknown value', () => {
    expect(methodOr('gold', 'bank')).toBe('bank');
  });
});
