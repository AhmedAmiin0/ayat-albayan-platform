import { expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { readerOf } from '@/common/settings/settings.fakes';
import { HrPartGate } from '@/modules/platform/hr-gate';
import { HrSettings } from '@/modules/platform/hr-gate/hr.settings';
import type { SameHourLesson } from '@/modules/teaching/lesson-links';
import { LeaveAutoHeldRepo } from '@/modules/teaching/lessons/auto-held/leave';

// The reminders leave out a family that heard of this hour before the stand-in was set
// (docs/83 §5.7), so the outcome job must count that earlier message.

const AT = '2026-11-04T09:00:00Z';
const lessons = { starts_at: '2026-11-04T12:00:00Z' };
const message = (lesson_id: string, template_key = 'lesson_reminder') => ({
  ...{ lesson_id, template_key, created_at: AT, sent_at: AT, delivered_at: AT, lessons },
});

interface Told {
  own?: object[];
  earlier: object[];
  came?: string[];
  took?: string[];
  /** The earlier lessons whose hour was edited, and when. */
  edited?: { id: string; time_edited_at: string }[];
}

function reminded(input: Told) {
  const f = fakeDb({
    messages: [{ data: input.own ?? [] }, { data: input.earlier }],
    lessons: [{ data: input.edited ?? [] }],
  });
  const gate = new HrPartGate(readerOf(HrSettings, { hr_leave_lessons_enabled: true }));
  const before = vi.fn(async () => new Map([['new', input.took ?? ['first', 'second']]]));
  const repo = new LeaveAutoHeldRepo(f.db, gate, { before } as unknown as SameHourLesson);
  return repo.reminded(['new'], new Set(input.came));
}

it('a family reminded of the lesson the stand-in took was told of this one', async () => {
  const told = await reminded({ earlier: [message('second')] });
  expect(told).toEqual(new Map([['new', Date.parse(AT)]]));
});

it('the latest counts when the new lesson has a message of its own', async () => {
  const later = { ...message('new'), created_at: '2026-11-04T10:00:00Z' };
  const told = await reminded({ own: [later], earlier: [message('first')] });
  expect(told.get('new')).toBe(Date.parse(later.created_at));
});

it('an earlier link proves nothing once somebody came into the new room', async () => {
  const earlier = [message('first', 'lesson_join_link')];
  expect((await reminded({ earlier })).has('new')).toBe(true);
  expect((await reminded({ earlier, came: ['new'] })).has('new')).toBe(false);
});

it('it took the place of none, or nobody was told: not reminded', async () => {
  expect(await reminded({ earlier: [], took: [] })).toEqual(new Map());
  expect(await reminded({ earlier: [] })).toEqual(new Map());
});

it('a reminder made before the earlier lesson got another hour named the old one', async () => {
  const edited = [{ id: 'first', time_edited_at: '2026-11-04T09:30:00Z' }];
  expect((await reminded({ earlier: [message('first')], edited })).has('new')).toBe(false);
  const again = { ...message('first'), created_at: '2026-11-04T10:00:00Z' };
  expect((await reminded({ earlier: [again], edited })).get('new')).toBe(
    Date.parse(again.created_at),
  );
  const both = [message('first'), message('second')];
  expect((await reminded({ earlier: both, edited })).get('new')).toBe(Date.parse(AT));
});
