import { Module } from '@nestjs/common';
import { GuardiansModule } from '@/modules/people/guardians/guardians.module';
import { MergeService } from './merge.service';
import { StudentsController } from './students.controller';
import { StudentsService } from './students.service';
import { StudentsSettings } from './students.settings';

@Module({
  imports: [GuardiansModule],
  controllers: [StudentsController],
  providers: [StudentsService, MergeService, StudentsSettings],
  exports: [StudentsService],
})
export class StudentsModule {}
