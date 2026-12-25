import { beforeEach, describe, expect, it } from 'vitest';
import { CONFIG, decode, LESSON_ID, OPEN, queries, STUDENT_ID } from '@/modules/teaching/classroom/classroom.fakes';
import { familyLinks } from '@/modules/teaching/classroom/join/family-link/family-link.fakes';
import { PublicJoinLimit } from '@/modules/teaching/classroom/join/join-limit';
import { admissionOf, moderation, recorder } from '@/modules/teaching/classroom/moderation/moderation.fakes';
import { LESSON_LINK_ID, studentLinkQueries } from '@/modules/teaching/classroom/student-link/student-link.fakes';
import type { StudentLinkRepo } from '@/modules/teaching/classroom/student-link/student-link.repo';
import { StudentLinkService } from '@/modules/teaching/classroom/student-link/student-link.service';

// docs/73: a guardian watches as themselves, so removing them never locks the student out, and the
// room names them as the student's guardian.

let q: ReturnType<typeof studentLinkQueries>;
let mod: ReturnType<typeof moderation>;
const service = () =>
  new StudentLinkService(
    q as unknown as StudentLinkRepo,
    new PublicJoinLimit(),
    admissionOf({ q: queries(), mod, rec: recorder(), config: CONFIG }),
    familyLinks(),
  );
const asGuardian = { lessonId: LESSON_ID, studentId: STUDENT_ID, profileId: 'g-1', role: 'guardian' as const };
const asStudent = { lessonId: LESSON_ID, studentId: STUDENT_ID, profileId: 's-1' };

beforeEach(() => {
  q = studentLinkQueries();
  mod = moderation();
});

describe('portalJoin as the guardian', () => {
  it("is admitted under the guardian's own login, not the student's link", async () => {
    await service().portalJoin(asGuardian, OPEN);
    expect(mod.isBlocked).toHaveBeenCalledWith(LESSON_ID, { userId: 'g-1' });
    expect(mod.addParticipant).toHaveBeenCalledWith(
      expect.objectContaining({ user_id: 'g-1', join_link_id: null, role: 'guardian' }),
    );
    expect(q.lessonLinkId).not.toHaveBeenCalled();
  });

  it("is named as the student's guardian", async () => {
    const r = await service().portalJoin(asGuardian, OPEN);
    expect(decode(r.token).name).toBe('ولي أمر سهيلة');
  });

  it('the student still joins by the lesson link, so removing the guardian never blocks them', async () => {
    await service().portalJoin(asStudent, OPEN);
    expect(mod.isBlocked).toHaveBeenCalledWith(LESSON_ID, { joinLinkId: LESSON_LINK_ID });
    expect(mod.addParticipant).toHaveBeenCalledWith(
      expect.objectContaining({ join_link_id: LESSON_LINK_ID, role: 'guest' }),
    );
  });
});
