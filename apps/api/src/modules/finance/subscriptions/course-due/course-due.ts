import { courseDaysPerWeek, courseNoticeData } from '@ab/shared';
import { Injectable, Logger } from '@nestjs/common';
import { ar } from '@/common/infra/i18n/server-text';
import { PushService, type PushEvent, type PushTarget } from '@/common/push/push.service';
import { CourseDueRepo, type UnbookedPackage } from './course-due.repo';

/** How a paid link's assistant is told instead (PaymentReceived): her own title and tap target. */
interface CourseBook {
  profileId: string;
  title: string;
  data: Record<string, string>;
}

/** Who saved the draft that could not be booked, its version, and why (default: a clash). */
interface DraftMiss {
  savedBy: string;
  savedAt: string;
  reason?: 'clash' | 'teacher' | 'failed';
}

/** The alert's line per reason (read at send time: admins' text overrides apply). */
const MISS_TEXT: Record<NonNullable<DraftMiss['reason']>, () => string> = {
  clash: () => ar.courseDraft.clashText,
  teacher: () => ar.courseDraft.teacherText,
  failed: () => ar.courseDraft.failText,
};

const errText = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** Staff told once per package after 2 hours active with no course; never throws. */
@Injectable()
export class CourseDue {
  private readonly log = new Logger(CourseDue.name);

  constructor(
    private readonly repo: CourseDueRepo,
    private readonly push: PushService,
  ) {}

  /** The paid link's assistant notice while its package has no course; undefined otherwise. */
  async paidNotice(subscriptionId: string, assistantId: string): Promise<CourseBook | undefined> {
    try {
      const p = await this.repo.unbooked(subscriptionId);
      const title = ar.courseDue.paidTitle;
      const notice = p && selfBooked(p) ? p : null;
      return notice ? { profileId: assistantId, title, data: noticeData(notice) } : undefined;
    } catch (e) {
      this.log.warn(`course due ${subscriptionId}: ${errText(e)}`);
      return undefined;
    }
  }

  /** The alerts sweep's safety net: how many packages were told about. */
  async sweep(now: Date): Promise<number> {
    try {
      const due = await this.repo.overdue(now);
      for (const p of due) await this.tell(p);
      return due.length;
    } catch (e) {
      this.log.error(`course due sweep: ${errText(e)}`);
      return 0;
    }
  }

  /**
   * A draft's days clashed at payment: nothing was booked, the draft stays as
   * the wizard's prefill; its assistant and the admins pick again (once per saved version).
   */
  async clash(subscriptionId: string, draft: DraftMiss): Promise<void> {
    try {
      const p = await this.repo.package(subscriptionId);
      if (!p) return;
      const event = {
        subject: `course_draft_clash:${subscriptionId}:${draft.savedAt}`,
        title: ar.courseDraft.clashTitle,
        vars: { student: p.student, left: MISS_TEXT[draft.reason ?? 'clash']() },
        data: noticeData(p),
      };
      await this.push.notifyAdmins('payment_due', event);
      await this.push.notifyProfiles(toSeller(event, draft.savedBy));
    } catch (e) {
      this.log.error(`course draft clash ${subscriptionId}: ${errText(e)}`);
    }
  }

  /** A custom-count package (the wizard refuses it): the admins only, who book it. */
  private async tell(p: UnbookedPackage): Promise<void> {
    const own = selfBooked(p);
    const event = {
      subject: `course_unbooked:${p.subscriptionId}`,
      title: ar.courseDue.unbookedTitle,
      vars: { student: p.student, left: own ? ar.courseDue.unbookedText : ar.courseDue.customText },
      data: noticeData(p),
    };
    await this.push.notifyAdmins('payment_due', event);
    await this.push.notifyProfiles(toSeller(event, own ? p.soldBy : null));
  }
}

/** The notice holds the family's number, and the stored seller may have another role by now. */
const toSeller = (event: PushEvent, sellerId: string | null): PushTarget => ({
  ...event,
  kind: 'payment_due',
  officeOnly: true,
  profileIds: sellerId ? [sellerId] : [],
});

const noticeData = (p: UnbookedPackage) => courseNoticeData(p.studentId, p.phone);

/** The assistant's wizard books it: not a custom count only an admin books (PR #642 review). */
const selfBooked = (p: UnbookedPackage): boolean =>
  courseDaysPerWeek({ package: p.package, lessons_total: p.lessonsTotal }) !== null;
