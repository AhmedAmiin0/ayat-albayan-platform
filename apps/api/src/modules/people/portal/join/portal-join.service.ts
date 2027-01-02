import { joinWindowConfig } from '@ab/schedule';
import { portalJoinTargetSchema, type PortalJoinTarget } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { notFound } from '@/common/http/errors';
import { asResponse } from '@/common/http/returns';
import { externalLink } from '@/modules/people/portal/lessons/portal-lessons.mapper';
import { PortalLessonsRepo } from '@/modules/people/portal/lessons/portal-lessons.repo';
import { PortalScopes } from '@/modules/people/portal/scope/portal-scope';
import { familyWho, StudentLinkService, studentBack } from '@/modules/teaching/classroom';
import { familyTarget, type FamilyTarget, type FamilyWay } from '@/modules/teaching/lesson-links';
import { PortalJoinRepo } from './portal-join.repo';
import type { PortalJoinCall, PortalJoinRow } from './portal-join.types';

interface UrlInput {
  call: PortalJoinCall;
  found: PortalJoinRow;
  target: FamilyTarget;
  now: Date;
}

type UrlOf = (input: UrlInput) => Promise<string | null>;

/**
 * The family's way into one lesson from a join link (docs/71 Part 3): the lesson is looked up among
 * all the login's students at once, so another family's lesson is the same 404 as an unknown id.
 */
@Injectable()
export class PortalJoinService {
  private readonly urls: Record<FamilyWay, UrlOf> = {
    classroom: (input) => this.classroomUrl(input),
    link: ({ target }) => Promise.resolve(target.link),
    none: () => Promise.resolve(null),
  };

  constructor(
    @Inject(PortalScopes) private readonly scopes: PortalScopes,
    @Inject(PortalJoinRepo) private readonly repo: PortalJoinRepo,
    @Inject(PortalLessonsRepo) private readonly lessons: PortalLessonsRepo,
    @Inject(StudentLinkService) private readonly rooms: StudentLinkService,
  ) {}

  async target(call: PortalJoinCall, now = new Date()): Promise<PortalJoinTarget> {
    const { students } = await this.scopes.of(call.user);
    const ids = students.map((s) => s.id);
    const found = await this.repo.oneOfAny({ studentIds: ids, lessonId: call.lessonId });
    const student = students.find((s) => s.id === found?.studentId);
    if (!found || !student) throw notFound('lesson_not_found');
    const target = await this.decide(found, now, call.user.id);
    const { lesson } = found;
    const open = target.state === 'open';
    return asResponse(portalJoinTargetSchema, {
      lesson_id: lesson.id,
      student_id: student.id,
      tz: student.tz,
      starts_at: lesson.starts_at,
      ends_at: lesson.ends_at,
      opens_at: target.opens_at,
      state: target.state,
      url: open ? await this.urls[target.way]({ call, found, target, now }) : null,
      server_now: now.toISOString(),
    });
  }

  private async decide(found: PortalJoinRow, now: Date, profileId: string): Promise<FamilyTarget> {
    const { lesson, studentId } = found;
    const [values, override] = await Promise.all([
      this.lessons.readSettings(),
      this.lessons.override(studentId),
    ]);
    const win = joinWindowConfig(values);
    const who = familyWho({ profileId, studentId });
    const ctx = {
      academy: values,
      inApp: values.family_meetings_in_app,
      classroom: this.rooms.classroomReady(),
      back: await studentBack({ lesson, now, win, rooms: this.repo, who }),
      now,
    };
    const link = externalLink(lesson, override);
    const mode = lesson.teacher?.meeting_mode ?? null;
    const pkg = lesson.rule?.package ?? null;
    return familyTarget({ ...lesson, meeting_link: link, meeting_mode: mode, package: pkg }, ctx);
  }

  /**
   * The signed family link of our classroom (docs/50 §7), only asked for while open. Its refusals
   * (a room already ended, the join rate limit, no LiveKit) must not turn a running lesson into
   * «not found», and never hand out the Meet link: a platform lesson goes by the classroom only.
   */
  private classroomUrl(input: UrlInput): Promise<string | null> {
    return this.signRoom(input).catch(() => null);
  }

  private async signRoom({ call, found, now }: UrlInput): Promise<string> {
    const room = {
      lessonId: found.lesson.id,
      studentId: found.studentId,
      profileId: call.user.id,
      userIsTest: call.user.isTest === true,
    };
    return (await this.rooms.portalRoomLink(room, now)).url;
  }
}
