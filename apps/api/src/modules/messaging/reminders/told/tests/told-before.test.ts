import { describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { RoomCandidate } from '@/modules/messaging/reminders/plan/reminders.links';
import { queuedRow } from '@/modules/messaging/reminders/queued-row';
import { ToldBefore, ToldBeforeRepo } from '@/modules/messaging/reminders/told';
import type { SameHourLesson } from '@/modules/teaching/lesson-links';

const NOW = new Date('2027-01-17T14:00:00Z');

const row = (dedupKey: string, guardianId: string | null = 'g1') =>
  queuedRow({
    ...{ phone: '+966500000101', guardianId, lessonId: dedupKey.split(':')[1] ?? null, dedupKey },
    ...{ template: { key: 'lesson_reminder_plain', params: {} }, now: NOW, expiresAt: NOW },
  });
const link = (lessonId: string, studentId = 's1') =>
  ({
    lessonId,
    guardianId: 'g1',
    dedupKey: `lesson_reminder:${lessonId}:${studentId}:room`,
  }) as RoomCandidate;

interface World {
  /** Lesson to those it took the place of. */
  before?: [string, string[]][];
  /** The keys that went out to g1. */
  sent?: string[];
  /** The rows as they are stored, in place of `sent`. */
  data?: object[];
}
const sentRow = (dedup_key: string) => ({
  ...{ lesson_id: dedup_key.split(':')[1], guardian_id: 'g1', dedup_key },
});
function setup({ before = [['new', ['old']]], sent = [], data = sent.map(sentRow) }: World) {
  const fake = fakeDb({ messages: [{ data }] });
  const sameHour = { before: vi.fn(async () => new Map(before)) };
  const told = new ToldBefore(new ToldBeforeRepo(fake.db), sameHour as unknown as SameHourLesson);
  return { told, sameHour, ...fake };
}
const PLANNED = {
  rows: [
    row('lesson_reminder:new:g1'),
    row('lesson_reminder_24h:new:g1'),
    row('lesson_reminder:new:g2', 'g2'),
    row('teacher_lesson_reminder:new:t2', null),
  ],
  candidates: [link('new')],
};
const leftOf = async (world: World, planned = PLANNED) => {
  const { rows, candidates } = await setup(world).told.left(planned);
  return [...rows.map((r) => r.dedup_key), ...candidates.map((c) => c.dedupKey)];
};
const ALL = [...PLANNED.rows.map((r) => r.dedup_key), 'lesson_reminder:new:s1:room'];

describe('a family hears one hour once (docs/83-hr.md §5.7)', () => {
  it('the same kind went out for the lesson this one took the place of: not again', async () => {
    expect(await leftOf({ sent: ['lesson_reminder:old:g1'] })).toEqual(ALL.slice(1));
    expect(await leftOf({ sent: ['lesson_reminder_24h:old:g1'] })).toEqual(
      ALL.filter((key) => !key.includes('24h')),
    );
  });

  it('a classroom link that went out stands for the same-day reminder too', async () => {
    expect(await leftOf({ sent: ['lesson_reminder:old:s1:room'] })).toEqual(ALL.slice(1, 4));
  });

  it('a brother without a link yet gets his own', async () => {
    const planned = { rows: [], candidates: [link('new'), link('new', 's2')] };
    const left = await leftOf({ sent: ['lesson_reminder:old:s1:room'] }, planned);
    expect(left).toEqual(['lesson_reminder:new:s2:room']);
  });

  it('through a second stand-in as well, and only for that lesson', async () => {
    const before: [string, string[]][] = [['new', ['middle', 'old']]];
    const planned = {
      rows: [row('lesson_reminder:new:g1'), row('lesson_reminder:other:g1')],
      candidates: [],
    };
    const left = await leftOf({ before, sent: ['lesson_reminder:old:g1'] }, planned);
    expect(left).toEqual(['lesson_reminder:other:g1']);
  });

  it('the button of the one before opens another teacher’s Meet room: it goes out again', async () => {
    const meet = (button: string, key = 'lesson_reminder_meet') => ({
      ...{ template_key: key, template_params: { button } },
    });
    const planned = {
      rows: [{ ...row('lesson_reminder:new:g1'), ...meet('bbb') }],
      candidates: [],
    };
    const after = (told: object) =>
      leftOf({ data: [{ ...sentRow('lesson_reminder:old:g1'), ...told }] }, planned);
    expect(await after(meet('aaa'))).toHaveLength(1);
    expect(await after(meet('bbb', 'lesson_reminder'))).toHaveLength(1);
    expect(await after({ template_key: null, template_params: null })).toHaveLength(1);
    expect(await after(meet('bbb'))).toEqual([]);
  });

  it('nothing really went out: everything does now', async () => {
    const t = setup({});
    expect(await t.told.left(PLANNED)).toEqual(PLANNED);
    expect(t.calls.find(({ method }) => method === 'in')?.args).toEqual(['lesson_id', ['old']]);
    expect(t.calls.find(({ args }) => args[0] === 'status')?.args[1]).toEqual([
      'sent',
      'delivered',
      'read',
      'sent_manually',
    ]);
  });

  it('a message of no lesson and a mark of no family change nothing', async () => {
    const planned = {
      rows: [{ ...row('lesson_reminder:new:g1'), lesson_id: null }],
      candidates: [],
    };
    expect(await leftOf({ sent: ['lesson_reminder:old:g1'] }, planned)).toHaveLength(1);
    const nobody = { lesson_id: null, guardian_id: null, dedup_key: null };
    const unnamed = { ...nobody, lesson_id: 'old', dedup_key: 'lesson_reminder:old:s9:room' };
    const t = setup({ data: [nobody, unnamed] });
    expect(await t.told.left(PLANNED)).toEqual(PLANNED);
  });

  it('no lesson took the place of another: the messages are not read', async () => {
    const t = setup({ before: [] });
    expect(await t.told.left(PLANNED)).toEqual(PLANNED);
    expect(t.sameHour.before).toHaveBeenCalledWith(['new']);
    expect(t.trips).toEqual([]);
  });
});
