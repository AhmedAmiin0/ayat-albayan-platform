import { joinNames, lessonWhenText } from '@ab/shared';
import { RIYADH_TZ } from '@ab/time';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ar } from '@/common/infra/i18n/server-text';
import { PushService, type PushTarget } from '@/common/push/push.service';
import { fill } from '@/modules/reporting/report-pdf';
import type { LessonRow } from '@/modules/teaching/lessons/store/lesson-row';
import { LessonStore } from '@/modules/teaching/lessons/store/lesson-store';
import { LessonProposalRepo, type ProposalRow } from './lesson-proposals.repo';

type Declined = Pick<ProposalRow, 'id' | 'lesson_id' | 'requested_by' | 'created_by'> & {
  decision_note: string | null;
};

/** Who asked: the login, and its own students on the lesson. */
interface Asker {
  profileId: string;
  own: readonly string[];
}

/**
 * The lesson keeps its time, shown on the student's clock, with the note. It names and opens the
 * asker's own student only: another family may share the lesson.
 */
export function declineEvent(p: Declined, lesson: LessonRow, asker: Asker): PushTarget {
  const mine = lesson.lesson_students.filter((s) => asker.own.includes(s.student_id));
  const [first] = mine;
  const tz = first?.student?.tz ?? RIYADH_TZ;
  const names = mine.map((s) => s.student?.name ?? '').filter(Boolean);
  const said = p.decision_note;
  const note = said ? ` ${fill(ar.portal.actions.decisionNote, { note: said })}` : '';
  return {
    kind: 'lesson_request_declined',
    subject: `request:${p.id}`,
    vars: { student: joinNames(names), when: lessonWhenText(new Date(lesson.starts_at), tz), note },
    data: { lessonId: lesson.id, ...(first ? { studentId: first.student_id } : {}) },
    profileIds: [asker.profileId],
  };
}

const isFamilyAsk = (p: Declined): p is Declined & { created_by: string } =>
  p.requested_by === 'family' && p.created_by !== null;

/** Only family requests notify on decline; never throws, the answer is already saved. */
@Injectable()
export class RequestDeclinePush {
  private readonly log = new Logger(RequestDeclinePush.name);

  constructor(
    @Inject(PushService) private readonly push: PushService,
    @Inject(LessonStore) private readonly store: LessonStore,
    @Inject(LessonProposalRepo) private readonly proposals: LessonProposalRepo,
  ) {}

  async notify(p: Declined): Promise<void> {
    if (!isFamilyAsk(p)) return;
    try {
      const profileId = p.created_by;
      const lesson = await this.store.get(p.lesson_id);
      const own = await this.proposals.ownOn(p.lesson_id, profileId);
      await this.push.notifyProfiles(declineEvent(p, lesson, { profileId, own }));
    } catch (e) {
      this.log.warn(`request ${p.id} decline: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}
