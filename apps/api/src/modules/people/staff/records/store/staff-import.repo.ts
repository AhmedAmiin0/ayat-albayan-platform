import {
  staffCandidateSchema,
  staffFileNameSchema,
  staffImportResultSchema,
  type StaffFileName,
  type StaffImport,
  type StaffImportResult,
} from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import { MAX_ROWS } from '@/common/db/read-all';
import { parseStoredJson } from '@/common/db/stored-json';

const candidateRow = staffCandidateSchema.omit({ avatar_url: true, same_name_file: true });
const candidateRows = z.array(candidateRow);
const fileNames = z.array(staffFileNameSchema);

/** The people who are not on file yet, and adding them. */
@Injectable()
export class StaffImportRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async candidates(): Promise<z.infer<typeof candidateRows>> {
    return candidateRows.parse(rows(await this.db.rpc('staff_candidates')));
  }

  /** Only a file that is tied to nobody carries a name of its own. */
  async withoutAccount(): Promise<StaffFileName[]> {
    const files = this.db.from('staff_members').select('id, name:own_name');
    const untied = files.is('teacher_id', null).is('profile_id', null);
    return fileNames.parse(rows(await untied.order('id').limit(MAX_ROWS)));
  }

  /** Everybody in one transaction, which also writes the line of who added whom. */
  async add(people: StaffImport['people'], actorId: string): Promise<StaffImportResult> {
    const args = { p_people: people, p_actor: actorId };
    const at = { table: 'staff_import', column: 'result' };
    return parseStoredJson(
      staffImportResultSchema,
      maybe(await this.db.rpc('staff_import', args)),
      at,
    );
  }
}
