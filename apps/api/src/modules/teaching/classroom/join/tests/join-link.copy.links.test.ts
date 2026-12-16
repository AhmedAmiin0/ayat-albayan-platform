import { linkRowOf } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import type { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import { ADMIN, LESSON_ID, queries } from '@/modules/teaching/classroom/classroom.fakes';
import { LINK_ORIGIN, SHARED_LINK } from '@/modules/teaching/classroom/tests/links.fakes';
import type { ClassroomRepo } from '@/modules/teaching/classroom/classroom.repo';
import { JoinLinkCopyService } from '@/modules/teaching/classroom/join/join-link.copy.service';

describe('a copied join link against the links table (docs/72 Part 6)', () => {
  it('a copied student join link is the shared guest /join/', async () => {
    const teachers = { idByProfile: vi.fn(async () => null) };
    const copy = new JoinLinkCopyService(
      queries() as unknown as ClassroomRepo,
      teachers as unknown as TeachersRepo,
      LINK_ORIGIN,
    );
    const { url } = await copy.url({ lessonId: LESSON_ID, user: ADMIN });
    expect(linkRowOf(url)).toMatchObject({ ...SHARED_LINK, prefix: '/join/' });
  });
});
