import { describe, expect, it, vi } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { PortalJoinRepo } from '@/modules/people/portal/join';
import { SameHourJoinRepo } from '@/modules/people/portal/join/same-hour-join.repo';
import { PortalModule } from '@/modules/people/portal/portal.module';
import type { SameHourLesson } from '@/modules/teaching/lesson-links';

const ASKED = { studentIds: ['s1', 's2'], lessonId: 'l1' };
const found = (id: string, status: string) => ({ student_id: 's2', lesson: { id, status } });

function rig(rows: object[][], next: string | null) {
  const f = fakeDb({ lesson_students: rows.map((data) => ({ data })) });
  const after = vi.fn(async () => next);
  const repo = new SameHourJoinRepo(f.db, { after } as unknown as SameHourLesson);
  const lessonsRead = () => f.calls.filter((call) => call.method === 'eq').map((call) => call.args);
  return { repo, after, lessonsRead };
}

describe('the family’s way in after the lesson moved (docs/81 §5.7)', () => {
  it('finds the lesson that took its place, still among the login’s students', async () => {
    const { repo, lessonsRead } = rig(
      [[found('l1', 'rescheduled')], [found('l2', 'scheduled')]],
      'l2',
    );
    await expect(repo.oneOfAny(ASKED)).resolves.toMatchObject({ lesson: { id: 'l2' } });
    expect(lessonsRead()).toEqual([
      ['lesson_id', 'l1'],
      ['lesson_id', 'l2'],
    ]);
  });

  it('a student who is not on it keeps the answer of the lesson asked for', async () => {
    const { repo } = rig([[found('l1', 'rescheduled')], []], 'l2');
    await expect(repo.oneOfAny(ASKED)).resolves.toMatchObject({ lesson: { id: 'l1' } });
  });

  it('nothing took its place: one read, as before', async () => {
    const { repo, lessonsRead } = rig([[found('l1', 'scheduled')]], null);
    await expect(repo.oneOfAny(ASKED)).resolves.toMatchObject({ lesson: { id: 'l1' } });
    expect(lessonsRead()).toHaveLength(1);
  });

  it('another family’s lesson is not followed', async () => {
    const { repo, after } = rig([[]], 'l2');
    await expect(repo.oneOfAny(ASKED)).resolves.toBeNull();
    expect(after).not.toHaveBeenCalled();
  });

  it('is what the portal reads', () => {
    const provided = { provide: PortalJoinRepo, useClass: SameHourJoinRepo };
    expect(Reflect.getMetadata('providers', PortalModule)).toContainEqual(provided);
  });
});
