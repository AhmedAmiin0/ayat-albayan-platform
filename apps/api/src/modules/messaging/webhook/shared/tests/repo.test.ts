import { describe, expect, it } from 'vitest';
import { callsOf, chainDb } from '@/modules/messaging/reminders/chain-db.fake';
import { fakeDb } from '@/common/db/testing/fake-db';
import { seatsLeftOut } from '@/common/db/testing/seats-left-out';
import { readerOf } from '@/common/settings/settings.fakes';
import { WebhookRepo } from '@/modules/messaging/webhook/shared/webhook.repo';
import { WebhookSettings } from '@/modules/messaging/webhook/shared/webhook.settings';

const SINCE = new Date('2026-10-01T13:00:00Z');
const UNTIL = new Date('2026-10-03T13:00:00.999Z');

describe('WebhookQueries: which lesson a reply is about (docs/12 §3.5)', () => {
  it('the reply window comes from settings.quick_reply_window_hours (48 h by default)', async () => {
    const { db } = chainDb();
    expect(await new WebhookRepo(db, readerOf(WebhookSettings)).replyWindowMs()).toBe(
      48 * 3_600_000,
    );
    expect(
      await new WebhookRepo(
        db,
        readerOf(WebhookSettings, { quick_reply_window_hours: 6 }),
      ).replyWindowMs(),
    ).toBe(6 * 3_600_000);
  });

  it('the 48 h fallback reads only messages that went out to this phone, with an open lesson', async () => {
    const { db, log } = chainDb({ messages: [{ data: [{ lesson_id: 'l1' }] }] });
    await expect(new WebhookRepo(db, readerOf(WebhookSettings)).recentLessonOutbound({ phone: '+966501234567', since: SINCE, until: UNTIL })).resolves.toBe('l1');
    expect(callsOf(log, 'messages')).toEqual(
      expect.arrayContaining([
        ['eq', ['direction', 'outbound']],
        ['eq', ['phone_e164', '+966501234567']],
        ['in', ['status', ['sent', 'delivered', 'read', 'sent_manually']]],
        ['gt', ['created_at', SINCE.toISOString()]],
        ['lte', ['created_at', UNTIL.toISOString()]],
        ['in', ['lesson.status', ['scheduled', 'confirmed']]],
      ]),
    );
  });

  it('a typed yes never lands on a lesson of a group course, only on one they confirm', async () => {
    const f = fakeDb({ messages: [{ data: [{ lesson_id: 'l1' }] }] });
    const repo = new WebhookRepo(f.db, readerOf(WebhookSettings));
    await repo.recentLessonOutbound({ phone: '+966501234567', since: SINCE, until: UNTIL });
    expect(seatsLeftOut(f, 'messages', 'lesson.')).toBe(true);
  });

  it('nothing found → null; a payload lesson counts only for the guardian’s own child', async () => {
    const { db, log } = chainDb({ messages: [{ data: [] }], lesson_students: [{ data: [] }] });
    const q = new WebhookRepo(db, readerOf(WebhookSettings));
    await expect(q.recentLessonOutbound({ phone: '+966501234567', since: SINCE, until: UNTIL })).resolves.toBeNull();
    await expect(q.guardianLesson({ lessonId: 'l1', guardianId: 'g1' })).resolves.toBe(false);
    expect(callsOf(log, 'lesson_students')).toEqual(
      expect.arrayContaining([
        ['eq', ['lesson_id', 'l1']],
        ['eq', ['student.guardian_id', 'g1']],
      ]),
    );
  });

  it('deleteInbound removes only the inbound row of that wamid', async () => {
    const { db, log } = chainDb();
    await new WebhookRepo(db, readerOf(WebhookSettings)).deleteInbound('wamid.IN1');
    expect(callsOf(log, 'messages')).toEqual([
      ['delete', []],
      ['eq', ['wa_message_id', 'wamid.IN1']],
      ['eq', ['direction', 'inbound']],
    ]);
  });
});

describe('WebhookRepo.outboundByWaId: our row behind a delivery report', () => {
  it('reads its key and author, which tell a renewal message from the others', async () => {
    const { db, log } = chainDb({ messages: [{ data: null }] });
    const repo = new WebhookRepo(db, readerOf(WebhookSettings));
    await expect(repo.outboundByWaId('wamid.OUT1')).resolves.toBeNull();
    const calls = callsOf(log, 'messages');
    const columns = String(calls.find(([method]) => method === 'select')?.[1]).split(', ');
    expect(columns).toEqual(expect.arrayContaining(['dedup_key', 'created_by']));
    expect(calls).toContainEqual(['eq', ['direction', 'outbound']]);
  });
});

describe('WebhookQueries.identify: a family’s second number is that family (owner 2026-10-29)', () => {
  it('finds the guardian through guardian_phones (main or second), the lead by the same phone', async () => {
    const family = { id: 'g1', name: 'أم سهيلة', tz: 'Asia/Riyadh', phone_e164: '+966551110000' };
    const { db, log } = chainDb({
      guardian_phones: [{ data: { guardian: family } }],
      teachers: [{ data: null }],
      leads: [{ data: { id: 'l1', name: 'صباح', follow_up_stage: 0 } }],
    });
    const who = await new WebhookRepo(db, readerOf(WebhookSettings)).identify('+966552220000');
    expect(who).toEqual({ guardian: { id: 'g1', name: 'أم سهيلة' }, teacher: null, lead: { id: 'l1', name: 'صباح', follow_up_stage: 0 } });
    expect(callsOf(log, 'guardian_phones')).toEqual(expect.arrayContaining([['eq', ['phone_e164', '+966552220000']]]));
    expect(log.some((l) => l.table === 'guardians')).toBe(false);
  });

  it('nobody → guardian null', async () => {
    const { db } = chainDb({
      guardian_phones: [{ data: null }],
      teachers: [{ data: null }],
      leads: [{ data: null }],
    });
    expect(
      (await new WebhookRepo(db, readerOf(WebhookSettings)).identify('+966559990000')).guardian,
    ).toBeNull();
  });
});
