import {
  type CancelRequest,
  type RuleCancelRequest,
  localDateOf,
  startOfLocalDay,
} from '@ab/schedule';
import { addDays } from '@ab/time';
import { Injectable, NotFoundException } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { badRequest, conflict } from '@/common/http/errors';
import { refuseSeriesRule, type RuleWithLinks, ScheduleRepo } from '@/modules/teaching/scheduling';
import { LessonStore } from '@/modules/teaching/lessons/store/lesson-store';
import { LessonsSettings } from '@/modules/teaching/lessons/lessons.settings';
import { AutoHeldCorrection, isAutoHeldCorrection } from '@/modules/teaching/lessons/auto-held/auto-held-correction';
import { assertSeenTime } from '@/modules/teaching/lessons/reschedule/one';
import { endedStandInNotices } from '@/modules/teaching/schedule-notices';
import {
  assertWholeOpen,
  CANCEL_EVENT,
  cancelChange,
  cancelCommit,
  type CancelCommitInput,
  type CancelContext,
} from './transition';

/** The admin's body, or a salesperson's single lesson with no reason (null). */
type CancelBody = Omit<CancelRequest, 'reason'> & { reason: string | null };
interface CancelInput {
  lessonId: string;
  body: CancelBody;
  actor: AuthUser;
  waiting?: CancelCommitInput['waiting'];
}
interface RuleCancelInput { ruleId: string; body: RuleCancelRequest; actor: AuthUser }

interface Cancel { by: CancelRequest['by']; reason: string | null }
interface EndRule {
  rule: RuleWithLinks;
  /** First local day without lessons; the rule's ends_on becomes the day before. */
  from: string;
  /** Open lessons starting at or after this instant are cancelled. */
  cutoff: Date;
  body: Cancel;
  actor: AuthUser;
}

const stillToCome =
  (now: Date) =>
  (lesson: { starts_at: string }): boolean =>
    Date.parse(lesson.starts_at) > now.getTime();

/**
 * Cancel one occurrence, or this one and the rest of its rule (R-SCH-07). Returns the ids of
 * every cancelled lesson. One lesson: its teacher and family hear it (lesson_cancelled).
 * Ending a series is a course end, not a lesson's cancellation: no notice but to a stand-in.
 */
@Injectable()
export class LessonCancelService {
  constructor(
    private readonly store: LessonStore,
    private readonly rules: ScheduleRepo,
    private readonly settings: LessonsSettings,
    private readonly correction: AutoHeldCorrection,
  ) {}

  /**
   * POST /lessons/:id/cancel. By the teacher / student on a completed lesson: the auto-held
   * correction (AutoHeldCorrection; 409 not_auto_held unless the job closed it, no report since).
   * 409 stale_time when the sender saw it at another hour.
   */
  async cancel({ lessonId, body, actor, waiting }: CancelInput): Promise<string[]> {
    const lesson = await this.store.get(lessonId);
    assertSeenTime(lesson, body);
    const event = CANCEL_EVENT[body.by];
    const correcting = isAutoHeldCorrection(lesson, body);
    if (correcting) return [await this.correction.correct({ lesson, body, actor })];
    assertWholeOpen(lesson, event);
    if (body.scope === 'rule') {
      const rule = lesson.rule_id ? await this.rules.rule(lesson.rule_id) : null;
      if (!rule) throw badRequest('no_rule');
      const from = localDateOf(new Date(lesson.starts_at), rule.tz);
      return this.endRule({ rule, from, cutoff: new Date(lesson.starts_at), body, actor });
    }
    const change = cancelChange(lesson, await this.context(body));
    await this.store.commit({
      ...cancelCommit({ lesson, change, body, actorId: actor.id, waiting }),
      notice: { kind: 'lesson_cancelled', lessonId: lesson.id, actorId: actor.id },
    });
    return [lesson.id];
  }

  /**
   * POST /schedule-rules/:id/cancel: from `from` (default today in the rule's tz) on. A past
   * `from` → 400 date_in_past (it would close lessons nobody marked, issue B2). A future one
   * keeps the rule active until then, so the lessons it still owes are generated (R-SCH-07).
   */
  async cancelRule({ ruleId, body, actor }: RuleCancelInput): Promise<string[]> {
    const rule = await this.rules.rule(ruleId);
    if (!rule) throw new NotFoundException();
    if (rule.status !== 'active') throw conflict('rule_not_active');
    const today = localDateOf(new Date(), rule.tz);
    if (body.from && body.from < today) throw badRequest('date_in_past');
    const from = body.from ?? today;
    return this.endRule({ rule, from, cutoff: startOfLocalDay(from, rule.tz), body, actor });
  }

  /**
   * One transaction: cancels the rule's open lessons from `cutoff`, ends it (409 series_rule,
   * course_unattributed while another student shares one of them).
   */
  private async endRule({ rule, from, cutoff, body, actor }: EndRule): Promise<string[]> {
    refuseSeriesRule(rule);
    const open = await this.store.queries.openOfRule(rule.id, cutoff);
    const ctx = await this.context(body);
    // ponytail: the open list is read before the RPC locks the rule, so a lesson the daily job
    // generates in that gap stays scheduled. Add a recheck inside the RPC if that is ever seen.
    await this.store.commit({
      change: {
        actor: actor.id,
        end_rule: { id: rule.id, ends_on: addDays(from, -1), take: 'cancel' },
        changes: open.map((l) => cancelChange(l, ctx)),
      },
      audit: {
        entity: 'schedule_rules',
        entityId: rule.id,
        action: 'cancel',
        before: { status: rule.status, ends_on: rule.ends_on },
        after: { ends_on: addDays(from, -1), from, by: body.by, reason: body.reason, cancelled: open.map((l) => l.id) },
      },
      transition: { from: open[0]?.status ?? 'scheduled', event: CANCEL_EVENT[body.by] },
      lost: endedStandInNotices({ lost: open.filter(stillToCome(ctx.now)), actorId: actor.id }),
    });
    return open.map((l) => l.id);
  }

  private async context(body: Cancel): Promise<CancelContext> {
    return { ...body, now: new Date(), lateCancelHours: (await this.settings.read()).late_cancel_hours };
  }
}
