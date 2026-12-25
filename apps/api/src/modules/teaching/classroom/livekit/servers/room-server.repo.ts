import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { done, maybe, one } from '@/common/db/errors';
import {
  livekitServerSchema,
  roomOpeningSchema,
  roomServerSchema,
  roomServerStateSchema,
} from './room-server.schemas';
import type {
  CloudSession,
  LivekitServer,
  RoomOpening,
  RoomServer,
  RoomServerState,
} from './room-servers.types';

/** Which server each room is on, and the stays on LiveKit Cloud (migration 20261229000700). */
@Injectable()
export class RoomServerRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  async state(room: string): Promise<RoomServerState> {
    const answer = await this.db.rpc('room_server_state', { p_room: room }).single();
    return roomServerStateSchema.parse(one(answer));
  }

  async serverOf(room: string): Promise<RoomServer | null> {
    const row = maybe(
      await this.db.from('room_servers').select('server').eq('room', room).maybeSingle(),
    );
    return row ? roomServerSchema.parse(row.server) : null;
  }

  /**
   * The first join wins: two at once both get the server that was stored. `opened_on` never
   * changes, so the «no webhook» count survives a move (migration 20261229000700). `agoraAppId`:
   * the project of Agora it opens in, null on LiveKit.
   */
  async pin(room: string, server: RoomServer, agoraAppId: string | null): Promise<RoomServer> {
    const row = { room, server, opened_on: server, agora_app_id: agoraAppId };
    const once = { onConflict: 'room', ignoreDuplicates: true };
    done(await this.db.from('room_servers').upsert(row, once));
    return (await this.serverOf(room)) ?? server;
  }

  async openingOf(room: string): Promise<RoomOpening | null> {
    const found = this.db.from('room_servers').select('opened_on, agora_app_id').eq('room', room);
    return roomOpeningSchema.nullable().parse(maybe(await found.maybeSingle()));
  }

  async moveToLocal(room: string): Promise<void> {
    done(await this.db.from('room_servers').update({ server: 'local' }).eq('room', room));
  }

  /** Only a room still on Agora changes: of two moves at once both get the one stored first. */
  async leaveAgora(room: string, to: LivekitServer): Promise<LivekitServer> {
    // From then on the room uses the hours of LiveKit Cloud, which must hear of it (docs/80 §3).
    const cloudSince: Record<LivekitServer, string | null> = {
      cloud: new Date().toISOString(),
      local: null,
    };
    const change = { server: to, cloud_since: cloudSince[to] };
    const moved = this.db.from('room_servers').update(change).eq('room', room);
    done(await moved.eq('server', 'agora'));
    return livekitServerSchema.nullable().parse(await this.serverOf(room)) ?? to;
  }

  /** Written once per stay: LiveKit may send an event again, or a leave before its join. */
  async opened(s: CloudSession): Promise<void> {
    const row = { sid: s.sid, room: s.room, joined_at: s.joinedAt };
    const once = { onConflict: 'sid', ignoreDuplicates: true };
    done(await this.db.from('livekit_cloud_sessions').upsert(row, once));
  }

  async closed(sid: string, at: string): Promise<void> {
    done(await this.sessions().update({ left_at: at }).eq('sid', sid).is('left_at', null));
  }

  /** room_finished: nobody is left, so a stay whose leave was lost ends here. */
  async closeRoom(room: string, at: string): Promise<void> {
    const open = this.sessions().update({ left_at: at }).eq('room', room).is('left_at', null);
    done(await open.lte('joined_at', at));
  }

  private sessions() {
    return this.db.from('livekit_cloud_sessions');
  }
}
