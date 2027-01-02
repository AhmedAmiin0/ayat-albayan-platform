import type { PlacePackage, PlacePreview, PlacedStudentView } from '@ab/schedule';
import { localDateIn } from '@ab/time';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { NotificationPolicy } from '@/modules/messaging/notification-rules';
import { PlaceFactsRepo } from './lesson-places.facts.repo';
import { LessonPlaceGuard } from './lesson-places.guard';
import { mayRepeat, perScope } from './lesson-places.plan';
import { LessonPlacesRepo } from './lesson-places.repo';
import type { PlaceLesson, PreviewInput, TargetLesson } from './lesson-places.types';

/** A student who leaves books nothing, sees nothing new and is told nothing. */
const LEAVING = {
  package: null,
  has_files: { one: false, remaining: false },
  family_told: false,
};

/** What the form shows before it is saved (R-SCH-13). Nothing is written. */
@Injectable()
export class LessonPlacePreviews {
  constructor(
    private readonly repo: LessonPlacesRepo,
    private readonly facts: PlaceFactsRepo,
    private readonly guard: LessonPlaceGuard,
    private readonly policy: NotificationPolicy,
  ) {}

  async students(lessonId: string, user: AuthUser): Promise<{ students: PlacedStudentView[] }> {
    await this.guard.lesson(lessonId, user);
    return { students: await this.repo.students(lessonId) };
  }

  async preview({ lessonId, query, user }: PreviewInput): Promise<PlacePreview> {
    const { studentId, action } = query;
    await this.guard.student(studentId, user);
    const lesson = await this.guard.lesson(lessonId, user);
    const ask = { lessonId, studentId, action, scope: 'remaining' as const };
    const targets = mayRepeat(lesson, query) ? await this.repo.targets(ask) : null;
    const covered = { remaining: targets?.length ?? null, owner: lesson.owner_id === studentId };
    if (action === 'remove') return { ...covered, ...LEAVING };
    return { ...covered, ...(await this.joining(studentId, lesson, targets ?? [])) };
  }

  private async joining(studentId: string, lesson: PlaceLesson, targets: readonly TargetLesson[]) {
    const [held, hasFiles, told] = await Promise.all([
      this.packageOf(studentId, lesson, targets),
      this.files(lesson, targets),
      this.policy.isOn('booking_confirmation'),
    ]);
    return { package: held, has_files: hasFiles, family_told: told };
  }

  private async packageOf(
    studentId: string,
    lesson: PlaceLesson,
    targets: readonly TargetLesson[],
  ): Promise<PlacePackage | null> {
    const held = await this.facts.packageOf(studentId);
    if (!held) return null;
    const tz = await this.facts.tzOf(studentId);
    const booked = await this.facts.booked(studentId, { day: held.starts_on, tz });
    return {
      ...held,
      booked: perScope(lesson, targets, (picked) => booked.filter((l) => !picked.has(l.id)).length),
      early: localDateIn(new Date(lesson.starts_at), tz) < held.starts_on,
    };
  }

  private async files(lesson: PlaceLesson, targets: readonly TargetLesson[]) {
    const ids = [lesson.id, ...targets.map((t) => t.lesson_id)];
    const withFiles = await this.facts.withFiles([...new Set(ids)]);
    return perScope(lesson, targets, (picked) => withFiles.some((id) => picked.has(id)));
  }
}
