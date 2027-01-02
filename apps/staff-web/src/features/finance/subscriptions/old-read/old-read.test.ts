import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import type { ReadState } from './old-read.types';
import { isCurrent, whyOld } from './old-read';

interface Case {
  name: string;
  state: ReadState;
  current?: boolean;
  why: string | null;
}

const READ: ReadState = {
  isError: false,
  isPaused: false,
  isSuccess: true,
  fetchStatus: 'idle',
};
const FAILED: ReadState = { ...READ, isError: true, isSuccess: false };

describe('whether money may be booked on what is on screen', () => {
  it.each([
    { name: 'read', state: READ, current: true, why: null },
    { name: 'read again now', state: { ...READ, fetchStatus: 'fetching' }, why: null },
    { name: 'not read again', state: FAILED, why: t.common.error },
    {
      name: 'failed, tried again',
      state: { ...FAILED, fetchStatus: 'fetching' },
      why: t.common.error,
    },
    {
      name: 'no line',
      state: { ...READ, isPaused: true, fetchStatus: 'paused' },
      why: t.mobileFinance.offline,
    },
  ] satisfies Case[])('$name', ({ state, current = false, why }) => {
    expect(isCurrent(state)).toBe(current);
    expect(whyOld(state)).toBe(why);
  });

  it('a page says a failed read in its own words', () => {
    expect(whyOld(FAILED, t.common.notFound)).toBe(t.common.notFound);
  });
});
