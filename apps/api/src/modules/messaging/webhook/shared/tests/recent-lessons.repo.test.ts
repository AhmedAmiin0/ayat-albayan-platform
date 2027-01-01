import { expect, it } from 'vitest';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { seatsLeftOut } from '@/common/db/testing/seats-left-out';
import { readerOf } from '@/common/settings/settings.fakes';
import { WebhookRepo } from '@/modules/messaging/webhook/shared/webhook.repo';
import { WebhookSettings } from '@/modules/messaging/webhook/shared/webhook.settings';

const SINCE = new Date('2026-10-01T13:00:00Z');
const UNTIL = new Date('2026-10-03T13:00:00Z');

function setup(tables: Record<string, FakeResult[]>) {
  const f = fakeDb(tables);
  const args = (method: string) => f.calls.filter((c) => c.method === method).map((c) => c.args);
  return { f, args, repo: new WebhookRepo(f.db, readerOf(WebhookSettings)) };
}

it('the lessons of our messages, the latest first, those that moved away among them', async () => {
  const data = [
    { lesson_id: 'l1', lesson: { status: 'rescheduled' } },
    { lesson_id: null, lesson: { status: 'scheduled' } },
    { lesson_id: 'l2', lesson: { status: 'confirmed' } },
  ];
  const { f, args, repo } = setup({ messages: [{ data }] });
  const window = { phone: '+966501234567', since: SINCE, until: UNTIL };
  await expect(repo.recentLessons(window)).resolves.toEqual([
    { lesson_id: 'l1', open: false },
    { lesson_id: 'l2', open: true },
  ]);
  expect(args('in')).toContainEqual(['lesson.status', ['scheduled', 'confirmed', 'rescheduled']]);
  expect(args('order')).toEqual([['created_at', { ascending: false }]]);
  expect(seatsLeftOut(f, 'messages', 'lesson.')).toBe(true);
});

it('the open lessons of the family’s own children that took the place of another', async () => {
  const data = [{ lesson_id: 'n1' }, { lesson_id: 'n1' }, { lesson_id: 'n2' }];
  const { args, repo } = setup({ lesson_students: [{ data }] });
  const asked = repo.tookAPlace({ guardianId: 'g1', since: SINCE });
  await expect(asked).resolves.toEqual(['n1', 'n2']);
  expect(args('eq')).toEqual([['student.guardian_id', 'g1']]);
  expect(args('in')).toEqual([['lesson.status', ['scheduled', 'confirmed']]]);
  expect(args('not')).toEqual([['lesson.rescheduled_from_id', 'is', null]]);
  expect(args('gte')).toEqual([['lesson.starts_at', SINCE.toISOString()]]);
});
