import type { ChannelLessonWindow, ChannelRunningLesson, TeacherRunningLessons } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { TeachersRepo } from '@/modules/people/teachers';
import { ChannelAccess } from '@/modules/teaching/student-channels/channel-access';
import { firstRunning, teacherRunning, windowView } from './channel-lesson.mapper';
import { ChannelLessonRepo } from './channel-lesson.repo';
import type { InsideTest, StudentLessons } from './channel-lesson.types';

interface Asked {
  user: AuthUser;
  studentId: string;
}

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
  ) {}

  async teacherWindow(a: Asked, now = new Date()): Promise<ChannelLessonWindow> {
    return this.window(await this.teacherLessons(a), now);
  }

  async portalWindow(a: Asked, now = new Date()): Promise<ChannelLessonWindow> {
    return this.window(await this.familyLessons(a), now);
  }

  /** inside: this teacher's own login is in the room. */
  async teacherRunning(a: Asked, now = new Date()): Promise<ChannelRunningLesson> {
    const mine: InsideTest = (p) => p.user_id === a.user.id;
    return this.running({ q: await this.teacherLessons(a), mine }, now);
  }

  /** inside: someone came in by this student's link (the family app, the student's link). */
  async portalRunning(a: Asked, now = new Date()): Promise<ChannelRunningLesson> {
    const mine: InsideTest = (p) => p.link?.student_id === a.studentId;
    return this.running({ q: await this.familyLessons(a), mine }, now);
  }

  /** Every running lesson of this teacher, one row per student: the chat list pill and top bar. */
  async teacherRunningAll(user: AuthUser, now = new Date()): Promise<TeacherRunningLessons> {
    const teacherId = await this.teacherIdOf(user);
    const lessons = await this.repo.liveOfTeacher(teacherId, now);
    const mine: InsideTest = (p) => p.user_id === user.id;
    return { items: teacherRunning(lessons, { now, mine }), server_now: now.toISOString() };
  }

  private async window(q: StudentLessons, now: Date): Promise<ChannelLessonWindow> {
    const lessons = await this.repo.windowLessons(q, now);
    return { next: windowView(lessons, now), server_now: now.toISOString() };
  }

  private async running(v: { q: StudentLessons; mine: InsideTest }, now: Date) {
    const lessons = await this.repo.liveOfStudent(v.q, now);
    return { running: firstRunning(lessons, { now, mine: v.mine }), server_now: now.toISOString() };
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
