import { saveNumberRoutes as routes } from '@ab/shared';
import { Controller, HttpCode } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '@/common/auth/decorators';
import type { AuthUser } from '@/common/auth/verify-token';
import { Route, RouteInput, type RouteInputOf } from '@/common/http/route';
import { invalidPhone } from '@/modules/messaging/inbox/threads/phone-param';
import { SaveNumberService } from './save-number.service';

@ApiBearerAuth()
@Controller()
export class SaveNumberController {
  constructor(private readonly numbers: SaveNumberService) {}

  @Route(routes.save)
  @HttpCode(200)
  save(
    @RouteInput({ badParam: invalidPhone }) { params }: RouteInputOf<typeof routes.save>,
    @CurrentUser() user: AuthUser,
  ) {
    return this.numbers.save(params.phone, user);
  }
}
