import { Module } from '@nestjs/common';
import { ClassroomSharedModule } from '@/modules/teaching/classroom/classroom-shared.module';
import { RoomReopenController } from './room-reopen.controller';
import { RoomReopenRepo } from './room-reopen.repo';
import { RoomReopenService } from './room-reopen.service';

/** POST /lessons/:id/room/reopen: undo an end for everyone while the lesson time runs. */
@Module({
  imports: [ClassroomSharedModule],
  controllers: [RoomReopenController],
  providers: [RoomReopenRepo, RoomReopenService],
})
export class RoomReopenModule {}
