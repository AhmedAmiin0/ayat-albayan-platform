import type { StaffContractCreate } from '@ab/shared';
import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, one, rows } from '@/common/db/errors';
import { staffContractRowSchema, type StaffContractRow } from './rows';
import { CONTRACT_ERRORS } from './staff-write.errors';
import type { StaffContractChange, StaffContractRef } from './store.types';

const CONTRACT = `id, kind, paid_by, from_day, until_day, trial_until, notice_days,
  registered_no, registered_on, updated_at`;
const CONTRACTS_MAX = 100;
const contractRows = z.array(staffContractRowSchema);
const contractRow = staffContractRowSchema.nullable();

/** staff_contracts: one contract a day per person, and never an amount. */
@Injectable()
export class StaffContractsRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Newest first. */
  async ofMember(memberId: string): Promise<StaffContractRow[]> {
    const res = await this.db
      .from('staff_contracts')
      .select(CONTRACT)
      .eq('member_id', memberId)
      .order('from_day', { ascending: false })
      .limit(CONTRACTS_MAX);
    return contractRows.parse(rows(res));
  }

  /** Only as this member's: another member's contract is not found. */
  async one({ memberId, id }: StaffContractRef): Promise<StaffContractRow | null> {
    const res = await this.db
      .from('staff_contracts')
      .select(CONTRACT)
      .eq('id', id)
      .eq('member_id', memberId)
      .maybeSingle();
    return contractRow.parse(maybe(res));
  }

  async insert(
    memberId: string,
    contract: StaffContractCreate,
    actorId: string,
  ): Promise<StaffContractRow> {
    const res = await this.db
      .from('staff_contracts')
      .insert({ ...contract, member_id: memberId, created_by: actorId })
      .select(CONTRACT)
      .single();
    return staffContractRowSchema.parse(one(res, CONTRACT_ERRORS));
  }

  /** null when somebody else saved first. */
  async update({ ref, readAt, contract }: StaffContractChange): Promise<StaffContractRow | null> {
    const res = await this.db
      .from('staff_contracts')
      .update(contract)
      .eq('id', ref.id)
      .eq('member_id', ref.memberId)
      .eq('updated_at', readAt)
      .select(CONTRACT)
      .maybeSingle();
    return contractRow.parse(maybe(res, CONTRACT_ERRORS));
  }
}
