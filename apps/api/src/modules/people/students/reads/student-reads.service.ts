import type {
  StudentListFilters,
  StudentListPageView,
  StudentListQuery,
  StudentProfileView,
  StudentStatusCountsView,
} from '@ab/shared';
import { Injectable, Logger } from '@nestjs/common';
import { TeacherFit, type GirlWithMan } from '@/modules/people/teachers';
import { StudentsSettings } from '@/modules/people/students/students.settings';
import { StudentReadsRepo, type StudentPageQuery } from './student-reads.repo';

type KnownGirls = readonly GirlWithMan[] | null | undefined;

const codesOf = (girls: KnownGirls): string[] | undefined =>
  girls?.flatMap(({ code }) => code ?? []);

/** null while men may teach girls; left out when the girls could not be read. */
const numberOf = (girls: KnownGirls): Pick<StudentListPageView, 'girls_with_man'> =>
  girls === undefined ? {} : { girls_with_man: girls?.length ?? null };

function withMen<T extends { id: string }>(items: readonly T[], girls: KnownGirls) {
  const men = new Map(girls?.map(({ id, man }) => [id, man]));
  return items.map((item) => ({ ...item, man_name: men.get(item.id) ?? null }));
}

/** What the staff read of students: the list, its counts and one file. */
@Injectable()
export class StudentReads {
  private readonly logger = new Logger(StudentReads.name);

  constructor(
    private readonly repo: StudentReadsRepo,
    private readonly fit: TeacherFit,
    private readonly settings: StudentsSettings,
  ) {}

  /** `woman` says nothing while men may teach girls, so a kept link shows the whole list. */
  async page({ woman, ...query }: StudentListQuery): Promise<StudentListPageView> {
    const waiting = woman ? this.fit.girlsWaiting() : this.girlsIfKnown();
    const codes = woman ? codesOf(await waiting) : undefined;
    const [girls, page] = await Promise.all([waiting, this.pageOf({ ...query, codes })]);
    return { ...page, ...numberOf(girls), items: withMen(page.items, girls) };
  }

  statusCounts(filters: Omit<StudentListFilters, 'woman'>): Promise<StudentStatusCountsView> {
    return this.repo.countByStatus(filters);
  }

  async profile(id: string): Promise<StudentProfileView> {
    const { meeting_link_auto: auto } = await this.settings.read();
    return this.repo.profile(id, auto);
  }

  /** Beside the whole list they are only a number and a name: a failure leaves both out. */
  private async girlsIfKnown(): Promise<KnownGirls> {
    try {
      return await this.fit.girlsWaiting();
    } catch (e) {
      this.logger.warn(`girls with a man not read: ${String(e)}`);
      return undefined;
    }
  }

  private async pageOf(query: StudentPageQuery) {
    const { codes, page, pageSize } = query;
    return codes?.length === 0 ? { items: [], total: 0, page, pageSize } : this.repo.page(query);
  }
}
