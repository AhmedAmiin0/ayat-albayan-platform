import { ALL_PUSH_KINDS, PERMISSIONS, type AnyPushKind } from '@ab/catalog';
import { describe, expect, it, vi } from 'vitest';
import { ar } from '@/common/infra/i18n/server-text';
import { fakePushDb, fakeWeb, flushPushes, okTickets, pushService } from '@/common/push/push.fakes';
import type { PushTransport } from '@/common/push/push.service/push.service';

// R-NOT-01, R-TCH-03: whatever a sender puts into an event, a teacher's copy holds no phone.
// Synthetic values only (the repo is public).
const PHONE = '+201000000123';
const NAMED = `أم سارة ${PHONE}`;
/** Ids and instants made of digits: they must survive, or her apps open the wrong page. */
const LESSON = '12345678-1234-4123-8123-123456789012';
const AT = '2026-12-16T17:00:00.123456+00:00';
const REF = `t_${'1234567890'.repeat(4)}abc`;
const TOKEN = '1234567890'.repeat(4);
const MONEY_KINDS: readonly AnyPushKind[] = [
  'payment_due',
  'payment_received',
  'commission_earned',
];

const DATA = {
  phone: PHONE,
  lessonId: LESSON,
  studentId: LESSON,
  startsAt: AT,
  thread_ref: REF,
  callerName: NAMED,
  other: '٠١٠٠٠٠٠٠١٢٣',
};
const DEVICE_DATA = { token: TOKEN, ringSeconds: '30', callerName: NAMED };

const slotsOf = (kind: AnyPushKind) =>
  [...JSON.stringify(ar.notifications[kind]).matchAll(/\{(\w+)\}/g)].map(([, slot = '']) => slot);

const planted = (kind: AnyPushKind) => ({
  kind,
  subject: `${PHONE}:stop:wamid.HBgMMjAxMDAwMDAwMTIz`,
  title: `طلب من ${PHONE}`,
  vars: Object.fromEntries(slotsOf(kind).map((slot) => [slot, NAMED])),
  data: DATA,
  deviceData: DEVICE_DATA,
  profileIds: ['p1'],
});

/** Everything one login gets of an event: the bell row, the app push, the browser push. */
async function told(role: string, kind: AnyPushKind) {
  const { db, writes } = fakePushDb([{ id: 'p1', role, push_tokens: ['ExponentPushToken[p]'] }]);
  const transport = vi.fn<PushTransport>(async (m) => okTickets(m.length));
  const { web, send } = fakeWeb();
  const resolve = async () => PERMISSIONS;
  await pushService(db, { transport, web, resolve }).notifyProfiles(planted(kind));
  await flushPushes();
  const rows = writes.filter((w) => w.op === 'upsert').map((w) => w.value);
  return { rows, app: transport.mock.calls.flat(2), web: send.mock.calls };
}

const EXEMPT = new RegExp([LESSON, AT.replace(/[.+]/g, '\\$&'), REF, TOKEN].join('|'), 'g');
const latin = (text: string) => text.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660));
/** Seven digits in a row, spaces and dashes between them or not, outside what is exempt. */
const numbersIn = (sent: unknown) =>
  latin(JSON.stringify(sent))
    .replace(EXEMPT, '')
    .match(/(?:\d[\s-]?){7,}|wamid/g) ?? [];

describe('a teacher’s bell row and push hold no phone, whatever the kind', () => {
  it.each(ALL_PUSH_KINDS.filter((k) => !MONEY_KINDS.includes(k)))('%s', async (kind) => {
    const sent = await told('teacher', kind);
    expect(sent.rows).toHaveLength(1);
    expect(numbersIn(sent)).toEqual([]);
  });

  it.each(MONEY_KINDS)('%s names a family’s money: nothing reaches her', async (kind) => {
    expect(await told('teacher', kind)).toEqual({ rows: [], app: [], web: [] });
  });

  it('her data keeps the ids, the instant and the chat’s ref, and loses the phone', async () => {
    const { rows, app } = await told('teacher', 'channel_message');
    const kept = { kind: 'channel_message', lessonId: LESSON, studentId: LESSON };
    const data = {
      ...kept,
      startsAt: AT,
      thread_ref: REF,
      callerName: 'أم سارة •••',
      other: '•••',
    };
    expect(rows[0]).toMatchObject({ profile_id: 'p1', kind: 'channel_message' });
    expect(rows.map((r) => Reflect.get(Object(r), 'data'))).toEqual([data]);
    const device = { ...data, token: TOKEN, ringSeconds: '30' };
    expect(app).toEqual([expect.objectContaining({ data: device })]);
  });

  it('two families’ events stay two rows, and one event stays one', async () => {
    const keyOf = async (subject: string) => {
      const { db, writes } = fakePushDb([{ id: 'p1', role: 'teacher', push_tokens: [] }]);
      await pushService(db).notifyProfiles({ ...planted('channel_message'), subject });
      return writes.map((w) => Reflect.get(Object(w.value), 'dedup_key'));
    };
    const first = await keyOf(`${PHONE}:1`);
    expect(first).toEqual(await keyOf(`${PHONE}:1`));
    expect(first).not.toEqual(await keyOf('+201000000124:1'));
    expect(await keyOf(`lesson:${LESSON}`)).toEqual([`channel_message:lesson:${LESSON}:p1`]);
  });
});

describe('admin and sales get every event as it was sent', () => {
  it.each(['admin', 'sales'])('%s', async (role) => {
    for (const kind of ALL_PUSH_KINDS) {
      const event = planted(kind);
      const { rows, app, web } = await told(role, kind);
      expect(rows, kind).toEqual([
        expect.objectContaining({
          title: event.title,
          data: { kind, ...DATA },
          dedup_key: `${kind}:${event.subject}:p1`,
        }),
      ]);
      const pushed = app.length > 0;
      const device = expect.objectContaining({ data: { kind, ...DATA, ...DEVICE_DATA } });
      const tag = expect.objectContaining({ tag: `${kind}:${event.subject}` });
      expect(app, kind).toEqual(pushed ? [device] : []);
      expect(web, kind).toEqual(pushed ? [['p1', tag]] : []);
    }
  });
});
