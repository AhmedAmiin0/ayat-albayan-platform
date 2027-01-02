import { countsOnPackage, isInsideLessonWindow, roomEnded } from '@ab/schedule';
import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { rows } from '@/common/db/errors';
import { comesBack, EVERYBODY } from '@/common/rules/own-report';
import type { PortalLessonRow, PortalOneLesson } from './portal-lessons.repo';

interface ReturnsOf {
  rows: readonly PortalLessonRow[];
  studentId: string;
  now: Date;
}

type Company = Pick<PortalOneLesson, 'id' | 'everybody'>;

/** What the rows already tell, so that only a lesson in question costs a read. */
const inQuestion = (l: PortalLessonRow, now: Date): boolean =>
  l.status === 'completed' &&
  l.lesson_students.length > 1 &&
  countsOnPackage(l.rule) &&
  !roomEnded(l) &&
  isInsideLessonWindow(l, now);

/** The running lessons that another family's report closed and this child may still go back to. */
@Injectable()
export class LessonReturnsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async of({ rows: lessons, studentId, now }: ReturnsOf): Promise<ReadonlySet<string>> {
    const asked = lessons.filter((l) => inQuestion(l, now));
    const company = await this.company(asked.map((l) => l.id));
    const childrenOf = new Map(company.map((c) => [c.id, c.everybody]));
    const back = asked.filter((l) =>
      comesBack({ ...l, children: childrenOf.get(l.id) ?? [] }, studentId),
    );
    return new Set(back.map((l) => l.id));
  }

  private async company(ids: string[]): Promise<Company[]> {
    if (ids.length === 0) return [];
    return rows(
      await this.db
        .from('lessons')
        .select(`id, everybody:lesson_students(${EVERYBODY})`)
        .in('id', ids)
        .overrideTypes<Company[], { merge: false }>(),
    );
  }
}
