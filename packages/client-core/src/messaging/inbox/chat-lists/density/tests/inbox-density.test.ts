import type { StateStorage } from 'zustand/middleware';
import { describe, expect, it } from 'vitest';
import { createInboxDensity, INBOX_DENSITY_KEY } from '../inbox-density.store';

const memory = (seed: Record<string, string> = {}) => {
  const data = new Map(Object.entries(seed));
  const storage: StateStorage = {
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
  return { data, storage };
};

describe('the list density, kept on this device', () => {
  it('starts roomy, and a switch is saved under its key', () => {
    const { data, storage } = memory();
    const density = createInboxDensity(storage);
    expect(density.getState().compact).toBe(false);
    density.getState().setCompact(true);
    expect(density.getState().compact).toBe(true);
    expect(JSON.parse(data.get(INBOX_DENSITY_KEY) ?? '{}')).toMatchObject({
      state: { compact: true },
    });
  });

  it('a new store reads the saved choice back', async () => {
    const { storage } = memory();
    createInboxDensity(storage).getState().setCompact(true);
    const again = createInboxDensity(storage);
    await again.persist.rehydrate();
    expect(again.getState().compact).toBe(true);
  });

  it('a damaged or foreign saved value keeps the roomy list', async () => {
    const { storage } = memory({ [INBOX_DENSITY_KEY]: '{"state":{"compact":"yes"},"version":1}' });
    const density = createInboxDensity(storage);
    await density.persist.rehydrate();
    expect(density.getState().compact).toBe(false);
  });

  it('a storage that throws keeps working for this run', () => {
    const storage: StateStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
      removeItem: () => undefined,
    };
    const density = createInboxDensity(storage);
    expect(() => density.getState().setCompact(true)).not.toThrow();
    expect(density.getState().compact).toBe(true);
  });
});
