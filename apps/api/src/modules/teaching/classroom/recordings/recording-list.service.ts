import type { LessonRecordingView } from '@ab/schedule';
import { ForbiddenException, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { LessonRoleService } from '@/modules/teaching/classroom/join/lesson-role.service';
import { lessonTarget } from './recording-target';
import { RecordingViews } from './recording-views';

/** GET /lessons/:id/recordings: the admin and the lesson's own teacher. */
@Injectable()
export class RecordingListService {
  constructor(
    private readonly roles: LessonRoleService,
    private readonly views: RecordingViews,
  ) {}

  async list(input: { user: AuthUser; lessonId: string }): Promise<LessonRecordingView[]> {
    const { lesson, role } = await this.roles.resolve(input.user, input.lessonId);
    if (role !== 'admin' && role !== 'teacher') throw new ForbiddenException();
    return this.views.of(lessonTarget(lesson.id));
  }
}
