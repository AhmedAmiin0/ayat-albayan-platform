import { Module } from '@nestjs/common';
import { HrConfigModule } from './config';

/** The HR parts of docs/81-hr.md: each later part adds its own module here. */
@Module({ imports: [HrConfigModule] })
export class StaffModule {}
