import type { LessonBookPages } from '@ab/shared';
import { ForbiddenException, Injectable } from '@nestjs/common';
import { isAdmin } from '@/common/auth/roles';
import type { AuthUser } from '@/common/auth/verify-token';
import { notFound } from '@/common/http/errors';
import { TeachersRepo } from '@/modules/people/teachers';
import { ClassroomRepo } from '@/modules/teaching/classroom';
import { PageSigner } from '@/modules/teaching/student-recordings/lesson-books/room';
import { groupMarked, toLessonBookPages } from './book-pages.mapper';
import { BookPagesRepo } from './book-pages.repo';
import { readerOf } from './book-pages.rules';
import type { BookPagesCall, MarkedGroup, PageReader } from './book-pages.types';

const lessonNotFound = (): never => {
  throw notFound('lesson_not_found');
};

const REFUSALS: Partial<Record<PageReader['kind'], () => never>> = {
  not_found: lessonNotFound,
  forbidden: () => {
    throw new ForbiddenException();
  },
};

const FAMILY: ReadonlySet<AuthUser['role']> = new Set<AuthUser['role']>(['guardian', 'student']);

const signable = (g: MarkedGroup): g is MarkedGroup & { book: { filesPath: string } } =>
  g.book.filesPath !== null;

/**
 * docs/78 Part 1 «Later view»: a lesson's marked book pages any time after the lesson, with page
 * links signed for 10 minutes, and only pages that carry a mark of that lesson.
 */
@Injectable()
export class BookPagesService {
  constructor(
    private readonly classroom: ClassroomRepo,
    private readonly repo: BookPagesRepo,
    private readonly teachers: TeachersRepo,
    private readonly signer: PageSigner,
  ) {}

  /** 404 lesson_not_found (also another family's lesson), 403 for other staff. */
  async pages(call: BookPagesCall, now = new Date()): Promise<LessonBookPages> {
    const reader = await this.readerOf(call);
    REFUSALS[reader.kind]?.();
    const ids = reader.kind === 'family' ? reader.studentIds : null;
    const groups = groupMarked(await this.repo.marked(call.lessonId, ids)).filter(signable);
    const signed = await Promise.all(
      groups.map(async (group) => {
        const pages = [...group.pages.keys()];
        return { group, ...(await this.signer.signPages(group.book, { pages, now })) };
      }),
    );
    const expiresAt = signed[0]?.expires_at ?? now.toISOString();
    return toLessonBookPages(signed, expiresAt);
  }

  private async readerOf(call: BookPagesCall): Promise<PageReader> {
    const [lesson, studentIds, teacherId, family] = await Promise.all([
      this.classroom.lesson(call.lessonId),
      this.repo.studentsOf(call.lessonId),
      this.teachers.idByProfile(call.user.id),
      this.familyOf(call.user),
    ]);
    const { teacher_id } = lesson ?? lessonNotFound();
    const known = { teacher_id, student_ids: studentIds };
    return readerOf({ admin: isAdmin(call.user), teacherId, lesson: known, family });
  }

  private async familyOf(user: AuthUser): Promise<string[] | null> {
    if (!FAMILY.has(user.role)) return null;
    return this.repo.familyOf(user.id);
  }
}
