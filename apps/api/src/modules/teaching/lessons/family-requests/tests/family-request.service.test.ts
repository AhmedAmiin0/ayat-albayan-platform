import { HttpException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FAMILY_USER, fakeStore, LESSON_ID, lessonRow, TEACHER_ID } from '@/modules/teaching/lessons/lessons.fakes';
import type { LessonProposalRepo } from '@/modules/teaching/lessons/proposals/lesson-proposals.repo';
import { FamilyRequestService } from '@/modules/teaching/lessons/family-requests/family-request.service';
import type { ConflictChecker } from '@/modules/teaching/scheduling/conflicts/conflict-checker';
import { STUDENT_ID } from '@/modules/teaching/scheduling/scheduling.fakes';

const proposals = { create: vi.fn(), withdraw: vi.fn() };
const checker = { check: vi.fn() };
const NOW = new Date('2026-10-02T10:00:00Z');
const LATER = '2026-10-05T15:00:00.000Z';
const service = (row = lessonRow()) =>
  new FamilyRequestService(
    proposals as unknown as LessonProposalRepo,
    fakeStore(row).store,
    checker as unknown as ConflictChecker,
  );

describe('FamilyRequestService: «اطلب موعدًا آخر» and «سحب الطلب» (owner 2026-11-17)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.useFakeTimers({ now: NOW });
    checker.check.mockResolvedValue([]);
  });
  afterEach(() => vi.useRealTimers());

  it("stores a pending family row on the lesson's teacher, by the login that asked", async () => {
    await service().request({ lessonId: LESSON_ID, body: { startsAt: LATER, note: 'اختبار' }, actor: FAMILY_USER });
    expect(proposals.create).toHaveBeenCalledWith({
      lesson_id: LESSON_ID,
      teacher_id: TEACHER_ID,
      proposed_starts_at: LATER,
      note: 'اختبار',
      created_by: FAMILY_USER.id,
      requested_by: 'family',
    });
  });

  it('a started or closed lesson → 409 lesson_started; a past time → 400; nothing stored', async () => {
    const started = lessonRow({ starts_at: '2026-10-02T09:00:00Z' });
    const body = { startsAt: LATER };
    const call = { lessonId: LESSON_ID, body, actor: FAMILY_USER };
    await expect(service(started).request(call)).rejects.toMatchObject({
      response: { code: 'lesson_started' },
    });
    await expect(
      service(lessonRow({ status: 'excused' })).request({ lessonId: LESSON_ID, body, actor: FAMILY_USER }),
    ).rejects.toMatchObject({ response: { code: 'lesson_started' } });
    await expect(
      service().request({ lessonId: LESSON_ID, body: { startsAt: '2026-10-01T10:00:00Z' }, actor: FAMILY_USER }),
    ).rejects.toMatchObject({ response: { code: 'date_in_past' } });
    expect(proposals.create).not.toHaveBeenCalled();
  });

  it("withdraw marks the asker's own pending row; nothing of theirs → 409 no_request", async () => {
    proposals.withdraw.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    await service().withdraw(LESSON_ID, FAMILY_USER);
    const mine = { lessonId: LESSON_ID, userId: FAMILY_USER.id };
    expect(proposals.withdraw).toHaveBeenCalledWith(mine);
    await expect(service().withdraw(LESSON_ID, FAMILY_USER)).rejects.toMatchObject({
      response: { code: 'no_request' },
    });
  });

  it("checks the proposed time against the teacher's lessons, leaving the lesson itself out", async () => {
    await service().request({ lessonId: LESSON_ID, body: { startsAt: LATER }, actor: FAMILY_USER });
    expect(checker.check).toHaveBeenCalledWith({
      teacherId: TEACHER_ID,
      studentIds: [STUDENT_ID],
      proposed: [{ starts_at: new Date(LATER), ends_at: new Date('2026-10-05T15:45:00.000Z') }],
      excludeIds: [LESSON_ID],
    });
  });

  it('a clash → 409 conflict with the clashes, no other lesson or student named; nothing stored', async () => {
    const at = { startsAt: LATER, endsAt: '2026-10-05T15:45:00.000Z' };
    checker.check.mockResolvedValue([{ kind: 'teacher_busy', ...at, lessonId: 'x', studentId: 'y' }]);
    const call = { lessonId: LESSON_ID, body: { startsAt: LATER }, actor: FAMILY_USER };
    const asked = service().request(call);
    await expect(asked).rejects.toMatchObject({
      response: { code: 'conflict', conflicts: [{ kind: 'teacher_busy', ...at }] },
    });
    const answer = await asked.then(
      () => null,
      (e: unknown) => (e instanceof HttpException ? e.getResponse() : null),
    );
    expect(answer).toMatchObject({ conflicts: [expect.not.objectContaining({ lessonId: 'x' })] });
    expect(proposals.create).not.toHaveBeenCalled();
  });

  it('keeps no reason as null and a typed one as the note', async () => {
    await service().request({ lessonId: LESSON_ID, body: { startsAt: LATER, note: '' }, actor: FAMILY_USER });
    expect(proposals.create).toHaveBeenCalledWith(expect.objectContaining({ note: null }));
  });
});
