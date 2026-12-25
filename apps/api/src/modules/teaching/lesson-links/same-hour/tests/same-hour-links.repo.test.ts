import { describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import type { SameHourLesson } from '@/modules/teaching/lesson-links/same-hour';
import { LessonLinksModule } from '@/modules/teaching/lesson-links/lesson-links.module';
import { LessonLinksRepo } from '@/modules/teaching/lesson-links/lesson-links.repo';
import { SameHourLinksRepo } from '@/modules/teaching/lesson-links/same-hour';

const row = (id: string, teacher: string, status: string) => ({
  ...{ id, teacher_id: teacher, status, ends_at: '2026-11-06T12:30:00Z', meeting_link: null },
  teacher: { meeting_mode: 'platform' },
});

function rig(rows: (object | null)[], next: string | null) {
  const f = fakeDb({ lessons: rows.map((data) => ({ data })) });
  const after = vi.fn(async () => next);
  const repo = new SameHourLinksRepo(f.db, { after } as unknown as SameHourLesson);
  return { repo, after, trips: f.trips };
}

describe('the teacher’s join link after the lesson moved (docs/81 §5.7)', () => {
  it('reads the lesson that took its place at the same hour', async () => {
    const { repo, after } = rig(
      [row('l1', 't1', 'rescheduled'), row('l3', 't1', 'scheduled')],
      'l3',
    );
    await expect(repo.joinLesson('l1')).resolves.toMatchObject({ id: 'l3', teacher_id: 't1' });
    expect(after).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'l1', status: 'rescheduled' }),
    );
  });

  it('no such lesson: the link answers for its own', async () => {
    const { repo, trips } = rig([row('l1', 't1', 'scheduled')], null);
    await expect(repo.joinLesson('l1')).resolves.toMatchObject({ id: 'l1' });
    expect(trips).toEqual(['lessons']);
  });

  it('an unknown lesson asks nothing more', async () => {
    const { repo, after } = rig([null], 'l3');
    await expect(repo.joinLesson('l9')).resolves.toBeNull();
    expect(after).not.toHaveBeenCalled();
  });

  it('is what the module gives the links', () => {
    const provided = { provide: LessonLinksRepo, useClass: SameHourLinksRepo };
    expect(Reflect.getMetadata('providers', LessonLinksModule)).toContainEqual(provided);
  });
});
