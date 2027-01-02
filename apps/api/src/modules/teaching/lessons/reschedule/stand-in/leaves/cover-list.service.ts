import { isOpenLesson, type LessonView } from '@ab/schedule';
import type { CoverList } from '@ab/shared';
import { Injectable, NotFoundException } from '@nestjs/common';
import {
  type AskedLesson,
  AskedLessonsRepo,
  standInRow,
} from '@/modules/teaching/lessons/reschedule/stand-in/asked';
import { StandInCandidates } from '@/modules/teaching/lessons/reschedule/stand-in/teachers';
import { LessonViews } from '@/modules/teaching/lessons/store/lesson-views';
import { coverRow, hasStarted } from './cover-row.mapper';
import { LeavesRepo } from './leaves.repo';

const byStart = (a: AskedLesson, b: AskedLesson): number =>
  a.starts_at.getTime() - b.starts_at.getTime() || a.id.localeCompare(b.id);

/** GET /lessons/in-leave/:timeOffId: a leave's open lessons, with a proposal for those to come. */
@Injectable()
export class CoverLists {
  constructor(
    private readonly leaves: LeavesRepo,
    private readonly lessons: AskedLessonsRepo,
    private readonly views: LessonViews,
    private readonly candidates: StandInCandidates,
  ) {}

  async of(timeOffId: string, now = new Date()): Promise<CoverList> {
    const lessons = await this.open(timeOffId);
    const toCome = lessons.filter((lesson) => !hasStarted(lesson, now));
    const [views, proposals] = await Promise.all([
      this.viewsOf(lessons),
      this.candidates.propose(toCome.map(standInRow)),
    ]);
    const rows = lessons.flatMap((lesson) => {
      const view = views.get(lesson.id);
      const proposed = proposals.get(lesson.id) ?? null;
      return view ? [coverRow(lesson, { view, proposed, now })] : [];
    });
    const next = lessons[0]?.starts_at.toISOString() ?? null;
    return { server_now: now.toISOString(), left: rows.length, next, rows };
  }

  /** The next lesson first; a lesson somebody decided between the two reads is left out. */
  private async open(timeOffId: string): Promise<AskedLesson[]> {
    const [leave] = await this.leaves.open(timeOffId);
    if (!leave && !(await this.leaves.exists(timeOffId))) throw new NotFoundException();
    const lessons = await this.lessons.byIds(leave?.lesson_ids ?? []);
    return lessons.filter((lesson) => isOpenLesson(lesson.status)).sort(byStart);
  }

  /** By window and teacher, not by ids: a long leave has more ids than a URL takes. */
  private async viewsOf(lessons: readonly AskedLesson[]): Promise<Map<string, LessonView>> {
    const [first, last] = [lessons[0], lessons.at(-1)];
    if (!first || !last) return new Map();
    const span = { from: first.starts_at, to: new Date(last.starts_at.getTime() + 1) };
    const views = await this.views.window({ ...span, teacherId: first.teacher_id }, 'admin');
    return new Map(views.map((view) => [view.id, view] as const));
  }
}
