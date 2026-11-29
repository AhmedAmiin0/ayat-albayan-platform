import { Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { LessonStore } from '@/modules/teaching/lessons/store/lesson-store';
import { assertConfirmed, assertTeacherMayCancel } from './teacher-lesson.rules';
import { TeacherLessonDeps } from './teacher-lesson.deps';

interface TeacherCancel {
  lessonId: string;
  reason: string;
  actor: AuthUser;
}

/** docs/46 C3, C4: cancel one open lesson before start as cancelled_by_teacher. */
@Injectable()
export class TeacherLessonService {
  constructor(
    @Inject(LessonStore) private readonly store: LessonStore,
    @Inject(TeacherLessonDeps) private readonly deps: TeacherLessonDeps,
  ) {}

  async cancel({ lessonId, reason, actor }: TeacherCancel, now = new Date()): Promise<string> {
    const lesson = await this.store.get(lessonId);
    await this.deps.access.assertCanTouch(actor, lesson);
    assertTeacherMayCancel(lesson, now);
    const body = { by: 'teacher', scope: 'one', reason } as const;
    await this.deps.cancels.cancel({ lessonId, body, actor });
    await this.deps.push.notify(lesson, reason);
    return lesson.id;
  }

  async confirm(lessonId: string, actor: AuthUser): Promise<string> {
    const teacherId = await this.deps.access.teacherId(actor);
    assertConfirmed(await this.deps.confirms.confirm({ lessonId, teacherId, actorId: actor.id }));
    return lessonId;
  }
}
