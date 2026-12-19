import { Inject, Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { LessonAccess } from '@/modules/teaching/lessons/store/lesson-access';
import { LessonStore } from '@/modules/teaching/lessons/store/lesson-store';
import { LessonCancelService } from '@/modules/teaching/lessons/status/lesson-cancel.service';
import { TeacherCancelPush } from './teacher-cancel.push';
import { TeacherConfirmRepo } from './teacher-confirm.repo';
import { assertConfirmed, assertNotMoved, assertTeacherMayCancel } from './teacher-lesson.rules';

interface TeacherCancel {
  lessonId: string;
  reason: string;
  actor: AuthUser;
}

/** Bundles the four collaborators (constructor cap, docs/32 D1). */
@Injectable()
export class TeacherLessonDeps {
  constructor(
    @Inject(LessonAccess) readonly access: LessonAccess,
    @Inject(LessonCancelService) readonly cancels: LessonCancelService,
    @Inject(TeacherConfirmRepo) readonly confirms: TeacherConfirmRepo,
    @Inject(TeacherCancelPush) readonly push: TeacherCancelPush,
  ) {}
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

  /** `expectedStartsAt`: the time the push asked about; the lesson is read only then. */
  async confirm(lessonId: string, actor: AuthUser, expectedStartsAt?: string): Promise<string> {
    const teacherId = await this.deps.access.teacherId(actor);
    if (expectedStartsAt) await this.assertSameStart(lessonId, actor, expectedStartsAt);
    assertConfirmed(await this.deps.confirms.confirm({ lessonId, teacherId, actorId: actor.id }));
    return lessonId;
  }

  /** Her own lesson only, so another's answers 403 as the confirm itself would. */
  private async assertSameStart(lessonId: string, actor: AuthUser, at: string): Promise<void> {
    const lesson = await this.store.get(lessonId);
    await this.deps.access.assertCanTouch(actor, lesson);
    assertNotMoved(lesson.starts_at, at);
  }
}
