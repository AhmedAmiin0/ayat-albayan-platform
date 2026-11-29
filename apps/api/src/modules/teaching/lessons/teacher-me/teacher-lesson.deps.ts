import { Inject, Injectable } from '@nestjs/common';
import { LessonAccess } from '@/modules/teaching/lessons/store/lesson-access';
import { LessonCancelService } from '@/modules/teaching/lessons/status/lesson-cancel.service';
import { TeacherCancelPush } from './teacher-cancel.push';
import { TeacherConfirmRepo } from './teacher-confirm.repo';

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
