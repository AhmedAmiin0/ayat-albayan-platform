import type { TimeOff } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import type { PushService } from '@/common/push/push.service';
import { readerOf } from '@/common/settings/settings.fakes';
import { DaysOffBell, DaysOffBellRepo } from '@/modules/people/teachers/availability/days-off-bell';
import { HrPartGate } from '@/modules/platform/hr-gate';
import { HrSettings } from '@/modules/platform/hr-gate/hr.settings';

const LEAVE = 'f8000000-0000-4000-8000-000000000001';
const OFF = { id: LEAVE, teacher_id: 't1' } as TimeOff;
const LEAVES = 'rpc:leaves_with_open_lessons';

interface World {
  on?: boolean;
  lessons?: string[];
  answer?: FakeResult;
  /** null: the teacher's row is gone. */
  teacher?: object | null;
}
const USUAL = {
  ...{ on: true, lessons: ['l1', 'l2', 'l3'] },
  teacher: { display_name_ar: 'محمود علي' },
};

async function saved(world: World = {}) {
  const { on, lessons, answer, teacher }: World & Pick<Required<World>, 'on' | 'lessons'> = {
    ...USUAL,
    ...world,
  };
  const open = lessons.length > 0 ? [{ lesson_ids: lessons }] : [];
  const fake = fakeDb({
    [LEAVES]: [answer ?? { data: open }],
    'rpc:profiles_holding': [{ data: ['office', 'teacher'] }],
    teachers: [{ data: teacher }],
  });
  const push = { notifyProfiles: vi.fn<PushService['notifyProfiles']>(async () => undefined) };
  const gate = new HrPartGate(readerOf(HrSettings, { hr_leave_lessons_enabled: on }));
  const bell = new DaysOffBell(gate, new DaysOffBellRepo(fake.db), push as unknown as PushService);
  await bell.saved(OFF, 'teacher');
  return { ...fake, rung: push.notifyProfiles.mock.calls.map(([event]) => event) };
}

describe('days off that hold booked lessons (docs/83-hr.md §5.1)', () => {
  it('ring once a leave for whoever decides about lessons, and open that leave', async () => {
    const { rung, argsOf } = await saved();
    expect(rung).toEqual([
      {
        ...{ kind: 'meeting_invite', vars: {}, subject: `leave_lessons:${LEAVE}` },
        data: { open: 'leave_lessons', timeOffId: LEAVE },
        wording: {
          title: 'إجازة فيها حلقات محجوزة',
          body: 'في إجازة محمود علي 3 حلقات تحتاج قرارًا. افتحها واختر القرار لكل حلقة.',
        },
        profileIds: ['office'],
      },
    ]);
    expect(argsOf(LEAVES, 'rpc')).toEqual([{ p_time_off: LEAVE }]);
    expect(argsOf('rpc:profiles_holding', 'rpc')).toEqual([{ p_key: 'lessons.write' }]);
  });

  it('days without a lesson ring for nobody', async () => {
    const { rung, trips } = await saved({ lessons: [] });
    expect([rung, trips]).toEqual([[], [LEAVES]]);
  });

  it('the teacher was deleted meanwhile: the office still hears of the lessons', async () => {
    const { rung } = await saved({ teacher: null });
    expect(rung[0]?.profileIds).toEqual(['office']);
  });

  it('the part off: nothing is asked and nobody hears', async () => {
    const { rung, trips } = await saved({ on: false });
    expect([rung, trips]).toEqual([[], []]);
  });

  it('a failed read does not fail the days off', async () => {
    await expect(saved({ answer: { error: { message: 'down' } } })).resolves.toMatchObject({
      rung: [],
    });
  });
});
