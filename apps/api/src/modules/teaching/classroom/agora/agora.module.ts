import { Module } from '@nestjs/common';
import { ClassroomSharedModule } from '@/modules/teaching/classroom/classroom-shared.module';
import { LiveRoomModule } from '@/modules/teaching/classroom/live';

/** Agora's public side: the seat routes and its notifications (docs/81 §2, §5). */
@Module({ imports: [ClassroomSharedModule, LiveRoomModule] })
export class AgoraModule {}
