import type { CourseChangeCheck, CourseChangeResult } from '@ab/shared';
import { usesPlatform, type Conflict, type CourseChangeRequest } from '@ab/schedule';
import { HttpStatus, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { toldOf } from './notices/course-change.notice-plan';
import { leadFirst } from './course-change.lead';
import { changePayload } from './course-change.payload';
import type { RouteOwner as ChangeRole } from '@ab/catalog';
import type { Loaded, Planned } from './course-change.planner';
import { CourseChangeRepo, type ChangeRule, type CourseSub } from './course-change.repo';
import { CourseChangeDeps } from './course-change.writer';
import { SalesBookingScope } from '@/modules/teaching/booking/sales/booking/sales-booking.ownership';
import { assertOwnStudents } from '@/modules/teaching/booking/sales/booking/sales-booking.scope';
import { isSales } from '@/common/auth/roles';
import { httpError } from '@/common/http/errors';

/** anyStudent: a key skips «her own students» (the profile's routes; sales.renew_any, docs/16 row 38). */
export interface ChangeActor { user: AuthUser; role: ChangeRole; anyStudent?: boolean }
/** Absent means the course's teacher. */
export type CourseMove = CourseChangeRequest & { teacherId?: string };

/** R-ASST-01/04: one transaction; assistants never over a clash; admin overrides with a reason. */
@Injectable()
export class CourseChange {
  constructor(
    private readonly queries: CourseChangeRepo,
    private readonly scope: SalesBookingScope,
    private readonly deps: CourseChangeDeps,
  ) {}

  /** POST …/course/change/check: the clashes over the whole remaining course, nothing written. */
  async check(req: CourseMove, actor: ChangeActor): Promise<CourseChangeCheck> {
    const sub = await this.owned(req.subscriptionId, actor);
    const planned = await this.planned(req, actor, sub);
    const { remaining, endsOn } = planned.plan;
    return { conflicts: await this.conflicts(planned, req.teacherId), remaining, endsOn };
  }

  /**
   * POST …/course/change: 201 CourseChangeResult (a retry with the same clientRequestId returns the
   * first change); 404 subscription_not_found / course_not_found, 403 not_your_student /
   * override_not_allowed, 409 course_finished / custom_count_admin / course_exists / course_changed /
   * gender_rule / conflict (the assistant always, the admin without override.reason), 400
   * date_in_past / starts_at_mismatch / starts_before_subscription / no_change /
   * days_count_mismatch / no_occurrences / trial_not_course.
   */
  async change(
    req: CourseMove & { clientRequestId: string },
    actor: ChangeActor,
  ): Promise<CourseChangeResult> {
    const sub = await this.owned(req.subscriptionId, actor);
    const replay = await this.deps.writer.replay(req.clientRequestId, sub.id);
    if (replay) return replay;
    const planned = await this.planned(req, actor, sub);
    const conflicts = await this.conflicts(planned, req.teacherId);
    if (conflicts.length > 0 && (isSales(actor) || !req.override)) {
      throw httpError(HttpStatus.CONFLICT, 'conflict', { conflicts });
    }
    const change = changePayload({
      req,
      actor: { id: actor.user.id, role: actor.role },
      subscriptionId: sub.id,
      active: planned.active,
      moved: planned.moved,
      plan: planned.plan,
      conflicts,
      ...(await this.messaging(planned.active, req.teacherId)),
      counted: planned.counted,
    });
    const payload = { ...change, ...this.deps.planner.moving(planned) };
    const told = toldOf({ planned, payload, actorId: actor.user.id, teacherId: req.teacherId });
    const committed = () => this.deps.planner.moved(planned, actor.user.id);
    return this.deps.writer.apply({ payload, subscriptionId: sub.id, told, committed });
  }

  /** 404 subscription_not_found, then ownsStudent. Public: the profile's GET reads through it. */
  async owned(subscriptionId: string, actor: ChangeActor): Promise<CourseSub> {
    const sub = await this.queries.subscription(subscriptionId);
    await this.ownsStudent(sub.student_id, actor);
    return sub;
  }

  /** The assistant: 403 not_your_student unless hers, only while SalesOwnershipRule enforces it. */
  async ownsStudent(studentId: string, actor: ChangeActor): Promise<void> {
    const scoped = isSales(actor) && actor.anyStudent !== true;
    assertOwnStudents([studentId], scoped ? await this.scope.of(actor.user) : null);
  }

  /** 409 gender_rule for a man who would teach this girl anew (R-OPEN). */
  assertTeacher(teacherId: string, studentId: string): Promise<void> {
    return this.deps.fit.assertPair({ teacherId, studentIds: [studentId] });
  }

  /** The same for every teacher of a course at once. */
  assertTeachers(teacherIds: readonly string[], studentId: string): Promise<void> {
    return this.deps.fit.assertPairs({ teacherIds, studentIds: [studentId] });
  }

  /** How the teachers of a girl are listed; null for every other student. */
  girlList(studentId: string) {
    return this.deps.fit.listFor(studentId);
  }

  private async planned(req: CourseMove, actor: ChangeActor, sub: CourseSub): Promise<Planned> {
    const loaded = await this.load(sub);
    // Asked also when nobody named a teacher: he may have left her while his rule is still active.
    const teacherId = req.teacherId ?? loaded.active[0]?.teacher_id;
    if (teacherId) await this.assertTeacher(teacherId, sub.student_id);
    return this.deps.planner.planned(req, actor.role, loaded);
  }

  /**
   * The course's rules (course_rules_of); 400 trial_not_course, 404 course_not_found, 409 course_finished
   * (no active rule) / course_unattributed.
   */
  private async load(sub: CourseSub): Promise<Loaded> {
    if (sub.package === 'trial') throw httpError(HttpStatus.BAD_REQUEST, 'trial_not_course');
    const all = await this.queries.rules(sub.id);
    if (all.length === 0) throw httpError(HttpStatus.NOT_FOUND, 'course_not_found');
    const active = all.filter((r) => r.status === 'active');
    if (active.length === 0) throw httpError(HttpStatus.CONFLICT, 'course_finished');
    // A running rule without subscription_id it cannot own (a group, or one into the next package).
    if (active.some((r) => r.course?.clean === false))
      throw httpError(HttpStatus.CONFLICT, 'course_unattributed');
    return { sub, active: leadFirst(active), all };
  }

  /** Every new lesson against the (new) teacher's and the student's time; moved lessons, old rules out. */
  private conflicts(p: Planned, teacherId: string | undefined): Promise<Conflict[]> {
    return this.deps.checker.check({
      teacherId: teacherId ?? p.active[0]?.teacher_id ?? '',
      studentIds: [p.sub.student_id],
      proposed: p.plan.plans.flatMap((x) => x.occurrences),
      excludeIds: p.moved.map((m) => m.id),
      excludeRuleIds: p.active.map((r) => r.id),
    });
  }

  /** The confirmation's link and contacts: the (new) teacher's link and mode, the guardians. */
  private async messaging(active: readonly ChangeRule[], newTeacher: string | undefined) {
    const [head] = active;
    const teacher = newTeacher ?? head?.teacher_id;
    const teacherLink = teacher ? await this.queries.teacherLink(teacher) : null;
    const mode = teacher ? await this.queries.teacherMode(teacher) : null;
    const auto = usesPlatform(mode, (await this.deps.planner.settings.read()).meeting_link_auto);
    const contacts = await this.queries.contacts(head ? head.schedule_rule_students.map((s) => s.student_id) : []);
    return { link: { teacherLink, auto }, contacts };
  }
}
