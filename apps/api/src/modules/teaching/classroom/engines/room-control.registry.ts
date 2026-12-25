import { Inject, Injectable } from '@nestjs/common';
import { notConfigured } from '@/modules/teaching/classroom/join/join-gate';
import { type RoomServer, RoomServerPins } from '@/modules/teaching/classroom/livekit/servers';
import { AgoraRoomControl } from './room-control.agora.adapter';
import { LivekitRoomControl } from './room-control.livekit.adapter';
import type { RoomControl } from './room-control.port';

/** Which engine controls a room: the one of the server it is on now. */
@Injectable()
export class RoomControlRegistry {
  private readonly byServer: Record<RoomServer, RoomControl>;

  constructor(
    @Inject(RoomServerPins) private readonly pins: Pick<RoomServerPins, 'currentOf'>,
    @Inject(LivekitRoomControl) private readonly livekit: RoomControl,
    @Inject(AgoraRoomControl) agora: RoomControl,
  ) {
    this.byServer = { cloud: livekit, local: livekit, agora };
  }

  /** The classroom is set up. LiveKit decides: any room may have to move to it (docs/81 §1). */
  get configured(): boolean {
    return this.livekit.configured;
  }

  /** 503 classroom_not_configured. */
  assertConfigured(): void {
    if (!this.configured) throw notConfigured();
  }

  async of(room: string): Promise<RoomControl> {
    return this.byServer[await this.pins.currentOf(room)];
  }

  /** Each engine whose keys are set, once. */
  all(): RoomControl[] {
    return [...new Set(Object.values(this.byServer))].filter((control) => control.configured);
  }
}
