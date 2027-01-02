import { expect, it } from 'vitest';
import { heldCalls } from './held-calls';

it('a held call waits until it is answered or refused, and is settled once', async () => {
  const calls = heldCalls();
  const first = calls.hold();
  expect(calls.waiting()).toBe(1);
  calls.answer('a');
  await expect(first).resolves.toBe('a');
  const second = calls.hold();
  calls.refuse(new Error('offline'));
  await expect(second).rejects.toThrow('offline');
  expect(calls.waiting()).toBe(0);
});
