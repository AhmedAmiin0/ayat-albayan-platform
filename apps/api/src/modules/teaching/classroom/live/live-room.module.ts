import { Module } from '@nestjs/common';
import { ClassroomSharedModule } from '@/modules/teaching/classroom/classroom-shared.module';
import { MaxDurationModule } from '@/modules/teaching/classroom/live/max-duration';
import { EndedRooms } from './ended-rooms';
import { LessonEndController } from './lesson-end.controller';
import { LessonEndRepo } from './lesson-end.repo';
import { LessonEndService } from './lesson-end.service';
import { LessonLivePush } from './lesson-live.push';
import { LessonLiveRepo } from './lesson-live.repo';
import { RoomHooks } from './room-hooks';
import { RoomPresenceRepo } from './room-presence.repo';
import { RoomPresenceService } from './room-presence.service';

/**
 * The live lesson room: end for everyone, presence (fed by the LiveKit webhook), started push, and
 * the presence hooks other modules register (RoomHooks).
 */
@Module({
  imports: [ClassroomSharedModule, MaxDurationModule],
  controllers: [LessonEndController],
  providers: [
    ...[LessonEndRepo, LessonEndService, LessonLiveRepo, LessonLivePush],
    ...[RoomPresenceRepo, RoomPresenceService, RoomHooks, EndedRooms],
  ],
  exports: [RoomPresenceService, RoomHooks],
})
export class LiveRoomModule {}
