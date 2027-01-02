import type { WeeklyRule } from '@ab/schedule';
import { Injectable, NotFoundException } from '@nestjs/common';
import { badRequest, conflict } from '@/common/http/errors';
import { localDateOf } from '@ab/schedule';
import { refuseSeriesRule, type RuleWithLinks, ScheduleRepo } from '@/modules/teaching/scheduling';
import { TeacherFit, TeachersRepo } from '@/modules/people/teachers';
import type { LessonRow } from '@/modules/teaching/lessons/store/lesson-row';
import { LessonsSettings } from '@/modules/teaching/lessons/lessons.settings';
import { planNewRule, type RulePlan } from './rule-plan';

type PlannedMove = { old: RuleWithLinks; plan: RulePlan; teacherLink: string | null };

/** The clients name the lesson's present teacher; a request may spell the same id in capitals. */
const namesStandIn = ({ stand_in_for, teacher_id }: LessonRow, teacherId: string): boolean =>
  Boolean(stand_in_for) && teacherId.toLowerCase() === teacher_id;

/** Who stands in holds that one lesson: the series stays with its own teacher (docs/83 §5.4). */
const seriesRule = (lesson: LessonRow, old: RuleWithLinks, asked: WeeklyRule): WeeklyRule =>
  namesStandIn(lesson, asked.teacherId) ? { ...asked, teacherId: old.teacher_id } : asked;

/** Loads what a whole-rule reschedule needs and plans the replacement rule (R-SCH-07). */
@Injectable()
export class RulePlanner {
  constructor(
    private readonly rules: ScheduleRepo,
    private readonly teachers: TeachersRepo,
    private readonly settings: LessonsSettings,
    private readonly fit: TeacherFit,
  ) {}

  /**
   * 400 no_rule, 409 series_rule, 409 rule_not_active, 404 unknown teacher, 400 no_occurrences,
   * 400 date_in_past for a start before today (it would close lessons nobody marked, issue B2), and
   * 400 starts_before_lesson for a start before the tapped lesson's day: the old lessons in between
   * would stay beside the new ones (the old rule is excluded from the clash check).
   */
  async plan(lesson: LessonRow, asked: WeeklyRule): Promise<PlannedMove> {
    const old = lesson.rule_id ? await this.rules.rule(lesson.rule_id) : null;
    if (!old) throw badRequest('no_rule');
    refuseSeriesRule(old);
    if (old.status !== 'active') throw conflict('rule_not_active');
    const next = seriesRule(lesson, old, asked);
    if (next.startsOn < localDateOf(new Date(), next.tz)) throw badRequest('date_in_past');
    if (next.startsOn < localDateOf(new Date(lesson.starts_at), next.tz)) throw badRequest('starts_before_lesson');
    const teacherLink = await this.teacherLink(old, next.teacherId);
    const weeks = (await this.settings.read()).booking_horizon_weeks;
    const plan = planNewRule({ old, next, now: new Date(), weeks });
    // TODO(R-SCH-07): a start date beyond the horizon has no first lesson yet; owner to decide.
    if (plan.occurrences.length === 0) throw badRequest('no_occurrences');
    return { old, plan, teacherLink };
  }

  /** The same teacher's link, or a substitute's: 404 if unknown, 409 gender_rule for a man. */
  private async teacherLink(old: RuleWithLinks, teacherId: string): Promise<string | null> {
    if (teacherId === old.teacher_id) return old.teacher?.meeting_link ?? null;
    const teacher = await this.teachers.get(teacherId);
    if (!teacher) throw new NotFoundException();
    const studentIds = old.schedule_rule_students.map((s) => s.student_id);
    await this.fit.assertPair({ teacherId, studentIds });
    return teacher.meeting_link;
  }
}
