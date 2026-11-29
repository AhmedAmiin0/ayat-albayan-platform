import type { TeacherChannelRow } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { TeachersRepo } from '@/modules/people/teachers';
import { ChannelPeopleRepo } from './channel-people.repo';
import { toTeacherRows, UNREAD_COUNT_ROLES } from './channel.mapper';
import { ChannelRepo } from './channel.repo';

/** GET /teachers/me/channels: the teacher's current students, newest activity first. */
@Injectable()
export class TeacherChannelList {
  constructor(
    private readonly teachers: TeachersRepo,
    private readonly queries: ChannelRepo,
    private readonly people: ChannelPeopleRepo,
  ) {}

  async list(user: AuthUser): Promise<TeacherChannelRow[]> {
    const teacherId = await this.teachers.idByProfile(user.id);
    if (!teacherId) throw notFound('teacher_not_linked');
    const ids = await this.queries.teacherStudentIds(teacherId);
    const counts = { profileId: user.id, studentIds: ids, countRoles: UNREAD_COUNT_ROLES };
    const [students, summaries] = await Promise.all([
      this.people.students(ids),
      this.queries.summaries(counts),
    ]);
    return toTeacherRows(students, summaries);
  }
}
