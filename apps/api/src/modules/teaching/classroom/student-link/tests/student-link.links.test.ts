import { linkRowOf } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import type { AuditService } from '@/common/audit/audit.service';
import { ADMIN, STUDENT_ID } from '@/modules/teaching/classroom/classroom.fakes';
import { LINK_ORIGIN, SHARED_LINK } from '@/modules/teaching/classroom/tests/links.fakes';
import { StudentLinkAdminService } from '@/modules/teaching/classroom/student-link/student-link.admin.service';
import { studentLinkQueries } from '@/modules/teaching/classroom/student-link/student-link.fakes';
import type { StudentLinkRepo } from '@/modules/teaching/classroom/student-link/student-link.repo';

describe("a student's room link against the links table (docs/72 Part 6)", () => {
  it("a student's own room link is the shared /s/", async () => {
    const audit = { record: vi.fn().mockResolvedValue(undefined) };
    const admin = new StudentLinkAdminService(
      studentLinkQueries() as unknown as StudentLinkRepo,
      audit as unknown as AuditService,
      LINK_ORIGIN,
    );
    const { url } = await admin.issue({ studentId: STUDENT_ID, actorId: ADMIN.id });
    expect(linkRowOf(url)).toMatchObject({ ...SHARED_LINK, prefix: '/s/' });
  });
});
