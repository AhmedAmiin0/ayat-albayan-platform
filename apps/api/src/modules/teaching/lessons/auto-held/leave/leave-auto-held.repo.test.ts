import { describe, expect, it } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { readerOf } from '@/common/settings/settings.fakes';
import { HrPartGate } from '@/modules/platform/hr-gate';
import { HrSettings } from '@/modules/platform/hr-gate/hr.settings';
import type { SameHourLesson } from '@/modules/teaching/lesson-links';
import { LessonAutoHeldModule } from '@/modules/teaching/lessons/auto-held';
import { AutoHeldRepo } from '@/modules/teaching/lessons/auto-held/auto-held.repo';
import { LeaveAutoHeldRepo } from '@/modules/teaching/lessons/auto-held/leave';

const RPC = 'rpc:lessons_undecided_in_leave';
const WINDOW = { from: new Date('2026-10-19T12:00:00Z'), until: new Date('2026-11-02T11:30:00Z') };
const sameHour = { before: async () => new Map() } as unknown as SameHourLesson;
const ended = (count: number) => Array.from({ length: count }, (_, i) => ({ id: `l${i}` }));

interface Results {
  lessons: object[];
  undecided?: FakeResult[];
  /** Open lessons that ended before the job's window, and the answers «as usual» among them. */
  older?: object[];
  kept?: object[];
  since?: string;
}

function rig(on: boolean, results: Results) {
  const f = fakeDb({
    lessons: [{ data: results.lessons }, { data: results.older ?? [] }],
    audit_log: [{ data: results.kept ?? [] }],
    'rpc:lesson_outcomes_since': [{ data: results.since ?? '2026-08-20T00:00:00Z' }],
    [RPC]: results.undecided ?? [],
  });
  const gate = new HrPartGate(readerOf(HrSettings, { hr_leave_lessons_enabled: on }));
  const read = async () =>
    (await new LeaveAutoHeldRepo(f.db, gate, sameHour).openEnded(WINDOW)).map((l) => l.id);
  const lessons = () => new LeaveAutoHeldRepo(f.db, gate, sameHour).openEnded(WINDOW);
  const ends = () => f.calls.filter((c) => c.args[0] === 'ends_at' && c.method !== 'order');
  const asked = () => f.calls.filter((call) => call.table === RPC).map((call) => call.args[0]);
  return { read, lessons, ends, asked };
}

describe('the outcome job and the lessons of a leave (docs/83 §5.8)', () => {
  it('the part on: a lesson of a leave nobody decided is left alone', async () => {
    const { read, asked } = rig(true, { lessons: ended(3), undecided: [{ data: ['l1'] }] });
    await expect(read()).resolves.toEqual(['l0', 'l2']);
    expect(asked()).toEqual([{ p_lessons: ['l0', 'l1', 'l2'] }]);
  });

  it('one answered «as usual» after the 14 days is settled too, no other old one', async () => {
    const old = { lessons: ended(1), older: [{ id: 'kept' }, { id: 'silent' }] };
    const t = rig(true, { ...old, kept: [{ entity_id: 'kept' }] });
    await expect(t.lessons()).resolves.toEqual([{ id: 'kept', keptInLeave: true }, { id: 'l0' }]);
    expect(t.asked()).toEqual([{ p_lessons: ['kept', 'l0'] }]);
    expect(t.ends().slice(2).map((c) => c.args[1])).toEqual([
      '2026-08-20T00:00:00.000Z',
      '2026-10-19T11:59:59.999Z',
    ]);
  });

  it('answered for other days than the leave has now: it waits again', async () => {
    const old = { lessons: [], older: [{ id: 'kept' }], kept: [{ entity_id: 'kept' }] };
    await expect(rig(true, { ...old, undecided: [{ data: ['kept'] }] }).read()).resolves.toEqual([]);
  });

  it('nothing from before the job itself began is looked for', async () => {
    const t = rig(true, { lessons: ended(1), older: ended(2), since: '2026-10-19T12:00:00Z' });
    await expect(t.read()).resolves.toEqual(['l0']);
    expect(t.ends()).toHaveLength(2);
  });

  it('the part off: every ended lesson, and the leaves are not read', async () => {
    const { read, asked } = rig(false, { lessons: ended(2) });
    await expect(read()).resolves.toEqual(['l0', 'l1']);
    expect(asked()).toEqual([]);
  });

  it('many ended lessons are asked about in parts, so no answer is cut', async () => {
    const undecided = [{ data: ['l0'] }, { data: ['l100'] }];
    const { read, asked } = rig(true, { lessons: ended(101), undecided });
    await expect(read()).resolves.toHaveLength(99);
    expect(asked()).toHaveLength(2);
  });

  it('leaves that cannot be read stop the run: no lesson is settled on a guess', async () => {
    const undecided = [{ error: { message: 'down' } }];
    await expect(rig(true, { lessons: ended(1), undecided }).read()).rejects.toThrow();
  });

  it('is what the job reads', () => {
    const provided = { provide: AutoHeldRepo, useClass: LeaveAutoHeldRepo };
    expect(Reflect.getMetadata('providers', LessonAutoHeldModule)).toContainEqual(provided);
  });
});
