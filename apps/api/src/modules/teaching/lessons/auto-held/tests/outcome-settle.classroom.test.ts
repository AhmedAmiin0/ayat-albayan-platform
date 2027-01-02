import { describe, expect, it, vi } from 'vitest';
import type { Db } from '@/common/db/db.module';
import { AutoHeldRepo } from '@/modules/teaching/lessons/auto-held/auto-held.repo';
import type { OpenEndedLesson } from '@/modules/teaching/lessons/auto-held/auto-held.plan';
import { OutcomeSettleService } from '@/modules/teaching/lessons/auto-held/outcome-settle.service';
import type { VisitRow } from '@/modules/teaching/lessons/auto-held/seat';
import { aVisit, bothIn } from '@/modules/teaching/lessons/auto-held/seat/testing';
import { appliedChange, fakeStore } from '@/modules/teaching/lessons/lessons.fakes';

// A lesson held in our classroom: lesson_join_link stands for its same-day reminder (withoutPlain).

type Row = Record<string, unknown>;
type Keep = (row: Row) => boolean;
const FILTERS: Record<string, (column: string, value: unknown, extra?: unknown) => Keep> = {
  eq: (column, value) => (row) => row[column] === value,
  in: (column, values) => (row) => (values as unknown[]).includes(row[column]),
  not: (column, _is, value) => (row) => row[column] !== value,
  like: (column, pattern) => (row) =>
    String(row[column]).startsWith(String(pattern).replace('%', '')),
};

/** One table whose reads answer only the rows that pass the filters asked for. */
function tableOf(rows: readonly Row[]): Db {
  const kept = (keeps: readonly Keep[]): unknown =>
    new Proxy(
      {},
      {
        get(_target, method) {
          const data = rows.filter((row) => keeps.every((keep) => keep(row)));
          if (method === 'then') return (done: (v: unknown) => void) => done({ data, error: null });
          const filter = FILTERS[String(method)];
          return (column: string, value: unknown, extra?: unknown) =>
            kept(filter ? [...keeps, filter(column, value, extra)] : keeps);
        },
      },
    );
  return { from: () => kept([]) } as unknown as Db;
}

const PASS = { now: new Date('2026-11-04T12:00:00Z'), graceMs: 30 * 60_000 };
const SENT_AT = '2026-11-04T08:00:00Z';
const STARTS_AT = '2026-11-04T09:00:00Z';
const ended = (id: string, over: Partial<OpenEndedLesson> = {}): OpenEndedLesson => ({
  id,
  status: 'scheduled',
  ends_at: '2026-11-04T10:00:00Z',
  lesson_students: [{ student_id: 'kid', counted: true, student: { tz: 'Africa/Cairo' } }],
  ...over,
});
const told = (lesson_id: string, over: Row = {}): Row => ({
  ...{ lesson_id, guardian_id: 'g1', direction: 'outbound', created_at: SENT_AT },
  ...{ template_key: 'lesson_join_link', status: 'delivered', sent_at: SENT_AT },
  lessons: { starts_at: STARTS_AT },
  ...over,
});

interface Scene {
  lessons: OpenEndedLesson[];
  messages: Row[];
  visits?: VisitRow[];
}

async function settle({ lessons, messages, visits = [] }: Scene) {
  const repo = new AutoHeldRepo(tableOf(messages));
  vi.spyOn(repo, 'outcomesSince').mockResolvedValue(new Date('2026-11-03T09:00:00Z'));
  vi.spyOn(repo, 'openEnded').mockResolvedValue(lessons);
  vi.spyOn(repo, 'seatVisits').mockImplementation((ids) =>
    Promise.resolve(visits.filter((v) => ids.includes(v.lesson_id))),
  );
  const { store, writer } = fakeStore();
  const summary = await new OutcomeSettleService(repo, store).runOnce(PASS);
  return { summary, writer };
}

describe('OutcomeSettleService: a lesson of our own classroom', () => {
  it.each(['sent', 'delivered', 'read'])('a %s link and no answer → no_show', async (status) => {
    const { summary, writer } = await settle({
      lessons: [ended('a')],
      messages: [told('a', { status })],
    });
    expect(summary).toMatchObject({ absent: 1, unresolved: 0 });
    expect(appliedChange(writer)).toEqual({
      actor: null,
      changes: [{ id: 'a', from_status: 'scheduled', to_status: 'no_show' }],
    });
  });

  it.each([
    ['failed', { status: 'failed' }],
    ['still queued', { status: 'queued' }],
    ['not to a guardian', { guardian_id: null }],
    ['sent only once the lesson had started', { sent_at: STARTS_AT }],
    ['on the phone only once the lesson had started', { delivered_at: STARTS_AT }],
    ['another template', { template_key: 'booking_confirmation' }],
    ['the teacher’s own reminder', { template_key: 'teacher_lesson_reminder' }],
  ])('%s: nobody told the family, left open', async (_name, over) => {
    const { summary, writer } = await settle({
      lessons: [ended('a')],
      messages: [told('a', over)],
    });
    expect(summary).toMatchObject({ absent: 0, unresolved: 1 });
    expect(writer.apply).not.toHaveBeenCalled();
  });

  it.each([
    ['the teacher and the child', bothIn('a')],
    ['the child alone', [aVisit('a')]],
    ['the teacher alone', [aVisit('a', { role: 'teacher', link: null })]],
    ['somebody whose entry was never stamped', [aVisit('a', { entered_at: null, left_at: null })]],
  ])('%s came into the room: a link never makes it absent', async (_name, visits) => {
    const { summary, writer } = await settle({
      lessons: [ended('a')],
      messages: [told('a')],
      visits,
    });
    expect(summary).toMatchObject({ absent: 0, unresolved: 1 });
    expect(writer.apply).not.toHaveBeenCalled();
  });

  it('a visit that was over before the lesson moved is not a visit to it', async () => {
    const moved = ended('a', { time_edited_at: '2026-11-04T07:00:00Z' });
    const visits = [aVisit('a', { left_at: '2026-11-04T06:30:00Z' })];
    const { summary } = await settle({ lessons: [moved], messages: [told('a')], visits });
    expect(summary).toMatchObject({ absent: 1 });
  });

  it('a link about the time before the move tells nobody about the new one', async () => {
    const moved = ended('a', { time_edited_at: '2026-11-04T09:00:00Z' });
    const { summary } = await settle({ lessons: [moved], messages: [told('a')] });
    expect(summary).toMatchObject({ absent: 0, unresolved: 1 });
  });

  it('a yes, an apology and a report win over the link', async () => {
    const lessons = [
      ended('yes', { status: 'confirmed' }),
      ended('sorry', { status: 'excused' }),
      ended('reported', { status: 'completed' }),
    ];
    const messages = lessons.map((l) => told(l.id));
    const { summary } = await settle({ lessons, messages });
    expect(summary).toMatchObject({ held: 1, skipped: 2, absent: 0 });
  });

  it('a plain reminder settles as before, whoever came into the room', async () => {
    const messages = [told('a', { template_key: 'lesson_reminder_meet' }), told('a')];
    const { summary } = await settle({ lessons: [ended('a')], messages, visits: bothIn('a') });
    expect(summary).toMatchObject({ absent: 1 });
  });
});
