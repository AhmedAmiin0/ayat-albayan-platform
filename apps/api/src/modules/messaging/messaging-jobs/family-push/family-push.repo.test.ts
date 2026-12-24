import { describe, expect, it } from 'vitest';
import { answerOfRejection, PG_ERRORS } from '@/common/db/testing/db-answer';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import type { ClassroomSettings } from '@/modules/teaching/classroom';
import { FamilyPushRepo } from './family-push.repo';

const SINCE = new Date('2026-11-01T09:00:00Z');
const repoWith = (reports: FakeResult[]) =>
  new FamilyPushRepo(fakeDb({ lesson_reports: reports }).db, {} as unknown as ClassroomSettings);

describe('FamilyPushRepo.notified', () => {
  it('reads the push rows of these logins since the lookback, 100 logins per request', async () => {
    const ids = Array.from({ length: 150 }, (_, i) => `p${i}`);
    const fake = fakeDb({
      push_notifications: [
        { data: [{ dedup_key: 'report_sent:report:r1:p0' }] },
        { data: [{ dedup_key: 'report_sent:report:r2:p120' }] },
      ],
    });
    const repo = new FamilyPushRepo(fake.db, {} as unknown as ClassroomSettings);
    const got = await repo.notified({ profileIds: [...ids, 'p0'], since: SINCE });
    expect(got).toEqual(new Set(['report_sent:report:r1:p0', 'report_sent:report:r2:p120']));
    expect(fake.trips).toEqual(['push_notifications', 'push_notifications']);
    expect(fake.argsOf('push_notifications', 'gte')).toEqual(['created_at', SINCE.toISOString()]);
    expect(fake.argsOf('push_notifications', 'in')?.[0]).toBe('profile_id');
  });

  it('asks nothing for no logins', async () => {
    const fake = fakeDb({});
    const repo = new FamilyPushRepo(fake.db, {} as unknown as ClassroomSettings);
    expect(await repo.notified({ profileIds: [], since: SINCE })).toEqual(new Set());
    expect(fake.trips).toEqual([]);
  });
});

describe('FamilyPushRepo error paths: the answer a failed query gives today', () => {
  it('a unique violation is 409 duplicate', async () => {
    const repo = repoWith([{ error: PG_ERRORS.unique }]);
    expect(await answerOfRejection(repo.reportsSentSince(SINCE))).toEqual({
      status: 409,
      body: { message: 'duplicate' },
    });
  });

  it('any other error is a 500 naming the code', async () => {
    const repo = repoWith([{ error: PG_ERRORS.other }]);
    expect(await answerOfRejection(repo.reportsSentSince(SINCE))).toEqual({
      status: 500,
      body: 'db error XX000: boom',
    });
  });
});
