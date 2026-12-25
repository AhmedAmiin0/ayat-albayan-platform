import type { AcademyClock } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import { IN_CHUNK, readChunked } from '@/common/db/read-all';
import { parseStoredJson } from '@/common/db/stored-json';
import {
  staffNamedRowSchema,
  staffPageRowSchema,
  staffPaperFactsSchema,
  staffPersonRowSchema,
  type StaffNamedRow,
  type StaffPageRow,
  type StaffPaperFacts,
  type StaffPersonRow,
} from './rows';
import type { StaffFactsAsk, StaffPageAsk } from './store.types';

const PERSON = `id, name, phone_e164, role, teacher_id, profile_id, job_title, department_id,
  department_name, manager_id, leader_id, work_kind, lives_abroad, started_on, ended_on, end_kind,
  version`;
const NAMED = 'id, name, teacher_id, profile_id';
const NOBODY = { working: 0, away_today: 0 };

const personRow = staffPersonRowSchema.nullable();
const pageRows = z.array(staffPageRowSchema);
const namedRows = z.array(staffNamedRowSchema);
const factRows = z.array(staffPaperFactsSchema);

const clockArgs = ({ now, tz }: AcademyClock) => ({ p_now: now.toISOString(), p_tz: tz });

/** Reads of the staff file; every cut to one leader's people happens in the query. */
@Injectable()
export class StaffPeopleRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async person(id: string): Promise<StaffPersonRow | null> {
    const res = await this.db.from('staff_people').select(PERSON).eq('id', id).maybeSingle();
    return personRow.parse(maybe(res));
  }

  async ofLogin(profileId: string): Promise<StaffPersonRow | null> {
    const res = await this.db
      .from('staff_people')
      .select(PERSON)
      .eq('profile_id', profileId)
      .maybeSingle();
    return personRow.parse(maybe(res));
  }

  async hasTeacher(teacherId: string): Promise<boolean> {
    const members = this.db.from('staff_members').select('id');
    return maybe(await members.eq('teacher_id', teacherId).maybeSingle()) !== null;
  }

  /** Who the given people are, each once. */
  async named(ids: readonly string[]): Promise<StaffNamedRow[]> {
    const read = (chunk: string[]) =>
      this.db.from('staff_people').select(NAMED).in('id', chunk).limit(IN_CHUNK);
    return namedRows.parse(await readChunked([...new Set(ids)], read));
  }

  /** `ask.limit` + 1 rows, so the caller sees whether there is a next page. */
  async page(ask: StaffPageAsk, clock: AcademyClock): Promise<StaffPageRow[]> {
    const res = await this.db.rpc('staff_page', {
      p_leader: ask.leader,
      p_search: ask.search,
      p_digits: ask.digits,
      p_department: ask.department,
      p_no_department: ask.noDepartment,
      p_state: ask.state,
      p_ids: ask.ids,
      ...clockArgs(clock),
      p_after_name: ask.after?.name_key ?? null,
      p_after_id: ask.after?.id ?? null,
      p_limit: ask.limit,
    });
    return pageRows.parse(rows(res));
  }

  async counts(leader: string | null, clock: AcademyClock): Promise<typeof NOBODY> {
    const res = await this.db.rpc('staff_counts', { p_leader: leader, ...clockArgs(clock) });
    return rows(res)[0] ?? NOBODY;
  }

  async facts(ask: StaffFactsAsk, clock: AcademyClock): Promise<StaffPaperFacts[]> {
    const { leader: p_leader, ids: p_ids, left: p_left = false } = ask;
    const args = { p_leader, p_ids, p_left, ...clockArgs(clock) };
    const at = { table: 'staff_paper_facts', column: 'facts' };
    return parseStoredJson(factRows, maybe(await this.db.rpc('staff_paper_facts', args)), at);
  }
}
