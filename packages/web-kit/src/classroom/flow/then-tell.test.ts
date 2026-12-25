import { describe, expect, it, vi } from 'vitest';
import { thenTell } from './then-tell';

describe('telling the room after the api', () => {
  it('tells once the api accepted, with the same words', async () => {
    const order: string[] = [];
    const call = vi.fn(async () => void order.push('api'));
    const tell = vi.fn(async () => void order.push('room'));
    await thenTell(call, tell)?.({ identity: 'guest-1' });
    expect(order).toEqual(['api', 'room']);
    expect(tell).toHaveBeenCalledExactlyOnceWith({ identity: 'guest-1' });
  });

  it('tells nothing when the api refuses, and says so when the room did not hear', async () => {
    const tell = vi.fn(() => Promise.reject(new Error('unheard')));
    await expect(thenTell(() => Promise.reject(new Error('no')), tell)?.(1)).rejects.toThrow('no');
    expect(tell).not.toHaveBeenCalled();
    await expect(thenTell(() => Promise.resolve(), tell)?.(1)).rejects.toThrow('unheard');
  });

  it('has no action where the api has no route', () => {
    expect(thenTell(null, () => Promise.resolve())).toBeNull();
  });
});
