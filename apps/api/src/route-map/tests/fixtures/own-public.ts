import { Controller, Get } from '@nestjs/common';
import { Public } from '@/common/auth/decorators';

@Controller('probe')
export class OwnPublic {
  @Get('x')
  @Public()
  handle() {
    return { ok: true };
  }
}
