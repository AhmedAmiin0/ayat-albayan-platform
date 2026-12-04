import { myPayoutRoutes } from '@ab/shared';
import type { PayoutView } from '@ab/money';
import { Controller } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { PayoutsLedger } from '@/modules/finance/payouts/payouts.ledger';
import { PayoutsService } from '@/modules/finance/payouts/payouts.service';

/** Y5 GET /teachers/me/payouts?month — the signed-in teacher's own (R-TCH-04). */
@ApiBearerAuth()
@Controller()
export class TeacherPayoutsController {
  constructor(
    private readonly payouts: PayoutsService,
    private readonly ledger: PayoutsLedger,
  ) {}

  @Route(myPayoutRoutes.mine)
  async mine(
    @RouteInput() { query }: RouteInputOf<typeof myPayoutRoutes.mine>,
    @CurrentUser() user: AuthUser,
  ): Promise<PayoutView[]> {
    return this.ledger.annotate(await this.payouts.mine(user.id, query.month));
  }
}
