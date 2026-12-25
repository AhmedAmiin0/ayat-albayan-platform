import { Module } from '@nestjs/common';
import { HrConfigModule } from './config';
import { StaffRecordsModule } from './records';

/** The HR parts of docs/81-hr.md: each later part adds its own module here. */
@Module({ imports: [HrConfigModule, StaffRecordsModule] })
export class StaffModule {}
