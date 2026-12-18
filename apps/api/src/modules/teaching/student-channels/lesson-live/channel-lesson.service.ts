import { joinWindowConfig } from '@ab/schedule';
import type { ChannelLessonWindow, ChannelRunningLesson, TeacherRunningLessons } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { TeachersRepo } from '@/modules/people/teachers';
import {
  ClassroomSettings,
  familyWho,
  linkStudentOf,
  type RoomPerson,
  studentMayRejoin,
  teacherMayRejoin,
} from '@/modules/teaching/classroom';
import { ChannelAccess } from '@/modules/teaching/student-channels/channel-access';
import { firstRunning, keptRoomOf, teacherRunning, windowView } from './channel-lesson.mapper';
import { ChannelLessonRepo } from './channel-lesson.repo';
import type { BackTest, InsideTest, StudentLessons } from './channel-lesson.types';

interface Asked {
  user: AuthUser;
  studentId: string;
}

interface Viewer {
  q: StudentLessons;
  mine: InsideTest;
  back: BackTest;
}
type MayRejoin = typeof teacherMayRejoin;

/**
 * A chat's lesson state (docs/72 Part 7 items 3, 4), behind the chat's own access check: the
 * teacher of the student (their own lessons with the student) or the student's family (every
 * teacher's). The server's clock decides; every answer carries server_now.
 */
@Injectable()
export class ChannelLessonService {
  constructor(
    @Inject(ChannelAccess) private readonly access: ChannelAccess,
    @Inject(ChannelLessonRepo) private readonly repo: ChannelLessonRepo,
    @Inject(TeachersRepo) private readonly teachers: TeachersRepo,
    @Inject(ClassroomSettings) private readonly settings: ClassroomSettings,
  ) {}

  async teacherWindow(a: Asked, now = new Date()): Promise<ChannelLessonWindow> {
    return this.window(await this.teacherLessons(a), now);
  }

  async portalWindow(a: Asked, now = new Date()): Promise<ChannelLessonWindow> {
    return this.window(await this.familyLessons(a), now);
  }

  /** inside: this teacher's own login is in the room; back after the end as the classroom lets. */
  async teacherRunning(a: Asked, now = new Date()): Promise<ChannelRunningLesson> {
    const q = await this.teacherLessons(a);
    const mine: InsideTest = (p) => p.user_id === a.user.id;
    const back = await this.backOf(teacherMayRejoin, { user_id: a.user.id });
    return this.running({ q, mine, back }, now);
  }

  /** inside: someone came in by a link of this student (the family app, their link, a sent one). */
  async portalRunning(a: Asked, now = new Date()): Promise<ChannelRunningLesson> {
    const q = await this.familyLessons(a);
    const mine: InsideTest = (p) => linkStudentOf(p.link) === a.studentId;
    const who = familyWho({ profileId: a.user.id, studentId: a.studentId });
    const back = await this.backOf(studentMayRejoin, who);
    return this.running({ q, mine, back }, now);
  }

  /** Every running lesson of this teacher, one row per student: the chat list pill and top bar. */
  async teacherRunningAll(user: AuthUser, now = new Date()): Promise<TeacherRunningLessons> {
    const teacherId = await this.teacherIdOf(user);
    const lessons = await this.repo.liveOfTeacher(teacherId, now);
    const mine: InsideTest = (p) => p.user_id === user.id;
    const back = await this.backOf(teacherMayRejoin, { user_id: user.id });
    return { items: teacherRunning(lessons, { now, mine, back }), server_now: now.toISOString() };
  }

  private async window(q: StudentLessons, now: Date): Promise<ChannelLessonWindow> {
    const lessons = await this.repo.windowLessons(q, now);
    return { next: windowView(lessons, now), server_now: now.toISOString() };
  }

  private async running(v: Viewer, now: Date): Promise<ChannelRunningLesson> {
    const lessons = await this.repo.liveOfStudent(v.q, now);
    const at = { now, mine: v.mine, back: v.back };
    return { running: firstRunning(lessons, at), server_now: now.toISOString() };
  }

  /** The classroom's rejoin rule for this viewer, up to the academy's window close. */
  private async backOf(may: MayRejoin, who: RoomPerson): Promise<BackTest> {
    const win = joinWindowConfig(await this.settings.read());
    return (lesson, now) => may(keptRoomOf(lesson), { now, win, who });
  }

  /** 404 student_not_found unless the student is one of this teacher's (ChannelAccess.teacher). */
  private async teacherLessons(a: Asked): Promise<StudentLessons> {
    await this.access.teacher(a.user, a.studentId);
    return { studentId: a.studentId, teacherId: await this.teacherIdOf(a.user) };
  }

  /** 404 for another family's student, 403 family_chat_off (ChannelAccess.family). */
  private async familyLessons(a: Asked): Promise<StudentLessons> {
    await this.access.family(a.user, a.studentId);
    return { studentId: a.studentId, teacherId: null };
  }

  private async teacherIdOf(user: AuthUser): Promise<string> {
    const id = await this.teachers.idByProfile(user.id);
    if (!id) throw notFound('teacher_not_linked');
    return id;
  }
}
