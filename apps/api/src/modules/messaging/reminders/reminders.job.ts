import type { TemplateKey } from '@ab/shared';
import { joinWindowConfig } from '@ab/schedule';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { PushService } from '@/common/push/push.service';
import { livekitEnv, loadEnv } from '@/config/env/env';
import { NotificationPolicy } from '@/modules/messaging/notification-rules';
import { firstWebOrigin } from '@/modules/teaching/classroom/classroom.config';
import type { QueuedMessage } from './queued-row';
import { joinCandidates, sentLinks, withoutPlain, type RoomCandidate, type RoomContext } from './plan/reminders.links';
import { confirmationPush, needsConfirmation } from './plan/confirmation';
import { planReminders, type ReminderLesson } from './plan/reminders.plan';
import { RemindersRepo } from './reminders.repo';
import { lookaheadHours, reminderRules, type ReminderRules } from './plan/reminders.rules';
import { RemindersSettings, type RemindersSettingsValues } from './reminders.settings';
import { lessonVersionsApproved, ReminderTeacherLinks } from './reminders.teacher-links';
import { dueTeacherAlerts } from './reminders.teacher-alerted';
import { ToldBefore } from './told';
import { Ticker, TickerJob } from '@/common/jobs';
import { BackgroundJob } from '@/config/role/background-job';

const MINUTE = 60_000;
/** R-MSG-02: every 5 minutes. */
const EVERY_MS = 5 * MINUTE;
const FIRST_RUN_MS = 30_000;
/** How far back push_notifications is read to skip lessons already pushed (> any reminder window). */
const PUSHED_SINCE_MS = 48 * 60 * MINUTE;

export type ReminderSummary = { lessons: number; queued: number; dropped: number; pushed: number };
type Rows = readonly QueuedMessage[];
type QueueInput = { settings: RemindersSettingsValues; rules: ReminderRules; lessons: readonly ReminderLesson[]; now: Date };

/**
 * R-MSG-02 reminder scheduler (docs/12 §7): every 5 minutes, single flight. Queues the same-day
 * reminder to each guardian (template by meeting link, time in the guardian's tz) and to the
 * teacher (teacher's tz); each row only while its notification rule is on (one NotificationPolicy
 * snapshot per tick; unreadable = nothing queued or pushed), the day-before one only once
 * lesson_reminder_24h is approved; nothing while settings.auto_messages_enabled is OFF. The link is
 * chosen here per lesson (reminders.links.ts): our classroom adds one lesson_join_link per student. Drops queued reminders of lessons cancelled since, and pushes
 * lesson_needs_confirmation (R-MOB-01) once per lesson (also when OFF), only while
 * settings.lesson_confirmation_required is ON. Only queues: the sender owns the send gate.
 */
@BackgroundJob({ name: 'reminders' })
@Injectable()
export class RemindersJob extends TickerJob {
  private readonly log = new Logger(RemindersJob.name);
  protected readonly ticker = new Ticker({
    name: RemindersJob.name,
    firstMs: FIRST_RUN_MS,
    everyMs: EVERY_MS,
    run: () => this.runOnce(),
  });

  constructor(
    private readonly queries: RemindersRepo,
    private readonly settings: RemindersSettings,
    private readonly push: PushService,
    private readonly policy: NotificationPolicy,
  ) {
    super();
  }

  /** Property injection keeps the constructor at four. */
  @Inject(ReminderTeacherLinks) private readonly teacherLinks!: ReminderTeacherLinks;
  @Inject(ToldBefore) private readonly told!: ToldBefore;

  kick(): Promise<unknown> {
    return this.ticker.tick();
  }
  /** One pass. Never throws. */
  async runOnce(now = new Date()): Promise<ReminderSummary> {
    const summary: ReminderSummary = { lessons: 0, queued: 0, dropped: 0, pushed: 0 };
    try {
      const settings = await this.settings.read();
      const snap = await this.policy.snapshot();
      // Fail closed: rules unread (logged by the policy) = no reminder and no push this tick; the next retries.
      if (!snap) throw new Error('notification rules unread: nothing queued or pushed');
      const rules = reminderRules(snap);
      // reminder_lookahead_hours (≥ 25), or 48 h while a fixed day-before hour (send_at_local) is set.
      const until = new Date(now.getTime() + lookaheadHours(settings.reminder_lookahead_hours, rules) * 60 * MINUTE);
      const lessons = await this.queries.upcoming({ now, until });
      summary.lessons = lessons.length;
      // Automatic messages OFF (docs/09 cut-over: the old Apps Script still reminds): queue nothing.
      if (settings.auto_messages_enabled) summary.queued = await this.queue({ settings, rules, lessons, now });
      if (rules.confirmPush && settings.lesson_confirmation_required) summary.pushed = await this.confirmations(lessons, { now, minutesBefore: rules.minutesBefore });
    } catch (e) {
      this.log.error(`reminders run aborted: ${e instanceof Error ? e.message : String(e)}`);
    }
    summary.dropped = await this.dropCancelled(now);
    if (summary.queued + summary.dropped + summary.pushed > 0) this.log.log(`reminders: ${JSON.stringify(summary)}`);
    return summary;
  }

  /**
   * This tick's reminders, with the link each lesson's teacher mode picks, and the families' own classroom links.
   * LiveKit and the origin are read every tick. A template is looked up only when it could be used.
   */
  private async queue({ settings, rules, lessons, now }: QueueInput): Promise<number> {
    const env = loadEnv();
    const livekit = livekitEnv(env) !== null;
    const wanted: TemplateKey[] = [];
    if (rules.dayBefore) wanted.push('lesson_reminder_24h');
    if (livekit && rules.joinLink) wanted.push('lesson_join_link');
    const approved = wanted.length > 0 ? await this.queries.approved(wanted) : new Set<string>();
    const ctx: RoomContext = { auto: settings.meeting_link_auto, livekit, joinOk: approved.has('lesson_join_link'), origin: firstWebOrigin(env.WEB_ORIGIN) };
    const { minutesBefore, sameDay, dayBeforeAt, teacherMinutesBefore } = rules;
    const plan = { minutesBefore, sameDay, dayBeforeAt, teacherReminders: rules.teacher, teacherMinutesBefore, origin: ctx.origin };
    const sent = sentLinks(lessons, ctx);
    const win = joinWindowConfig(settings);
    const timing = { minutesBefore, teacherMinutesBefore, now, teacherReminders: rules.teacher };
    const teacherAlerted = await dueTeacherAlerts(this.queries, sent, timing);
    const at = { ...timing, teacherAlerted, origin: ctx.origin, win };
    const teacherLinks = rules.teacher ? await this.teacherLinks.build(sent, at) : undefined;
    const teacherVersions = await lessonVersionsApproved(this.queries, teacherLinks);
    const rows = planReminders({ ...plan, teacherVersions, lessons: sent, teacherLinks, teacherAlerted, dayBefore: approved.has('lesson_reminder_24h'), now });
    const candidates = joinCandidates(lessons, ctx, { now, minutesBefore, win });
    const due = await this.told.left({ rows, candidates });
    return this.queries.queue(await this.withLinks(due.rows, due.candidates, now));
  }

  /** A platform family's link replaces its plain reminder, unless it failed: never neither. */
  private async withLinks(rows: Rows, links: readonly RoomCandidate[], now: Date): Promise<Rows> {
    try {
      const linked = await this.queries.roomLinks(links, now);
      return [...withoutPlain(rows, linked.standing), ...linked.rows];
    } catch (e) {
      this.log.warn(`family classroom links failed: ${e instanceof Error ? e.message : String(e)}`);
      return [...rows];
    }
  }

  /** Cleanup on its own: a failure here never keeps reminders from being queued. */
  private async dropCancelled(now: Date): Promise<number> {
    try {
      return await this.queries.dropCancelled(now);
    } catch (e) {
      this.log.warn(`dropping cancelled reminders failed: ${e instanceof Error ? e.message : String(e)}`);
      return 0;
    }
  }

  private async confirmations(lessons: readonly ReminderLesson[], at: { now: Date; minutesBefore: number }): Promise<number> {
    const due = needsConfirmation(lessons, at);
    if (due.length === 0) return 0;
    const since = new Date(at.now.getTime() - PUSHED_SINCE_MS);
    const done = await this.queries.pushedSubjects('lesson_needs_confirmation', since);
    const fresh = due.filter((l) => !done.has(l.id));
    for (const lesson of fresh) await this.push.notifyAdmins('lesson_needs_confirmation', confirmationPush(lesson));
    return fresh.length;
  }
}
