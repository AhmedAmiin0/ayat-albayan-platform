import { Controller, Get } from '@nestjs/common';
import { Permissions } from '@/common/auth/decorators';

@Controller('probe')
export class SingleKey {
  @Get('x')
  @Permissions('students.read')
  handle() {
    return { ok: true };
  }
}
