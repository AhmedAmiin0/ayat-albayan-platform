import { Module } from '@nestjs/common';
import { ClassroomSharedModule } from '@/modules/teaching/classroom/classroom-shared.module';
import { MaxDurationModule } from '@/modules/teaching/classroom/max-duration';
import { LessonEndController } from './lesson-end.controller';
import { LessonEndRepo } from './lesson-end.repo';
import { LessonEndService } from './lesson-end.service';
import { LessonLivePush } from './lesson-live.push';
import { LessonLiveRepo } from './lesson-live.repo';
import {
  MeetingArrivals,
  MeetingLiveListener,
  MeetingLivePush,
  MeetingLiveRepo,
} from './meeting-live';
import { RoomHooks } from './room-hooks';
import { RoomPresenceRepo } from './room-presence.repo';
import { RoomPresenceService } from './room-presence.service';

/**
 * The live lesson room: end for everyone, presence (fed by the LiveKit webhook), started pushes
 * (a lesson's and a meeting's), and the presence hooks other modules register (RoomHooks).
 */
@Module({
  imports: [ClassroomSharedModule, MaxDurationModule],
  controllers: [LessonEndController],
  providers: [
    ...[LessonEndRepo, LessonEndService, LessonLiveRepo, LessonLivePush],
    ...[MeetingLiveRepo, MeetingLivePush, MeetingArrivals, MeetingLiveListener],
    ...[RoomPresenceRepo, RoomPresenceService, RoomHooks],
  ],
  exports: [RoomPresenceService, RoomHooks],
})
export class LiveRoomModule {}
