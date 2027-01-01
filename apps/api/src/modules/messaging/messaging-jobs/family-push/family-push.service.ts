import { Inject, Injectable } from '@nestjs/common';
import { PushService, type PushTarget } from '@/common/push/push.service';
import { PushedBefore, type DuePush } from '@/modules/messaging/messaging-jobs/pushed-before';
import { REPORT_LOOKBACK_MIN, FamilyPushRepo } from './family-push.repo';
import {
  keepLogins,
  lessonStartingPushes,
  type FamilyLesson,
  reportSentPushes,
  unnotified,
  windowJustOpened,
} from './family-push.plan';

export interface FamilyPushSummary {
  /** Lessons whose join window just opened. */
  lessons: number;
  /** Reports sent to the family in the lookback. */
  reports: number;
  /** Push targets handed to PushService: only logins with no row yet (its dedup key). */
  targets: number;
}

const MIN_MS = 60_000;

/**
 * One sweep of the family app's pushes (docs/50 §5 item 6): lesson_starting for each lesson whose
 * join window just opened (settings.join_opens_before_min, joinWindow), report_sent for each report
 * stamped sent (lesson_reports.sent_at, after the report_ready message went out; every send path
 * stamps it there). PushService applies each kind's rule (off: nothing; push off: the bell row),
 * the readers (a child: no money) and the dedup key `{kind}:{lesson|report}:{profile}` (rule 8).
 */
@Injectable()
export class FamilyPushService {
  constructor(
    @Inject(FamilyPushRepo) private readonly repo: FamilyPushRepo,
    @Inject(PushService) private readonly push: PushService,
    @Inject(PushedBefore) private readonly before: PushedBefore,
  ) {}

  async runOnce(now: Date): Promise<FamilyPushSummary> {
    const win = await this.repo.window();
    const near = await this.repo.lessonsNearStart(now, win);
    const opened = near.filter((l) => windowJustOpened(l, now, win));
    const since = new Date(now.getTime() - REPORT_LOOKBACK_MIN * MIN_MS);
    const reports = await this.repo.reportsSentSince(since);
    const planned: PushTarget[] = [
      ...(await this.starting(opened)),
      ...reports.flatMap(reportSentPushes),
    ];
    const targets = unnotified(planned, await this.told(planned, since));
    for (const target of targets) await this.push.notifyProfiles(target);
    return { lessons: opened.length, reports: reports.length, targets: targets.length };
  }

  /** Without who heard it for the lesson a stand-in's took the place of (docs/83-hr.md §5.7). */
  private async starting(opened: readonly FamilyLesson[]): Promise<PushTarget[]> {
    const due: DuePush[] = opened.flatMap((lesson) =>
      lessonStartingPushes(lesson).map((target) => ({ lessonId: lesson.id, target })),
    );
    const heard = await this.before.heard(due).catch(() => () => false);
    return due.flatMap((one) => keepLogins(one.target, (id) => !heard(one, id)));
  }

  /** A failed read skips nothing: PushService's dedup key still stops a second push. */
  private told(planned: readonly PushTarget[], since: Date): Promise<ReadonlySet<string>> {
    const profileIds = planned.flatMap((t) => t.profileIds);
    return this.repo.notified({ profileIds, since }).catch(() => new Set<string>());
  }
}
