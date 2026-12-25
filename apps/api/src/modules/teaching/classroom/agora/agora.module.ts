import { Module } from '@nestjs/common';
import { ClassroomSharedModule } from '@/modules/teaching/classroom/classroom-shared.module';
import { LiveRoomModule } from '@/modules/teaching/classroom/live';
import { RoomServerRepo } from '@/modules/teaching/classroom/livekit/servers';
import { AgoraNotices, AgoraWebhookController, AgoraWebhookService, RoomOnAgora } from './notices';
import {
  AgoraRoomController,
  AgoraRoomService,
  SeatGate,
  SeatLife,
  SeatLimit,
  SeatRoom,
} from './room';

/** Agora's public side: the seat routes and its notifications (docs/82 §2, §5). */
@Module({
  imports: [ClassroomSharedModule, LiveRoomModule],
  controllers: [AgoraRoomController, AgoraWebhookController],
  providers: [
    ...[RoomServerRepo, SeatLimit, SeatRoom, SeatGate, SeatLife, AgoraRoomService],
    ...[RoomOnAgora, AgoraNotices, AgoraWebhookService],
  ],
})
export class AgoraModule {}
