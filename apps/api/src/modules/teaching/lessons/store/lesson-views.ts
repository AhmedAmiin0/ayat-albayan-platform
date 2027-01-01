import type { LessonStatus } from '@ab/catalog';
import { CORRECT_TO, lessonViewListSchema, type LessonView } from '@ab/schedule';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Role } from '@/common/auth/verify-token';
import { UnpaidFlags } from '@/modules/finance/subscriptions/alerts/unpaid-flags.service';
import type { PageQuery } from '@/common/http/http';
import { asResponse } from '@/common/http/returns';
import { lessonForTeacher } from './lesson-for-teacher';
import type { LessonRow } from './lesson-row';
import { toLessonView } from '@/modules/teaching/lessons/lessons.mapper';
import { LessonsRepo, type LessonWindow } from '@/modules/teaching/lessons/lessons.repo';
import { flaggedOn, markUnpaid, upcomingStudentIds } from '@/modules/teaching/lessons/status/unpaid-mark';
import { withRoom } from '@/modules/teaching/lessons/live-room/lesson-room-states';
import { LessonViewExtras } from './lesson-view-extras';
import type { Page } from '@ab/core';

/** The statuses the job writes or a correction may land on (LessonView.auto_held). */
const SETTLED: readonly LessonStatus[] = CORRECT_TO;

const withAutoHeld = (view: LessonView, held: ReadonlySet<string>): LessonView =>
  held.has(view.id) ? { ...view, auto_held: true } : view;

const withPhoto = (view: LessonView, photos: ReadonlyMap<string, string>): LessonView =>
  photos.size ? { ...view, teacher: { ...view.teacher, avatar_url: photos.get(view.teacher.id) ?? null } } : view;

/**
 * Loads lesson rows + their lesson numbers and maps them to LessonView for a role. Students on an
 * upcoming lesson whose package is unpaid with nothing left get `unpaid: true` (R-SUB-02), for
 * staff only: a teacher gets no money mark (lessonForTeacher). Staff views carry the teacher's
 * photo (one lookup and one signing call per response); a teacher's own schedule does not (it is
 * always her). A lesson whose room is live or ended carries `room`.
 */
const settledIds = (rows: readonly LessonRow[]): string[] =>
  rows.filter((r) => SETTLED.includes(r.status)).map((r) => r.id);

@Injectable()
export class LessonViews {
  private readonly log = new Logger(LessonViews.name);

  constructor(
    private readonly lessons: LessonsRepo,
    private readonly unpaid: UnpaidFlags,
    private readonly extras: LessonViewExtras,
  ) {}

  async map(rows: readonly LessonRow[], role: Role | null): Promise<LessonView[]> {
    const now = Date.now();
    const hers = role === 'teacher';
    const completed = rows.filter((r) => r.status === 'completed').map((r) => r.id);
    const teacherIds = rows.map((r) => r.teacher_id);
    const [
      seq, flagged, [academyAuto, reportMinutes], photos, held, rooms, regular,
    ] = await Promise.all([
      this.lessons.seq(completed),
      hers ? new Set<string>() : this.flagged(upcomingStudentIds(rows, now)),
      Promise.all([this.lessons.academyAuto(), this.lessons.reportMinutes()]),
      hers ? new Map<string, string>() : this.extras.photos.ofTeachers(teacherIds),
      hers ? new Set<string>() : this.correctable(settledIds(rows)),
      this.extras.rooms.of(rows, new Date(now)),
      this.extras.regular.of(rows),
    ]);
    const ctx = { role, seq, regular, academyAuto, reportMinutes, now: new Date(now) };
    const view = (row: LessonRow) =>
      markUnpaid(toLessonView(row, ctx), flaggedOn(row, flagged), now);
    const full = (row: LessonRow) =>
      withRoom(withPhoto(withAutoHeld(view(row), held), photos), rooms);
    const views = rows.map(full);
    return asResponse(lessonViewListSchema, hers ? views.map(lessonForTeacher) : views);
  }

  /** Also a hint: the correction route checks it again. */
  private async correctable(settled: string[]): Promise<ReadonlySet<string>> {
    try {
      return await this.extras.autoHeld.correctable(settled);
    } catch (e) {
      this.log.warn(`auto-held lookup failed: ${e instanceof Error ? e.message : String(e)}`);
      return new Set();
    }
  }

  /** The flag is a hint: a failed lookup must not take the schedule down with it. */
  private async flagged(studentIds: string[]): Promise<Set<string>> {
    try {
      return await this.unpaid.studentIds(studentIds);
    } catch (e) {
      this.log.warn(`unpaid flag lookup failed: ${e instanceof Error ? e.message : String(e)}`);
      return new Set();
    }
  }

  async one(id: string, role: Role | null): Promise<LessonView> {
    const row = await this.lessons.get(id);
    if (!row) throw new NotFoundException();
    const [view] = await this.map([row], role);
    if (!view) throw new NotFoundException();
    return view;
  }

  async many(ids: readonly string[], role: Role | null): Promise<LessonView[]> {
    return this.map(await this.lessons.byIds(ids), role);
  }

  async window(w: LessonWindow, role: Role | null): Promise<LessonView[]> {
    return this.map(await this.lessons.window(w), role);
  }

  /** GET /students/:id/lessons (route 5): 404 for an unknown student. */
  async student(studentId: string, page: PageQuery): Promise<Page<LessonView>> {
    if (!(await this.lessons.studentExists(studentId))) throw new NotFoundException();
    const rows = await this.lessons.studentPage(studentId, page);
    return { ...rows, items: await this.map(rows.items, 'admin') };
  }
}
