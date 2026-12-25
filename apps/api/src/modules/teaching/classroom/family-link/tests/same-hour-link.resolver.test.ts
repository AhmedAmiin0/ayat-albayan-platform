import { describe, expect, it, vi } from 'vitest';
import { ClassroomModule } from '@/modules/teaching/classroom';
import type { ClassroomRepo } from '@/modules/teaching/classroom/classroom.repo';
import {
  LESSON,
  LESSON_ID,
  LINK_TOKEN,
  linkRow,
  OPEN,
  queries,
  STUDENT_ID,
} from '@/modules/teaching/classroom/classroom.fakes';
import { familyLinks } from '@/modules/teaching/classroom/family-link/family-link.fakes';
import { JoinLinkResolver } from '@/modules/teaching/classroom/family-link/join-link.resolver';
import { SameHourLinkResolver } from '@/modules/teaching/classroom/family-link/same-hour-link.resolver';
import type { SameHourLesson } from '@/modules/teaching/lesson-links';
import { studentLinkQueries } from '@/modules/teaching/classroom/student-link/student-link.fakes';
import type { StudentLinkRepo } from '@/modules/teaching/classroom/student-link/student-link.repo';

const NEXT = '00000000-0000-4000-8000-0000000000d3';

function rig(next: string | null, over: Parameters<typeof linkRow>[0] = {}) {
  const q = queries();
  q.linkByHash.mockResolvedValue(linkRow(over));
  q.lesson.mockImplementation(async (id: string) => ({ ...LESSON, id, status: 'rescheduled' }));
  const students = studentLinkQueries();
  const after = vi.fn(async () => next);
  const resolver = new SameHourLinkResolver(
    q as unknown as ClassroomRepo,
    students as unknown as StudentLinkRepo,
    familyLinks(),
    { after } as unknown as SameHourLesson,
  );
  return { resolve: () => resolver.resolve(LINK_TOKEN, OPEN), after, students };
}

describe('a classroom link after its lesson moved (docs/81 §5.7)', () => {
  it('a link staff sent opens the lesson that took the place, as the same person', async () => {
    const { resolve, after, students } = rig(NEXT);
    await expect(resolve()).resolves.toEqual({ ...linkRow(), lesson_id: NEXT });
    expect(after).toHaveBeenCalledWith(expect.objectContaining({ id: LESSON_ID }));
    expect(students.lessonLinkId).not.toHaveBeenCalled();
  });

  it('the family’s own link becomes the student’s one row of that lesson', async () => {
    const { resolve, students } = rig(NEXT, { student_id: STUDENT_ID });
    await expect(resolve()).resolves.toMatchObject({ student_id: STUDENT_ID });
    expect(students.lessonLinkId).toHaveBeenCalledWith({
      lesson: expect.objectContaining({ id: NEXT }),
      studentId: STUDENT_ID,
    });
  });

  it('a revoked link stays revoked', async () => {
    const revoked = { revoked_at: '2026-10-05T10:00:00.000Z' };
    const { resolve, after } = rig(NEXT, revoked);
    await expect(resolve()).resolves.toEqual(linkRow(revoked));
    expect(after).not.toHaveBeenCalled();
  });

  it('nothing took its place: the link as it was', async () => {
    await expect(rig(null).resolve()).resolves.toEqual(linkRow());
  });

  it('is what the classroom resolves links with', () => {
    const provided = { provide: JoinLinkResolver, useClass: SameHourLinkResolver };
    expect(Reflect.getMetadata('providers', ClassroomModule)).toContainEqual(provided);
  });
});
