import type { MessageView, ThreadDetail } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import { createPinStore } from '../../pin-store';
import { markUnconfirmed, replayedOther, SEND_UNCONFIRMED } from '../unconfirmed';

const A = '+966501234567';

describe('createPinStore: the pinned id is released only by an answer', () => {
  it('pins on no answer, keeps it for every next send, releases it for that id only', () => {
    const s = createPinStore();
    const gen = s.generation();
    expect(s.pinned(A)).toBeUndefined();
    s.pin(A, 'req-1', gen);
    expect(s.pinned(A)).toBe('req-1');
    expect(s.pinned('+966507654321')).toBeUndefined();
    s.release(A, 'other', gen);
    expect(s.pinned(A)).toBe('req-1');
    s.release(A, 'req-1', gen);
    expect(s.pinned(A)).toBeUndefined();
  });

  it('a send that settles after sign-out neither pins nor releases', () => {
    const s = createPinStore();
    const before = s.generation();
    s.pin(A, 'req-1', before);
    s.clear();
    expect(s.pinned(A)).toBeUndefined();
    s.pin(A, 'req-2', before);
    expect(s.pinned(A)).toBeUndefined();
    s.pin(A, 'req-3', s.generation());
    s.release(A, 'req-3', before);
    expect(s.pinned(A)).toBe('req-3');
  });

  it('the replay note is per chat, tells its listeners, and goes on sign-out', () => {
    const s = createPinStore();
    const heard = vi.fn();
    const stop = s.subscribe(heard);
    s.setReplayed(A, true);
    expect([s.replayed(A), s.replayed('+966507654321')]).toEqual([true, false]);
    s.setReplayed(A, false);
    expect(s.replayed(A)).toBe(false);
    s.setReplayed(A, true);
    s.clear();
    expect(s.replayed(A)).toBe(false);
    expect(heard).toHaveBeenCalledTimes(4);
    stop();
  });
});

it('a replay answered with another body is the first message, not the edit', () => {
  expect(replayedOther({ body: 'وصلت' }, { text: 'وصلت الآن' })).toBe(true);
  expect(replayedOther({ body: 'وصلت' }, { text: 'وصلت' })).toBe(false);
  // The server only trims: a real send echoes the same words.
  expect(replayedOther({ body: 'وصلت' }, { text: '  وصلت\n' })).toBe(false);
  expect(replayedOther({ body: null }, { text: 'وصلت' })).toBe(true);
});

it('markUnconfirmed marks only that row and keeps it on its page', () => {
  const rows = [{ id: 'm1', error_code: null }, { id: 'req-1', error_code: null }] as MessageView[];
  const data = { pages: [{ messages: rows } as ThreadDetail], pageParams: [null] };
  const out = markUnconfirmed(data, 'req-1')?.pages[0]?.messages ?? [];
  expect(out.map((m) => m.error_code)).toEqual([null, SEND_UNCONFIRMED]);
  expect(markUnconfirmed(undefined, 'req-1')).toBeUndefined();
});

describe('a text whose answer hides a number typed in it (a teacher reads «•••»)', () => {
  const sent = { text: 'اتصلوا على 0501234567' };
  const body = 'اتصلوا على •••';

  it('a new row is this send, whatever its body shows', () => {
    expect(replayedOther({ body, replayed: false }, sent)).toBe(false);
  });

  it('a retry after a lost answer is this send when the API says so', () => {
    expect(replayedOther({ body, replayed: true, same_request: true }, sent)).toBe(false);
  });

  it('a replay of another text is not, also when both read alike once hidden', () => {
    expect(replayedOther({ body, replayed: true, same_request: false }, sent)).toBe(true);
  });
});
