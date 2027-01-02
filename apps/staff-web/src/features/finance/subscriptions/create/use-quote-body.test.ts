import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SubscriptionPricing } from '@ab/money';
import { useQuoteBody } from './use-subscription-quote';

const HOUR: SubscriptionPricing = { tier: 'standard', duration: 60, discount: 0 };
const HALF: SubscriptionPricing = { ...HOUR, duration: 30 };

function ask(studentId: string, pricing: SubscriptionPricing | null) {
  const { result, rerender } = renderHook(
    (p: Parameters<typeof useQuoteBody>) => useQuoteBody(...p),
    {
      initialProps: [studentId, pricing],
    },
  );
  return { body: () => result.current, change: rerender };
}
const rest = () => {
  act(() => {
    vi.advanceTimersByTime(300);
  });
};

describe('useQuoteBody', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is null without a student and without a length', () => {
    expect(ask('', HOUR).body()).toBeNull();
    expect(ask('s1', null).body()).toBeNull();
  });

  it('follows the student at once and the inputs once they rest', () => {
    const { body, change } = ask('s1', HOUR);
    expect(body()).toEqual({ studentId: 's1', pricing: HOUR });
    change(['s2', HALF]);
    expect(body()).toEqual({ studentId: 's2', pricing: HOUR });
    rest();
    expect(body()).toEqual({ studentId: 's2', pricing: HALF });
  });

  it('is null the moment the length goes, and until the next one rests', () => {
    const { body, change } = ask('s1', HOUR);
    change(['s1', null]);
    expect(body()).toBeNull();
    rest();
    change(['s1', HALF]);
    expect(body()).toBeNull();
    rest();
    expect(body()).toEqual({ studentId: 's1', pricing: HALF });
  });
});
