import { salesPaymentRoutes as payments } from '@ab/shared';
import { uploadMaxBytes } from '@ab/settings';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { SalesChatReceipts } from './chat';
import { SalesPaymentAmount } from './payment-edit';
import { SalesMoney } from './sales-money.service';
import { SalesMoneySettings } from './shared';

/** Bank transfer recorded by her counts at once (R-ASST-04); no delete or refund. */
@ApiBearerAuth()
@Controller()
export class SalesPaymentsController {
  constructor(
    private readonly money: SalesMoney,
    private readonly receipts: SalesChatReceipts,
    private readonly settings: SalesMoneySettings,
    private readonly amounts: SalesPaymentAmount,
  ) {}

  @Route(payments.create)
  create(
    @RouteInput() { body }: RouteInputOf<typeof payments.create>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.money.pay(body, user);
  }

  @Route(payments.receiptUploadUrl)
  @HttpCode(200)
  async receiptUploadUrl(
    @RouteInput() { body }: RouteInputOf<typeof payments.receiptUploadUrl>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.money.uploadUrl(body, {
      user,
      maxBytes: uploadMaxBytes(await this.settings.read()),
    });
  }

  @Route(payments.receiptFromChat)
  @HttpCode(200)
  async receiptFromChat(
    @RouteInput() { body }: RouteInputOf<typeof payments.receiptFromChat>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.receipts.copy(body, { user, maxBytes: uploadMaxBytes(await this.settings.read()) });
  }

  @Route(payments.editAmount)
  editAmount(
    @RouteInput() { params, body }: RouteInputOf<typeof payments.editAmount>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.amounts.edit(params.id, body, user);
  }
}
