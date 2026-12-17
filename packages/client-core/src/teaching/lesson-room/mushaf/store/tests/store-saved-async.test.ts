import { describe, expect, it, vi } from 'vitest';
import { STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import type { MushafStorage } from '../mushaf-store.types';
import { createMushafStore } from '../mushaf-store';

const SAVED = JSON.stringify({
  state: { open: true, page: 7, follow: false, studentPerm: false, marks: { '1:1:1': 'note' }, shades: {} },
  version: 1,
});

describe('mushaf store: a saved page on an async or failing storage', () => {
  it('an async storage (the phone) is read first, then the store is ready', async () => {
    const storage: MushafStorage = {
      getItem: async () => SAVED,
      setItem: async () => undefined,
      removeItem: async () => undefined,
    };
    const mushaf = createMushafStore(TEACHER, 1, { key: 'L1', storage });
    const ready = vi.fn();
    mushaf.whenReady(ready);
    expect(ready).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(ready).toHaveBeenCalledOnce());
    expect(mushaf.state.getState()).toMatchObject({ page: 7, marks: { '1:1:1': 'note' } });
  });

  it('a storage that throws or rejects leaves the page working, unsaved', async () => {
    const storage: MushafStorage = {
      getItem: () => Promise.reject(new Error('blocked')),
      setItem: () => {
        throw new Error('full');
      },
      removeItem: () => Promise.reject(new Error('blocked')),
    };
    const mushaf = createMushafStore(TEACHER, 1, { key: 'L1', storage });
    const ready = vi.fn();
    mushaf.whenReady(ready);
    await vi.waitFor(() => expect(ready).toHaveBeenCalledOnce());
    mushaf.mark('1:1:2', 'mistake');
    mushaf.forgetSaved();
    expect(mushaf.state.getState().marks).toEqual({ '1:1:2': 'mistake' });
  });

  it('without a saved page every viewer is ready at once', () => {
    const ready = vi.fn();
    const off = createMushafStore(STUDENT).whenReady(ready);
    off();
    expect(ready).toHaveBeenCalledOnce();
  });
});
