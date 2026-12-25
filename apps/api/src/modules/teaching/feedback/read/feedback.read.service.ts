import type {
  FeedbackQuery,
  FeedbackRowView,
  TeacherFeedbackSummary,
  TeacherFeedbackView,
} from '@ab/shared';
import { hasDigit, type Page } from '@ab/core';
import { Injectable } from '@nestjs/common';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import type { PageQuery } from '@/common/http/http';
import { TeachersRepo } from '@/modules/people/teachers/teachers.repo';
import {
  peopleOf,
  toRowView,
  toSummary,
  toTeacherRowView,
  type People,
} from '@/modules/teaching/feedback/feedback.mapper';
import { FeedbackReadRepo, type FeedbackListRow, type FeedbackPage } from './feedback.read.repo';

const NOTHING: FeedbackPage = { rows: [], total: 0 };
/**
 * A teacher reads a note without the numbers typed into it (docs/71 Part 2), but the database
 * matches it as written: hit or no hit would tell her a number digit by digit.
 */
const asksDigits = ({ note }: FeedbackQuery): boolean => hasDigit(note ?? '');

/** The admin sees everything, a teacher only their own rows (rule 9). */
@Injectable()
export class FeedbackReadService {
  constructor(
    private readonly queries: FeedbackReadRepo,
    private readonly teachers: TeachersRepo,
  ) {}

  /** GET /feedback (admin): filtered, newest request first unless sorted. */
  async list(filter: FeedbackQuery, page: PageQuery): Promise<Page<FeedbackRowView>> {
    const { rows, total } = await this.queries.page({ filter, page });
    const people = await this.people(rows);
    return { items: rows.map((r) => toRowView(r, people)), total, page: page.page, pageSize: page.pageSize };
  }

  /** Admin: average, count and recommend share per teacher. */
  async summary(): Promise<TeacherFeedbackSummary[]> {
    const averages = await this.queries.averages();
    const people = peopleOf([], await this.queries.teachers(averages.map((a) => a.teacher_id)));
    return averages.map((a) => toSummary(a, people)).sort((a, b) => b.avg_rating - a.avg_rating || b.n - a.n);
  }

  /** GET /teachers/me/feedback: own rows (sorted/filtered like the admin's) plus the teacher's own average. The login is the scope. */
  async mine(user: AuthUser, input: { filter: FeedbackQuery; page: PageQuery }): Promise<TeacherFeedbackView> {
    const { page } = input;
    const teacherId = await this.teachers.idByProfile(user.id);
    if (!teacherId) throw notFound('teacher_not_linked');
    const [{ rows, total }, [average]] = await Promise.all([
      asksDigits(input.filter) ? NOTHING : this.queries.mine(teacherId, input),
      this.queries.averages(teacherId),
    ]);
    const people = await this.people(rows);
    return {
      items: rows.map((r) => toTeacherRowView(r, people)),
      total,
      page: page.page,
      pageSize: page.pageSize,
      average: average ? { avg_rating: average.avg_rating, n: average.n, recommend_yes_pct: average.recommend_yes_pct } : null,
    };
  }

  private async people(rows: readonly FeedbackListRow[]): Promise<People> {
    const [students, teachers] = await Promise.all([
      this.queries.students(rows.map((r) => r.student_id)),
      this.queries.teachers(rows.map((r) => r.teacher_id)),
    ]);
    return peopleOf(students, teachers);
  }
}
