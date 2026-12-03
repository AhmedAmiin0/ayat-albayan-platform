import { Module } from '@nestjs/common';
import { GuardiansModule } from '@/modules/people/guardians';
import { MergeService } from './merge.service';
import { StudentsController } from './students.controller';
import { StudentsReadRepo } from './students.read.repo';
import { StudentsService } from './students.service';

@Module({
  imports: [GuardiansModule],
  controllers: [StudentsController],
  providers: [StudentsService, MergeService, StudentsReadRepo],
  exports: [StudentsService],
})
export class StudentsModule {}
