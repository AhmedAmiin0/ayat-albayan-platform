import type {
  StudentListFilters,
  StudentListPageView,
  StudentListQuery,
  StudentProfileView,
  StudentStatusCountsView,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { TeacherFit, type GirlWithMan } from '@/modules/people/teachers';
import { StudentsSettings } from '@/modules/people/students/students.settings';
import { StudentReadsRepo, type StudentPageQuery } from './student-reads.repo';

const codesOf = (girls: readonly GirlWithMan[] | null): string[] | undefined =>
  girls?.flatMap(({ code }) => code ?? []);

/** What the staff read of students: the list, its counts and one file. */
@Injectable()
export class StudentReads {
  constructor(
    private readonly repo: StudentReadsRepo,
    private readonly fit: TeacherFit,
    private readonly settings: StudentsSettings,
  ) {}

  /** `woman` says nothing while men may teach girls, so a kept link shows the whole list. */
  async page({ woman, ...query }: StudentListQuery): Promise<StudentListPageView> {
    const waiting = this.fit.girlsWaiting();
    const codes = woman ? codesOf(await waiting) : undefined;
    const [girls, page] = await Promise.all([waiting, this.pageOf({ ...query, codes })]);
    const men = new Map(girls?.map(({ id, man }) => [id, man]));
    const items = page.items.map((item) => ({ ...item, man_name: men.get(item.id) ?? null }));
    return { ...page, items, girls_with_man: girls?.length ?? null };
  }

  statusCounts(filters: Omit<StudentListFilters, 'woman'>): Promise<StudentStatusCountsView> {
    return this.repo.countByStatus(filters);
  }

  async profile(id: string): Promise<StudentProfileView> {
    const { meeting_link_auto: auto } = await this.settings.read();
    return this.repo.profile(id, auto);
  }

  private async pageOf(query: StudentPageQuery) {
    const { codes, page, pageSize } = query;
    return codes?.length === 0 ? { items: [], total: 0, page, pageSize } : this.repo.page(query);
  }
}
