import {
  staffContractCreateSchema,
  type StaffContract,
  type StaffContractCreate,
  type StaffContractPatch,
} from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { conflict, notFound } from '@/common/http/errors';
import { parseOrThrow } from '@/common/http/http';
import { StaffJournal } from '@/modules/people/staff/records/access';
import { StaffContractsView } from '@/modules/people/staff/records/shown';
import { StaffContractsRepo, type StaffContractRef } from '@/modules/people/staff/records/store';

/** The contracts of one person (docs/81-hr.md §6): one a day, and never an amount. */
@Injectable()
export class StaffContractsService {
  constructor(
    private readonly contracts: StaffContractsRepo,
    private readonly view: StaffContractsView,
    private readonly journal: StaffJournal,
  ) {}

  async add(memberId: string, body: StaffContractCreate, actorId: string): Promise<StaffContract> {
    const row = await this.contracts.insert(memberId, body, actorId);
    await this.journal.write({ actorId, entityId: memberId, action: 'contract_add', fields: body });
    return this.view.one(row);
  }

  /** A patch alone cannot tell whether the contract still holds together: all of it is checked. */
  async patch(
    ref: StaffContractRef,
    body: StaffContractPatch,
    actorId: string,
  ): Promise<StaffContract> {
    const stored = await this.contracts.one(ref);
    if (stored === null) throw notFound('contract_not_found');
    const contract = parseOrThrow(staffContractCreateSchema, { ...stored, ...body });
    const row = await this.contracts.update({ ref, readAt: stored.updated_at, contract });
    if (row === null) throw conflict('changed');
    const entityId = ref.memberId;
    await this.journal.write({ actorId, entityId, action: 'contract_update', fields: body });
    return this.view.one(row);
  }
}
