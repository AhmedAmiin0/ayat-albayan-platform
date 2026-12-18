import { describe, expect, it, vi } from 'vitest';
import type { Db } from '@/common/db/db.module';
import { fakePushDb, okTickets } from '@/common/push/push.fakes';
import { callsOf, chainDb } from '@/modules/messaging/reminders/chain-db.fake';
import { expoDeliver, type PushTransport } from './expo-deliver';

// R-MOB-01: an app push that never left is recorded on its row (never a silent sent_at/error NULL).

const PROFILE = { id: 'p1', push_tokens: ['ExponentPushToken[p]'] };
const TEXT = { title: 'دعوة إلى اجتماع', body: 'x' };
const ROW = { id: 'r1', created_at: '2026-12-17T18:16:00.000Z' };

const deliver = (db: Db, transport: PushTransport) =>
  expoDeliver({ db, transport, profile: PROFILE, row: ROW, text: TEXT, data: { kind: 'x' } });

function run(transport: PushTransport) {
  const { db, writes } = fakePushDb([]);
  return { delivered: deliver(db, transport), writes };
}

describe('expoDeliver', () => {
  it('records the tickets, the token each went to, and the send time', async () => {
    const { delivered, writes } = run(vi.fn<PushTransport>(async (m) => okTickets(m.length)));
    await delivered;
    expect(writes).toEqual([
      {
        table: 'push_notifications',
        op: 'update',
        value: expect.objectContaining({
          ticket_ids: ['t0'],
          ticket_tokens: { t0: 'ExponentPushToken[p]' },
          error: null,
          sent_at: expect.any(String),
        }),
      },
    ]);
  });

  it('a failed call: its message on the row, then it rejects; no token dropped', async () => {
    const { delivered, writes } = run(
      vi.fn<PushTransport>(async () => Promise.reject(new Error('expo push HTTP 503'))),
    );
    await expect(delivered).rejects.toThrow('expo push HTTP 503');
    expect(writes).toEqual([
      {
        table: 'push_notifications',
        op: 'update',
        value: expect.objectContaining({
          ticket_ids: [],
          ticket_tokens: {},
          error: 'expo push HTTP 503',
          sent_at: expect.any(String),
        }),
      },
    ]);
  });

  it('a dead token: its binding is marked, never deleted; profiles untouched', async () => {
    const dead = [
      { status: 'error' as const, message: 'gone', details: { error: 'DeviceNotRegistered' } },
    ];
    const { db, log } = chainDb();
    await deliver(db, vi.fn<PushTransport>(async () => dead));
    expect(callsOf(log, 'push_device_sessions')).toEqual([
      ['update', [{ unregistered_at: expect.any(String) }]],
      ['eq', ['profile_id', 'p1']],
      ['in', ['token', ['ExponentPushToken[p]']]],
      ['lte', ['created_at', ROW.created_at]],
      ['is', ['unregistered_at', null]],
      ['select', ['token']],
    ]);
    expect(callsOf(log, 'profiles')).toEqual([]);
  });

  it('every ticket ok: no binding is touched', async () => {
    const { db, log } = chainDb();
    await deliver(db, vi.fn<PushTransport>(async (m) => okTickets(m.length)));
    expect(callsOf(log, 'push_device_sessions')).toEqual([]);
    expect(callsOf(log, 'push_notifications')).toEqual(
      expect.arrayContaining([['eq', ['id', 'r1']]]),
    );
  });
});
