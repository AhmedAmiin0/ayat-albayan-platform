import { joinWindowConfig } from '@ab/schedule';
import { expect, it, vi } from 'vitest';
import type { PushService, PushTarget } from '@/common/push/push.service';
import { fakePushedBefore } from '@/modules/messaging/messaging-jobs/pushed-before/tests/pushed-before.fakes';
import type { FamilyPushRepo } from './family-push.repo';
import { FamilyPushService } from './family-push.service';

// A stand-in set once the room is open: the family heard that it begins (docs/83-hr.md §5.7).

const NOW = new Date('2026-11-14T16:00:00Z');
const LESSON = {
  ...{ id: 'new', starts_at: '2026-11-14T16:05:00Z', ends_at: '2026-11-14T16:35:00Z' },
  room_opened_at: null,
  students: [
    {
      ...{ id: 's1', name: 'طالبة تجربة', tz: 'Asia/Riyadh', profile_id: 'kid' },
      guardian: { profile_id: 'g1', tz: 'Asia/Riyadh' },
    },
  ],
};

async function hears(heard: Parameters<typeof fakePushedBefore>[0]) {
  const repo = {
    window: async () => joinWindowConfig({ join_opens_before_min: 15, join_closes_after_min: 120 }),
    lessonsNearStart: async () => [LESSON],
    reportsSentSince: async () => [],
    notified: async () => new Set(),
  } as unknown as FamilyPushRepo;
  const notifyProfiles = vi.fn(async (_target: PushTarget) => undefined);
  const push = { notifyProfiles } as unknown as PushService;
  await new FamilyPushService(repo, push, fakePushedBefore(heard).pushed).runOnce(NOW);
  return notifyProfiles.mock.calls.flatMap(([target]) => target.profileIds);
}
const BEFORE: [string, string[]][] = [['new', ['middle', 'old']]];

it('who heard that the lesson before begins does not hear it again', async () => {
  const told = ['lesson_starting:lesson:old:g1'];
  expect(await hears({ before: BEFORE, told })).toEqual(['kid']);
});

it('nobody had heard it, or no lesson was before: everybody hears it', async () => {
  expect(await hears({ before: BEFORE })).toEqual(['g1', 'kid']);
  expect(await hears({ told: ['lesson_starting:lesson:old:g1'] })).toEqual(['g1', 'kid']);
});
