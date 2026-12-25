import { Module } from '@nestjs/common';
import { HrPartGate } from './hr-part.gate';
import { HrPartGuard } from './hr-part.guard';
import { HrSettings } from './hr.settings';

/** Import it in a part's module to use @HrPart or HrPartGate; settings is global. */
@Module({
  providers: [HrSettings, HrPartGate, HrPartGuard],
  exports: [HrPartGate, HrPartGuard],
})
export class HrGateModule {}
