import type { TestFlags } from '@ab/shared';
import type { JoinRole, RoomJoinResult } from '@ab/schedule';
import { canEndLesson, endOpensAt, joinWindowConfig } from '@ab/schedule';
import { Inject, Injectable, Optional } from '@nestjs/common';
import { TestFlagReader } from '@/common/auth/test-flag';
import { ClassroomSettings } from '@/modules/teaching/classroom/classroom.settings';
import type { AuthUser } from '@/common/auth/verify-token';
import type { EngineAware } from '@/modules/teaching/classroom/engines/client-engines.types';
import type { JoinLesson } from '@/modules/teaching/classroom/classroom.repo';
import { assertNotEnded, assertTeacherWindow, rejoinLife, windowCheckFor } from './join-gate';
import { LessonRoleService } from './lesson-role.service';
import { RoomAdmission } from './room-admission';

/**
 * POST /lessons/:id/room/join. Who may enter is LessonRoleService's rule (admin, the lesson's
 * teacher, an assigned assistant, a salesperson: her trial as sales, any other lesson as
 * assistant). The window (settings.join_opens_before_min before to join_closes_after_min after)
 * binds teachers, assistants and salespeople; an admin may always enter, to supervise or to help,
 * until the lesson is ended for everyone (410 lesson_ended, admin too). Someone removed from this
 * lesson's room is refused 403 removed_from_room. A test login on a lesson whose students are all
 * test students skips the window (docs/56); its role check and lesson_ended stay. The teacher is
 * also held to the lesson window (403 outside_lesson_window, docs/72 Part 7 item 3), checked before
 * LiveKit so the refusal is the same on a server without a classroom; after the end the teacher who
 * was inside may join again while a student still is (assertTeacherWindow), with a token that
 * connects only until the classroom window closes (rejoinLife).
 */
interface JoinInput extends EngineAware {
  user: AuthUser;
  lessonId: string;
}

interface WindowCtx {
  user: AuthUser;
  lesson: JoinLesson;
  role: JoinRole;
}

/** Teacher-student contact only inside the lesson; other staff keep the classroom window. */
const lessonBound = (role: JoinRole): boolean => role === 'teacher';

interface TokenLife {
  ttlSeconds?: number;
}

@Injectable()
export class RoomJoinService {
  constructor(
    private readonly roles: LessonRoleService,
    private readonly admission: RoomAdmission,
    private readonly settings: ClassroomSettings,
    @Optional() @Inject(TestFlagReader) private readonly flags?: TestFlagReader,
  ) {}

  async join(input: JoinInput, now = new Date()): Promise<RoomJoinResult> {
    const { lesson, role } = await this.roles.resolve(input.user, input.lessonId);
    assertNotEnded(lesson, now, { may_reopen: canEndLesson(role) });
    const ctx = { user: input.user, lesson, role };
    const life = role === 'admin' ? {} : await this.assertWindow(ctx, now);
    this.admission.livekit();
    const name = await this.roles.nameOf(input.user, { role, lesson });
    const principal = { userId: input.user.id };
    const { engines } = input;
    const admit = { lessonId: lesson.id, role, name, principal, engines, ...life };
    const admitted = await this.admission.admit(admit, now);
    return { ...admitted, ...(await this.endClock(ctx, now)) };
  }

  /** Those who may end the lesson learn when the end opens, on the server's clock (rule 22). */
  private async endClock(ctx: WindowCtx, now: Date): Promise<Partial<RoomJoinResult>> {
    if (!canEndLesson(ctx.role)) return {};
    const { end_for_all_before_min: beforeMin } = await this.settings.read();
    return { end_opens_at: endOpensAt(ctx.lesson, beforeMin), server_now: now.toISOString() };
  }

  /** The window this role is held to; the teacher's token after the end is capped. */
  private async assertWindow(ctx: WindowCtx, now: Date): Promise<TokenLife> {
    const flags = await this.testFlagsOf(ctx.user, ctx.lesson.id);
    const win = joinWindowConfig(await this.settings.read());
    const who = { user_id: ctx.user.id };
    const gate = { lesson: ctx.lesson, now, win, flags, rooms: this.admission, who };
    if (lessonBound(ctx.role)) await assertTeacherWindow(gate);
    windowCheckFor(flags)(ctx.lesson, now, win);
    return lessonBound(ctx.role) ? rejoinLife(ctx.lesson, gate) : {};
  }

  /** The student half is read only for a test login (a real one never skips). */
  private async testFlagsOf(user: AuthUser, lessonId: string): Promise<TestFlags> {
    const userIsTest = user.isTest === true;
    const studentIsTest = userIsTest && ((await this.flags?.ofLesson(lessonId)) ?? false);
    return { userIsTest, studentIsTest };
  }
}
