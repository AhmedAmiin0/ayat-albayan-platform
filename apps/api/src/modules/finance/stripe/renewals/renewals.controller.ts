import { packageRenewalRoutes as routes, type RenewalPreview } from '@ab/shared';
import { Controller, ForbiddenException } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route } from '@/common/http/route';
import { RenewalPreviewService } from './preview';

/** The list behind the switch of the package renewal (docs/30 §6). */
@ApiBearerAuth()
@Controller()
export class RenewalsController {
  constructor(private readonly previews: RenewalPreviewService) {}

  /** It holds prices, which no teacher sees, whatever rights an admin gave the role (docs/71). */
  @Route(routes.preview)
  preview(@CurrentUser() user: AuthUser): Promise<RenewalPreview> {
    if (user.role === 'teacher') throw new ForbiddenException();
    return this.previews.preview();
  }
}
