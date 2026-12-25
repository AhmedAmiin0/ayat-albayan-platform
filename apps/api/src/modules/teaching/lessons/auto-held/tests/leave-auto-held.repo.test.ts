import { describe, expect, it } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { readerOf } from '@/common/settings/settings.fakes';
import { HrPartGate } from '@/modules/people/staff';
import { HrSettings } from '@/modules/people/staff/gate/hr.settings';
import { LessonAutoHeldModule } from '@/modules/teaching/lessons/auto-held';
import { AutoHeldRepo } from '@/modules/teaching/lessons/auto-held/auto-held.repo';
import { LeaveAutoHeldRepo } from '@/modules/teaching/lessons/auto-held/leave-auto-held.repo';

const RPC = 'rpc:lessons_undecided_in_leave';
const WINDOW = { from: new Date('2026-10-19T12:00:00Z'), until: new Date('2026-11-02T11:30:00Z') };
const ended = (count: number) => Array.from({ length: count }, (_, i) => ({ id: `l${i}` }));

function rig(on: boolean, results: { lessons: object[]; undecided?: FakeResult[] }) {
  const f = fakeDb({ lessons: [{ data: results.lessons }], [RPC]: results.undecided ?? [] });
  const gate = new HrPartGate(readerOf(HrSettings, { hr_leave_lessons_enabled: on }));
  const read = async () =>
    (await new LeaveAutoHeldRepo(f.db, gate).openEnded(WINDOW)).map((lesson) => lesson.id);
  const asked = () => f.calls.filter((call) => call.table === RPC).map((call) => call.args[0]);
  return { read, asked };
}

describe('the outcome job and the lessons of a leave (docs/81 §5.8)', () => {
  it('the part on: a lesson of a leave nobody decided is left alone', async () => {
    const { read, asked } = rig(true, { lessons: ended(3), undecided: [{ data: ['l1'] }] });
    await expect(read()).resolves.toEqual(['l0', 'l2']);
    expect(asked()).toEqual([{ p_lessons: ['l0', 'l1', 'l2'] }]);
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
