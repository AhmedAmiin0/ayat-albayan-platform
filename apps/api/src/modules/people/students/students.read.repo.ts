import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import {
  countStudentsByStatus,
  getStudentProfile,
  listStudents,
  listTeacherOptions,
} from './students.repo';

type ListQuery = Parameters<typeof listStudents>[1];
type CountFilters = Parameters<typeof countStudentsByStatus>[1];

/** The admin reads of the students screen: list, status counts, profile and teacher options. */
@Injectable()
export class StudentsReadRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  list(query: ListQuery) {
    return listStudents(this.db, query);
  }

  statusCounts(filters: CountFilters) {
    return countStudentsByStatus(this.db, filters);
  }

  teacherOptions() {
    return listTeacherOptions(this.db);
  }

  profile(id: string) {
    return getStudentProfile(this.db, id);
  }
}
