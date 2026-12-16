import { Module } from '@nestjs/common';
import { ClassroomSharedModule } from '@/modules/teaching/classroom/classroom-shared.module';
import { MaxDurationModule } from '@/modules/teaching/classroom/max-duration';
import { ChannelCardsModule } from '@/modules/teaching/student-channels/cards';
import { LessonEndController } from './lesson-end.controller';
import { LessonEndRepo } from './lesson-end.repo';
import { LessonEndService } from './lesson-end.service';
import { LessonLivePush } from './lesson-live.push';
import { LessonLiveRepo } from './lesson-live.repo';
import { RoomPresenceRepo } from './room-presence.repo';
import { RoomPresenceService } from './room-presence.service';
import { LessonRoomListener, LessonRoomRepo } from './room-cards';

/**
 * The live lesson room: end for everyone, presence (fed by the LiveKit webhook), started push, and
 * the start and end cards in the students' chats (lesson_room events).
 */
@Module({
  imports: [ClassroomSharedModule, MaxDurationModule, ChannelCardsModule],
  controllers: [LessonEndController],
  providers: [
    ...[LessonEndRepo, LessonEndService, LessonLiveRepo, LessonLivePush],
    ...[RoomPresenceRepo, RoomPresenceService, LessonRoomRepo, LessonRoomListener],
  ],
  exports: [RoomPresenceService],
})
export class LiveRoomModule {}
