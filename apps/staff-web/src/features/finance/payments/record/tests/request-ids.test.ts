import { describe, expect, it } from 'vitest';
import { forgetRequestId, requestIdOf } from '@/features/finance/payments/record/request-ids';

describe('requestIdOf: the id of a save that has no answer yet', () => {
  it('is the same one however often it is asked for, another one for another target', () => {
    const id = requestIdOf('sub-a', 'payment 0');
    expect(requestIdOf('sub-a', 'payment 0')).toBe(id);
    expect(requestIdOf('sub-b', 'payment 0')).not.toBe(id);
    expect(requestIdOf('sub-a', 'payment 0')).toBe(id);
  });

  it('is new once the balance has moved, also when it moves back', () => {
    const id = requestIdOf('sub-c', 'payment 0');
    expect(requestIdOf('sub-c', 'payment 80')).not.toBe(id);
    expect(requestIdOf('sub-c', 'payment 0')).not.toBe(id);
  });

  it('is new after its answer; a late second answer leaves the next one alone', () => {
    const first = requestIdOf('sub-d', 'payment 0');
    forgetRequestId('sub-d', first);
    const next = requestIdOf('sub-d', 'payment 0');
    expect(next).not.toBe(first);
    forgetRequestId('sub-d', first);
    expect(requestIdOf('sub-d', 'payment 0')).toBe(next);
  });

  it('is forgotten without an id too, and forgetting nothing is no fault', () => {
    const id = requestIdOf('sub-e', 'payment 0');
    forgetRequestId('sub-e');
    forgetRequestId('sub-e');
    expect(requestIdOf('sub-e', 'payment 0')).not.toBe(id);
  });
});
