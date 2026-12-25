import { staffContractRoutes, type StaffContract } from '@ab/shared';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { StaffAccess, StaffFileController } from '@/modules/people/staff/records/access';
import { StaffContractsService } from './staff-contracts.service';

/** A person's contracts; they are read with the file. */
@StaffFileController()
export class StaffContractsController {
  constructor(
    private readonly access: StaffAccess,
    private readonly contracts: StaffContractsService,
  ) {}

  @Route(staffContractRoutes.add)
  async addContract(
    @RouteInput() { params, body }: RouteInputOf<typeof staffContractRoutes.add>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffContract> {
    const { id } = await this.access.toWrite(user, params.id);
    return this.contracts.add(id, body, user.id);
  }

  @Route(staffContractRoutes.patch)
  async editContract(
    @RouteInput() { params, body }: RouteInputOf<typeof staffContractRoutes.patch>,
    @CurrentUser() user: AuthUser,
  ): Promise<StaffContract> {
    const { id: memberId } = await this.access.toWrite(user, params.id);
    return this.contracts.patch({ memberId, id: params.contractId }, body, user.id);
  }
}
