import type { Conflict } from '@ab/schedule';
import { isFamilyActionable, type PortalRequest } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest, conflict } from '@/common/http/errors';
import { LessonProposalRepo } from '@/modules/teaching/lessons/proposals/lesson-proposals.repo';
import { studentIdsOf, type LessonRow } from '@/modules/teaching/lessons/store/lesson-row';
import { LessonStore } from '@/modules/teaching/lessons/store/lesson-store';
import { ConflictChecker } from '@/modules/teaching/scheduling';

interface RequestInput {
  lessonId: string;
  body: PortalRequest;
  actor: AuthUser;
}

/** A family sees when and why a time is taken, never whose lesson takes it. */
const familyClash = ({ kind, startsAt, endsAt }: Conflict) => ({ kind, startsAt, endsAt });

/** The lesson at `startsAt`, same length. */
function proposedSlot(lesson: LessonRow, startsAt: string) {
  const start = new Date(startsAt);
  const length = Date.parse(lesson.ends_at) - Date.parse(lesson.starts_at);
  return { starts_at: start, ends_at: new Date(start.getTime() + length) };
}

/** A family's reschedule request is answered like a teacher's proposal; time kept until then. */
@Injectable()
export class FamilyRequestService {
  constructor(
    @Inject(LessonProposalRepo) private readonly proposals: LessonProposalRepo,
    @Inject(LessonStore) private readonly store: LessonStore,
    @Inject(ConflictChecker) private readonly checker: ConflictChecker,
  ) {}

  /**
   * 409 lesson_started / proposal_pending (one open request per lesson) / conflict (the proposed
   * time clashes with the teacher's or the student's lessons, docs/72 Part 7 item 2), 400
   * date_in_past.
   */
  async request({ lessonId, body, actor }: RequestInput): Promise<void> {
    const lesson = await this.store.get(lessonId);
    const now = new Date();
    if (!isFamilyActionable(lesson, now)) throw conflict('lesson_started');
    if (Date.parse(body.startsAt) <= now.getTime()) throw badRequest('date_in_past');
    await this.assertFree(lesson, body.startsAt);
    await this.proposals.create({
      lesson_id: lesson.id,
      teacher_id: lesson.teacher_id,
      proposed_starts_at: new Date(body.startsAt).toISOString(),
      note: body.note || null,
      created_by: actor.id,
      requested_by: 'family',
    });
  }

  /**
   * 409 no_request when nothing of this login's waits (already answered, never asked, or another
   * login's request: only its asker withdraws it).
   */
  async withdraw(lessonId: string, actor: AuthUser): Promise<void> {
    const withdrawn = await this.proposals.withdraw({ lessonId, userId: actor.id });
    if (!withdrawn) throw conflict('no_request');
  }

  private async assertFree(lesson: LessonRow, startsAt: string): Promise<void> {
    const conflicts = await this.checker.check({
      teacherId: lesson.teacher_id,
      studentIds: studentIdsOf(lesson),
      proposed: [proposedSlot(lesson, startsAt)],
      excludeIds: [lesson.id],
    });
    if (conflicts.length > 0) throw conflict('conflict', { conflicts: conflicts.map(familyClash) });
  }
}
