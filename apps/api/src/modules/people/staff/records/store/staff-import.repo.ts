import {
  staffCandidateSchema,
  staffImportResultSchema,
  type StaffCandidate,
  type StaffImport,
  type StaffImportResult,
} from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import { parseStoredJson } from '@/common/db/stored-json';

const candidateRows = z.array(staffCandidateSchema.omit({ avatar_url: true }));

/** The people who are not on file yet, and adding them. */
@Injectable()
export class StaffImportRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async candidates(): Promise<Omit<StaffCandidate, 'avatar_url'>[]> {
    return candidateRows.parse(rows(await this.db.rpc('staff_candidates')));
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
