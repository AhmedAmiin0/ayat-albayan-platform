import type { Tables, TablesInsert, TablesUpdate } from '@ab/db';
import { Inject, Injectable } from '@nestjs/common';
import type { AuditService } from '@/common/audit/audit.service';
import { DB, type Db } from '@/common/db/db.module';
import { LeadLink } from '@/modules/people/students/lead-link.repo';

type Status = Tables<'students'>['status'];

/** The students row writes; StudentsService answers their errors. */
@Injectable()
export class StudentsWriteRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  leadLink(audit: AuditService): LeadLink {
    return new LeadLink(this.db, audit);
  }

  insert(row: TablesInsert<'students'>) {
    return this.db.from('students').insert(row).select().single();
  }

  /** With `expected` the update is a compare-and-set on the status. */
  update(input: { id: string; patch: TablesUpdate<'students'>; expected?: Status }) {
    const base = this.db.from('students').update(input.patch).eq('id', input.id);
    const query = input.expected ? base.eq('status', input.expected) : base;
    return query.select().maybeSingle();
  }

  remove(id: string) {
    return this.db.from('students').delete().eq('id', id).select();
  }

  row(id: string) {
    return this.db.from('students').select('*').eq('id', id).maybeSingle();
  }
}
