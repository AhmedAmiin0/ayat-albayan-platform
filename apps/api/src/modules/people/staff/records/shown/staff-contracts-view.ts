import { contractState, type AcademyClock, type StaffContract } from '@ab/shared';
import { Injectable } from '@nestjs/common';
import { StaffClock } from '@/modules/people/staff/records/access';
import {
  StaffContractsRepo,
  StaffKindsRepo,
  type StaffContractRow,
} from '@/modules/people/staff/records/store';

const standing =
  (remindDays: readonly number[], clock: AcademyClock) =>
  ({ updated_at: _, ...row }: StaffContractRow): StaffContract => ({
    ...row,
    ...contractState(row, remindDays, clock),
  });

/** Contracts with how each stands today; its reminder days are those of the kind `contract`. */
@Injectable()
export class StaffContractsView {
  constructor(
    private readonly contracts: StaffContractsRepo,
    private readonly kinds: StaffKindsRepo,
    private readonly clock: StaffClock,
  ) {}

  /** Newest first. */
  async ofMember(memberId: string, clock: AcademyClock): Promise<StaffContract[]> {
    const [rows, remindDays] = await Promise.all([
      this.contracts.ofMember(memberId),
      this.remindDays(),
    ]);
    return rows.map(standing(remindDays, clock));
  }

  /** One contract as it was just written. */
  async one(row: StaffContractRow): Promise<StaffContract> {
    const [remindDays, clock] = await Promise.all([this.remindDays(), this.clock.read()]);
    return standing(remindDays, clock)(row);
  }

  private async remindDays(): Promise<readonly number[]> {
    const kinds = await this.kinds.all();
    return kinds.find((kind) => kind.key === 'contract')?.remind_days ?? [];
  }
}
