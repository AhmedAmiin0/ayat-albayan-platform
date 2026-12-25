import { linkRowOf } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import { LESSON_ID, STUDENT_ID } from '@/modules/teaching/classroom/classroom.fakes';
import { LINK_ORIGIN, SHARED_LINK } from '@/modules/teaching/classroom/tests/links.fakes';
import { FamilyJoinLinks } from '@/modules/teaching/classroom/join/family-link/family-join.links';
import { FAMILY_SECRET } from '@/modules/teaching/classroom/join/family-link/family-link.fakes';

const CLOSES = '2026-10-05T19:00:00Z';
const issue = (origin: string) =>
  new FamilyJoinLinks(FAMILY_SECRET, origin).issue({
    lessonId: LESSON_ID,
    studentId: STUDENT_ID,
    closesAt: CLOSES,
  });

describe('family join links against the links table (docs/72 Part 6)', () => {
  it("a family's lesson join link is the shared guest /join/", () => {
    expect(linkRowOf(issue(LINK_ORIGIN).url)).toMatchObject({ ...SHARED_LINK, prefix: '/join/' });
  });

  it('matches no row on an origin outside the table', () => {
    expect(linkRowOf(issue('https://evil.example').url)).toBeNull();
  });
});
